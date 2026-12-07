import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    const rows = await query('SELECT * FROM customers WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) {
      return Response.json({ error: 'Pelanggan tidak ditemukan.' }, { status: 404 });
    }

    const sales = await query(
      `SELECT id, invoice_number, sale_date, total_amount, paid_amount, payment_status, payment_method
       FROM sales
       WHERE customer_id = ?
       ORDER BY sale_date DESC
       LIMIT 50`,
      [id]
    );

    return Response.json({ customer: rows[0], sales });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    const body = await request.json();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const address = String(body.address || '').trim();
    const customerType = ['retail', 'reseller', 'corporate'].includes(body.customer_type)
      ? body.customer_type
      : 'retail';
    const notes = String(body.notes || '').trim();

    if (!name) {
      return Response.json({ error: 'Nama pelanggan wajib diisi.' }, { status: 400 });
    }

    await query(
      `UPDATE customers
       SET name = ?, phone = ?, email = ?, address = ?, customer_type = ?, notes = ?
       WHERE id = ?`,
      [name, phone || null, email || null, address || null, customerType, notes || null, id]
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
    await query('UPDATE sales SET customer_id = NULL WHERE customer_id = ?', [id]);
    await query('DELETE FROM customers WHERE id = ?', [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
