import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAdmin, hashPassword } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PUT(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAdmin();
    if (error) return error;

    const id = Number(params.id);
    const body = await request.json();

    const rows = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    const target = rows[0];
    if (!target) {
      return Response.json({ error: 'User tidak ditemukan.' }, { status: 404 });
    }

    if (target.role === 'superadmin' && ctx.authUser.role !== 'superadmin') {
      return Response.json({ error: 'Hanya superadmin yang dapat mengubah akun superadmin.' }, { status: 403 });
    }

    const fullName = String(body.full_name ?? target.full_name).trim();
    const email = String(body.email ?? target.email).trim().toLowerCase();
    const phone = String(body.phone ?? target.phone ?? '').trim();
    const isActive = body.is_active === undefined ? target.is_active : body.is_active ? 1 : 0;
    let role = ['superadmin', 'admin', 'staff'].includes(body.role) ? body.role : target.role;
    if (role === 'superadmin' && ctx.authUser.role !== 'superadmin') {
      role = target.role;
    }

    // Prevent deactivating own account
    if (id === Number(ctx.authUser.id) && !isActive) {
      return Response.json({ error: 'Tidak bisa menonaktifkan akun sendiri.' }, { status: 400 });
    }

    if (body.password && String(body.password).length >= 5) {
      const passwordHash = hashPassword(String(body.password));
      await query(
        `UPDATE users SET full_name = ?, email = ?, phone = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?`,
        [fullName, email, phone || null, role, isActive, passwordHash, id]
      );
    } else {
      await query(
        `UPDATE users SET full_name = ?, email = ?, phone = ?, role = ?, is_active = ? WHERE id = ?`,
        [fullName, email, phone || null, role, isActive, id]
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAdmin();
    if (error) return error;

    const id = Number(params.id);
    if (id === Number(ctx.authUser.id)) {
      return Response.json({ error: 'Tidak bisa menghapus akun sendiri.' }, { status: 400 });
    }

    const rows = await query('SELECT role FROM users WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) {
      return Response.json({ error: 'User tidak ditemukan.' }, { status: 404 });
    }
    if (rows[0].role === 'superadmin' && ctx.authUser.role !== 'superadmin') {
      return Response.json({ error: 'Hanya superadmin yang dapat menghapus superadmin.' }, { status: 403 });
    }

    await query('DELETE FROM users WHERE id = ?', [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
