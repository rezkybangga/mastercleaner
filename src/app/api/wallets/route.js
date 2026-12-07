import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const wallets = await query('SELECT * FROM wallets ORDER BY id ASC');
    return Response.json({ wallets });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await request.json();
    const name = String(body.name || '').trim();
    const type = ['cash', 'bank', 'ewallet'].includes(body.type) ? body.type : 'cash';
    const accountNumber = String(body.account_number || '').trim();
    const initialBalance = Number(body.initial_balance || 0);

    if (!name) {
      return Response.json({ error: 'Nama dompet/rekening wajib diisi.' }, { status: 400 });
    }

    const res = await query(
      `INSERT INTO wallets (name, type, account_number, initial_balance, current_balance, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [name, type, accountNumber || null, initialBalance, initialBalance]
    );

    return Response.json({ id: res.insertId, ok: true }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
