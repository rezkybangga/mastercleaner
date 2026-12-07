import { cookies } from 'next/headers';
import { ensureDatabaseInitialized } from '@/lib/db-init';
import { query } from '@/lib/db';
import {
  SESSION_COOKIE,
  VIEW_AS_COOKIE,
  getCookieOptions,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const body = await request.json();
    const identifier = String(body.identifier || body.email || body.username || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return Response.json(
        { error: 'Username/email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    const rows = await query(
      `SELECT id, username, email, full_name, password_hash, role, phone, is_active
       FROM users
       WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
       LIMIT 1`,
      [identifier, identifier]
    );

    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      return Response.json(
        { error: 'Username/email atau password salah.' },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return Response.json(
        { error: 'Akun Anda sedang dinonaktifkan. Hubungi Administrator.' },
        { status: 403 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    const cookieStore = cookies();
    cookieStore.set(SESSION_COOKIE, token, getCookieOptions());
    cookieStore.delete(VIEW_AS_COOKIE);

    return Response.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return Response.json(
      { error: 'Gagal terhubung ke server atau database SQL: ' + error.message },
      { status: 500 }
    );
  }
}
