import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { query } from './db';

export const SESSION_COOKIE = 'mc_session';
export const VIEW_AS_COOKIE = 'mc_view_as';

function getSecretKey() {
  const secret =
    process.env.JWT_SECRET ||
    'mastercleaner-dev-fallback-secret-key-please-set-env-in-vercel';
  return new TextEncoder().encode(secret);
}

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compareSync(password, hash);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export function getCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeSeconds,
  };
}

export async function getAuthContext() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.userId) return null;

  const users = await query(
    'SELECT id, username, email, full_name, role, phone, is_active, created_at FROM users WHERE id = ? LIMIT 1',
    [payload.userId]
  );
  const authUser = users[0];
  if (!authUser || !authUser.is_active) return null;

  let effectiveUser = authUser;
  let isImpersonating = false;

  if (authUser.role === 'superadmin') {
    const viewAsId = cookieStore.get(VIEW_AS_COOKIE)?.value;
    if (viewAsId && Number(viewAsId) !== Number(authUser.id)) {
      const targetRows = await query(
        'SELECT id, username, email, full_name, role, phone, is_active, created_at FROM users WHERE id = ? LIMIT 1',
        [Number(viewAsId)]
      );
      if (targetRows[0]) {
        effectiveUser = targetRows[0];
        isImpersonating = true;
      }
    }
  }

  return {
    authUser,
    effectiveUser,
    isImpersonating,
  };
}

export async function requireAuth() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      error: Response.json({ error: 'Sesi tidak valid atau telah berakhir' }, { status: 401 }),
    };
  }
  return { ctx };
}

export async function requireAdmin() {
  const res = await requireAuth();
  if (res.error) return res;
  if (!['admin', 'superadmin'].includes(res.ctx.authUser.role)) {
    return {
      error: Response.json({ error: 'Akses ditolak. Khusus Admin atau Superadmin.' }, { status: 403 }),
    };
  }
  return res;
}

export async function requireSuperadmin() {
  const res = await requireAuth();
  if (res.error) return res;
  if (res.ctx.authUser.role !== 'superadmin') {
    return {
      error: Response.json({ error: 'Akses ditolak. Khusus Superadmin.' }, { status: 403 }),
    };
  }
  return res;
}
