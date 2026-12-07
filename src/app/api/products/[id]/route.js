import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PUT(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    const body = await request.json();

    const sku = String(body.sku || '').trim().toUpperCase();
    const name = String(body.name || '').trim();
    const category = String(body.category || 'Pembersih Umum').trim();
    const unit = String(body.unit || 'Botol').trim();
    const costPrice = Number(body.cost_price || 0);
    const sellPrice = Number(body.sell_price || 0);
    const minStock = Math.max(0, parseInt(body.min_stock || 5, 10));
    const description = String(body.description || '').trim();
    const imageUrl = body.image_url !== undefined ? (body.image_url ? String(body.image_url) : null) : undefined;
    const isPublic = body.is_public === undefined ? 1 : body.is_public ? 1 : 0;

    if (!name || !sku || sellPrice <= 0) {
      return Response.json({ error: 'SKU, nama produk, dan harga jual wajib diisi.' }, { status: 400 });
    }

    const dup = await query('SELECT id FROM products WHERE sku = ? AND id != ? LIMIT 1', [sku, id]);
    if (dup.length > 0) {
      return Response.json({ error: `Kode SKU "${sku}" sudah digunakan.` }, { status: 400 });
    }

    if (imageUrl !== undefined) {
      await query(
        `UPDATE products
         SET sku = ?, name = ?, category = ?, unit = ?, cost_price = ?, sell_price = ?, min_stock = ?, description = ?, image_url = ?, is_public = ?
         WHERE id = ?`,
        [sku, name, category, unit, costPrice, sellPrice, minStock, description || null, imageUrl, isPublic, id]
      );
    } else {
      await query(
        `UPDATE products
         SET sku = ?, name = ?, category = ?, unit = ?, cost_price = ?, sell_price = ?, min_stock = ?, description = ?, is_public = ?
         WHERE id = ?`,
        [sku, name, category, unit, costPrice, sellPrice, minStock, description || null, isPublic, id]
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    await query('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
