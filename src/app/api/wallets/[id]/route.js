import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PUT(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const id = Number(params.id);
    const body = await request.json();
    const name = String(body.name || '').trim();
    const type = ['cash', 'bank', 'ewallet'].includes(body.type) ? body.type : 'cash';
    const accountNumber = String(body.account_number || '').trim();
    const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;

    if (!name) {
      return Response.json({ error: 'Nama dompet wajib diisi.' }, { status: 400 });
    }

    await query(
      `UPDATE wallets SET name = ?, type = ?, account_number = ?, is_active = ? WHERE id = ?`,
      [name, type, accountNumber || null, isActive, id]
    );

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const id = Number(params.id);
    const used = await query('SELECT COUNT(*) AS cnt FROM transactions WHERE wallet_id = ? OR to_wallet_id = ?', [id, id]);
    if (Number(used[0]?.cnt || 0) > 0) {
      await query('UPDATE wallets SET is_active = 0 WHERE id = ?', [id]);
      return Response.json({ ok: true, deactivated: true });
    }

    await query('DELETE FROM wallets WHERE id = ?', [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
