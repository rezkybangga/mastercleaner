import { ensureDatabaseInitialized } from '@/lib/db-init';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();

    const [products, settingsRows] = await Promise.all([
      query(
        `SELECT id, sku, name, category, unit, sell_price, stock, description, image_url
         FROM products
         WHERE is_active = 1 AND is_public = 1 AND stock > 0
         ORDER BY name ASC`
      ),
      query(
        'SELECT store_name, tagline, phone, email, address FROM store_settings ORDER BY id ASC LIMIT 1'
      ),
    ]);

    const categories = Array.from(new Set(products.map((p) => p.category))).sort();

    return Response.json({
      products,
      categories,
      storeSettings: settingsRows[0] || {
        store_name: 'MasterCleaner',
        tagline: 'Solusi Produk Pembersih Berkualitas',
      },
    });
  } catch (error) {
    console.error('GET /api/public/catalog error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
