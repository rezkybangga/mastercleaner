import { ensureDatabaseInitialized } from '@/lib/db-init';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const rows = await query('SELECT COUNT(*) AS users FROM users');
    return Response.json({ ok: true, users: Number(rows[0]?.users || 0) });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}
