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

    const rows = await query('SELECT * FROM portfolios WHERE id = ? LIMIT 1', [id]);
    const existing = rows[0];
    if (!existing) {
      return Response.json({ error: 'Portofolio tidak ditemukan.' }, { status: 404 });
    }

    const title = String(body.title ?? existing.title).trim();
    const category = String(body.category ?? existing.category).trim();
    const description =
      body.description !== undefined ? String(body.description || '').trim() : existing.description;
    const imageUrl = body.image_url ? String(body.image_url) : existing.image_url;
    const isPublished =
      body.is_published === undefined ? existing.is_published : body.is_published ? 1 : 0;

    if (!title) {
      return Response.json({ error: 'Judul portofolio wajib diisi.' }, { status: 400 });
    }

    await query(
      `UPDATE portfolios
       SET title = ?, category = ?, description = ?, image_url = ?, is_published = ?
       WHERE id = ?`,
      [title, category, description || null, imageUrl, isPublished, id]
    );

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
    await query('DELETE FROM portfolios WHERE id = ?', [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
