import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAdmin, hashPassword } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const users = await query(
      `SELECT id, username, email, full_name, role, phone, is_active, created_at
       FROM users
       ORDER BY FIELD(role, 'superadmin', 'admin', 'staff'), id ASC`
    );
    return Response.json({ users });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAdmin();
    if (error) return error;

    const body = await request.json();
    const username = String(body.username || '').trim().toLowerCase();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || '').trim();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim();
    let role = ['superadmin', 'admin', 'staff'].includes(body.role) ? body.role : 'staff';

    // Only superadmin can create another superadmin
    if (role === 'superadmin' && ctx.authUser.role !== 'superadmin') {
      role = 'admin';
    }

    if (!username || !email || !fullName || password.length < 5) {
      return Response.json(
        { error: 'Username, email, nama lengkap, dan password minimal 5 karakter wajib diisi.' },
        { status: 400 }
      );
    }

    const dup = await query(
      'SELECT id FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [username, email]
    );
    if (dup.length > 0) {
      return Response.json({ error: 'Username atau email sudah terdaftar.' }, { status: 409 });
    }

    const passwordHash = hashPassword(password);
    const res = await query(
      `INSERT INTO users (username, email, full_name, password_hash, role, phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [username, email, fullName, passwordHash, role, phone || null]
    );

    return Response.json({ id: res.insertId, ok: true }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
