import { ensureDatabaseInitialized } from '@/lib/db-init';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();

    const [portfolios, settingsRows] = await Promise.all([
      query(
        `SELECT id, title, category, description, image_url, created_at
         FROM portfolios
         WHERE is_published = 1
         ORDER BY created_at DESC, id DESC`
      ),
      query(
        'SELECT store_name, tagline, phone, email, address FROM store_settings ORDER BY id ASC LIMIT 1'
      ),
    ]);

    const categories = Array.from(new Set(portfolios.map((p) => p.category))).sort();

    return Response.json({
      portfolios,
      categories,
      storeSettings: settingsRows[0] || {
        store_name: 'MasterCleaner',
        tagline: 'Solusi Produk Pembersih Berkualitas',
      },
    });
  } catch (error) {
    console.error('GET /api/public/portfolio error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
