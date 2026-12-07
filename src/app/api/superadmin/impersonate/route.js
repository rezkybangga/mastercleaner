import { cookies } from 'next/headers';
import { ensureDatabaseInitialized } from '@/lib/db-init';
import { VIEW_AS_COOKIE, getCookieOptions, requireSuperadmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireSuperadmin();
    if (error) return error;

    const body = await request.json();
    const userId = body.user_id ? Number(body.user_id) : null;
    const cookieStore = cookies();

    if (!userId || userId === Number(ctx.authUser.id)) {
      cookieStore.delete(VIEW_AS_COOKIE);
      return Response.json({ ok: true, impersonating: false });
    }

    const rows = await query('SELECT id, username, full_name FROM users WHERE id = ? LIMIT 1', [
      userId,
    ]);
    if (!rows[0]) {
      return Response.json({ error: 'User target tidak ditemukan.' }, { status: 404 });
    }

    cookieStore.set(VIEW_AS_COOKIE, String(userId), getCookieOptions(60 * 60 * 12));
    return Response.json({ ok: true, impersonating: true, target: rows[0] });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
