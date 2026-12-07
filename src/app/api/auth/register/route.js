import { cookies } from 'next/headers';
import { ensureDatabaseInitialized } from '@/lib/db-init';
import { query } from '@/lib/db';
import {
  SESSION_COOKIE,
  getCookieOptions,
  hashPassword,
  signSessionToken,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const body = await request.json();
    const username = String(body.username || '').trim().toLowerCase();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || body.fullName || '').trim();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');

    if (!username || !email || !fullName || password.length < 5) {
      return Response.json(
        { error: 'Nama lengkap, username, email, dan password minimal 5 karakter wajib diisi.' },
        { status: 400 }
      );
    }

    const existing = await query(
      'SELECT id FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [username, email]
    );
    if (existing.length > 0) {
      return Response.json(
        { error: 'Username atau email sudah terdaftar.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const result = await query(
      `INSERT INTO users (username, email, full_name, password_hash, role, phone, is_active)
       VALUES (?, ?, ?, ?, 'staff', ?, 1)`,
      [username, email, fullName, passwordHash, phone || null]
    );

    const newId = result.insertId;
    const token = await signSessionToken({
      userId: newId,
      username,
      role: 'staff',
    });

    cookies().set(SESSION_COOKIE, token, getCookieOptions());

    return Response.json(
      {
        user: {
          id: newId,
          username,
          email,
          full_name: fullName,
          role: 'staff',
          phone,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
