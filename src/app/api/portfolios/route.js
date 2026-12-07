import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const [portfolios, settingsRows] = await Promise.all([
      query(
        `SELECT p.*, u.full_name AS author_name
         FROM portfolios p
         LEFT JOIN users u ON u.id = p.created_by
         ORDER BY p.created_at DESC, p.id DESC`
      ),
      query('SELECT store_name, tagline, phone, email, address FROM store_settings ORDER BY id ASC LIMIT 1'),
    ]);

    return Response.json({
      portfolios,
      storeSettings: settingsRows[0] || { store_name: 'MasterCleaner' },
    });
  } catch (error) {
    console.error('GET /api/portfolios error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const title = String(body.title || '').trim();
    const category = String(body.category || 'Hasil Pembersihan').trim();
    const description = String(body.description || '').trim();
    const imageUrl = String(body.image_url || '').trim();
    const isPublished = body.is_published === undefined ? 1 : body.is_published ? 1 : 0;

    if (!title || !imageUrl) {
      return Response.json(
        { error: 'Judul portofolio dan foto wajib diisi.' },
        { status: 400 }
      );
    }

    const res = await query(
      `INSERT INTO portfolios (title, category, description, image_url, is_published, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, category, description || null, imageUrl, isPublished, ctx.effectiveUser.id]
    );

    return Response.json({ id: res.insertId, ok: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/portfolios error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
