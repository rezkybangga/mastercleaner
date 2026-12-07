import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireSuperadmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireSuperadmin();
    if (error) return error;

    const [users, statsRows, tableRows] = await Promise.all([
      query(
        `SELECT u.id, u.username, u.email, u.full_name, u.role, u.is_active, u.created_at,
                (SELECT COUNT(*) FROM transactions t WHERE t.created_by = u.id) AS tx_count,
                (SELECT COUNT(*) FROM sales s WHERE s.created_by = u.id) AS sales_count,
                (SELECT COALESCE(SUM(s.total_amount), 0) FROM sales s WHERE s.created_by = u.id) AS sales_volume
         FROM users u
         ORDER BY FIELD(u.role, 'superadmin', 'admin', 'staff'), u.id ASC`
      ),
      query(
        `SELECT
           (SELECT COUNT(*) FROM users) AS total_users,
           (SELECT COUNT(*) FROM products WHERE is_active = 1) AS total_products,
           (SELECT COUNT(*) FROM customers) AS total_customers,
           (SELECT COUNT(*) FROM sales) AS total_sales,
           (SELECT COUNT(*) FROM transactions) AS total_transactions,
           (SELECT COUNT(*) FROM journal_entries) AS total_journals`
      ),
      query(
        `SELECT table_name AS table_name, table_rows AS row_count,
                ROUND((data_length + index_length) / 1024, 2) AS size_kb
         FROM information_schema.TABLES
         WHERE table_schema = DATABASE()
         ORDER BY table_name ASC`
      ).catch(() => []),
    ]);

    return Response.json({
      users,
      stats: statsRows[0] || {},
      tables: tableRows,
    });
  } catch (error) {
    console.error('GET /api/superadmin/overview error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
