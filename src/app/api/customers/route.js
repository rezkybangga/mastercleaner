import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const type = searchParams.get('type') || 'all';

    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ? OR c.address LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (type !== 'all') {
      where += ' AND c.customer_type = ?';
      params.push(type);
    }

    const customers = await query(
      `SELECT c.*,
              COUNT(s.id) AS total_orders,
              COALESCE(SUM(s.total_amount), 0) AS total_spent,
              COALESCE(SUM(GREATEST(s.total_amount - s.paid_amount, 0)), 0) AS total_unpaid,
              MAX(s.sale_date) AS last_order_date
       FROM customers c
       LEFT JOIN sales s ON s.customer_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY c.name ASC`,
      params
    );

    return Response.json({ customers });
  } catch (error) {
    console.error('GET /api/customers error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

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

    const res = await query(
      `INSERT INTO customers (name, phone, email, address, customer_type, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, phone || null, email || null, address || null, customerType, notes || null, ctx.effectiveUser.id]
    );

    return Response.json({ id: res.insertId, ok: true }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
