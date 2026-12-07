import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const category = searchParams.get('category') || 'all';
    const status = searchParams.get('status') || 'all';

    let where = 'WHERE is_active = 1';
    const params = [];

    if (search) {
      where += ' AND (name LIKE ? OR sku LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category !== 'all') {
      where += ' AND category = ?';
      params.push(category);
    }
    if (status === 'low') {
      where += ' AND stock > 0 AND stock <= min_stock';
    } else if (status === 'out') {
      where += ' AND stock <= 0';
    }

    const [products, allProducts, movements, wallets] = await Promise.all([
      query(`SELECT * FROM products ${where} ORDER BY name ASC`, params),
      query('SELECT category, stock, min_stock, cost_price, sell_price FROM products WHERE is_active = 1'),
      query(
        `SELECT m.*, p.name AS product_name, p.sku, p.unit, u.full_name AS user_name
         FROM stock_movements m
         LEFT JOIN products p ON p.id = m.product_id
         LEFT JOIN users u ON u.id = m.created_by
         ORDER BY m.created_at DESC, m.id DESC
         LIMIT 80`
      ),
      query('SELECT id, name, current_balance FROM wallets WHERE is_active = 1 ORDER BY id ASC'),
    ]);

    const categories = Array.from(new Set(allProducts.map((p) => p.category))).sort();
    const summary = allProducts.reduce(
      (acc, p) => {
        const s = Number(p.stock || 0);
        const min = Number(p.min_stock || 0);
        acc.totalProducts += 1;
        acc.totalUnits += s;
        acc.inventoryValue += s * Number(p.cost_price || 0);
        acc.potentialRevenue += s * Number(p.sell_price || 0);
        if (s <= 0) acc.outOfStock += 1;
        else if (s <= min) acc.lowStock += 1;
        return acc;
      },
      {
        totalProducts: 0,
        totalUnits: 0,
        inventoryValue: 0,
        potentialRevenue: 0,
        lowStock: 0,
        outOfStock: 0,
      }
    );

    return Response.json({ products, categories, summary, movements, wallets });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const sku = String(body.sku || `MC-${Date.now().toString().slice(-6)}`).trim().toUpperCase();
    const name = String(body.name || '').trim();
    const category = String(body.category || 'Pembersih Umum').trim();
    const unit = String(body.unit || 'Botol').trim();
    const costPrice = Number(body.cost_price || 0);
    const sellPrice = Number(body.sell_price || 0);
    const stock = Math.max(0, parseInt(body.stock || 0, 10));
    const minStock = Math.max(0, parseInt(body.min_stock || 5, 10));
    const description = String(body.description || '').trim();
    const imageUrl = body.image_url ? String(body.image_url) : null;
    const isPublic = body.is_public === undefined ? 1 : body.is_public ? 1 : 0;

    if (!name || sellPrice <= 0) {
      return Response.json(
        { error: 'Nama produk dan harga jual (> 0) wajib diisi.' },
        { status: 400 }
      );
    }

    const id = await withTransaction(async (conn) => {
      const [dup] = await conn.execute('SELECT id FROM products WHERE sku = ? LIMIT 1', [sku]);
      if (dup.length > 0) {
        throw new Error(`Kode SKU "${sku}" sudah digunakan produk lain.`);
      }

      const [res] = await conn.execute(
        `INSERT INTO products (sku, name, category, unit, cost_price, sell_price, stock, min_stock, description, image_url, is_public, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [sku, name, category, unit, costPrice, sellPrice, stock, minStock, description || null, imageUrl, isPublic]
      );

      const productId = res.insertId;
      if (stock > 0) {
        await conn.execute(
          `INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, reference_type, notes, created_by)
           VALUES (?, 'in', ?, 0, ?, 'initial', 'Stok awal produk baru', ?)`,
          [productId, stock, stock, ctx.effectiveUser.id]
        );
      }
      return productId;
    });

    return Response.json({ id, ok: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/products error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
