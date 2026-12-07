import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '14d';
    const days = range === '30d' ? 30 : 14;

    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01 00:00:00`;
    const todayStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 00:00:00`;

    // Impersonation filter if superadmin is viewing another user's records
    const userFilter = ctx.isImpersonating ? ' AND created_by = ?' : '';
    const userParams = ctx.isImpersonating ? [ctx.effectiveUser.id] : [];

    const [
      wallets,
      monthTxRows,
      todaySalesRows,
      monthSalesRows,
      receivableRows,
      customerCountRows,
      lowStockProducts,
      productSummaryRows,
      recentTransactions,
      recentSales,
      chartRows,
    ] = await Promise.all([
      query('SELECT id, name, type, current_balance FROM wallets WHERE is_active = 1 ORDER BY id ASC'),
      query(
        `SELECT
           COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
           COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
         FROM transactions
         WHERE transaction_date >= ? ${userFilter}`,
        [monthStart, ...userParams]
      ),
      query(
        `SELECT COUNT(*) AS count_sales, COALESCE(SUM(total_amount), 0) AS total_sales
         FROM sales
         WHERE sale_date >= ? ${userFilter}`,
        [todayStart, ...userParams]
      ),
      query(
        `SELECT COALESCE(SUM(total_amount), 0) AS revenue, COALESCE(SUM(total_cogs), 0) AS cogs
         FROM sales
         WHERE sale_date >= ? ${userFilter}`,
        [monthStart, ...userParams]
      ),
      query(
        `SELECT COALESCE(SUM(GREATEST(total_amount - paid_amount, 0)), 0) AS total_receivables
         FROM sales
         WHERE payment_status IN ('partial', 'unpaid') ${userFilter}`,
        userParams
      ),
      query('SELECT COUNT(*) AS total_customers FROM customers'),
      query(
        `SELECT id, sku, name, category, unit, stock, min_stock, sell_price
         FROM products
         WHERE is_active = 1 AND stock <= min_stock
         ORDER BY stock ASC, name ASC
         LIMIT 8`
      ),
      query(
        `SELECT
           COUNT(*) AS total_products,
           COALESCE(SUM(stock), 0) AS total_units,
           COALESCE(SUM(stock * cost_price), 0) AS inventory_value
         FROM products WHERE is_active = 1`
      ),
      query(
        `SELECT t.id, t.type, t.category, t.amount, t.transaction_date, t.description, w.name AS wallet_name
         FROM transactions t
         LEFT JOIN wallets w ON w.id = t.wallet_id
         WHERE 1=1 ${ctx.isImpersonating ? 'AND t.created_by = ?' : ''}
         ORDER BY t.transaction_date DESC, t.id DESC
         LIMIT 6`,
        userParams
      ),
      query(
        `SELECT id, invoice_number, customer_name, sale_date, total_amount, paid_amount, payment_status, payment_method
         FROM sales
         WHERE 1=1 ${userFilter}
         ORDER BY sale_date DESC, id DESC
         LIMIT 6`,
        userParams
      ),
      query(
        `SELECT
           DATE_FORMAT(transaction_date, '%Y-%m-%d') AS day_key,
           COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
           COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
         FROM transactions
         WHERE transaction_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ${userFilter}
         GROUP BY day_key
         ORDER BY day_key ASC`,
        [days - 1, ...userParams]
      ),
    ]);

    const totalBalance = wallets.reduce((acc, w) => acc + Number(w.current_balance || 0), 0);
    const monthIncome = Number(monthTxRows[0]?.total_income || 0);
    const monthExpense = Number(monthTxRows[0]?.total_expense || 0);
    const monthRevenue = Number(monthSalesRows[0]?.revenue || 0);
    const monthCogs = Number(monthSalesRows[0]?.cogs || 0);

    // Fill continuous date range for smooth chart display
    const chartMap = new Map(chartRows.map((r) => [r.day_key, r]));
    const cashflowSeries = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const match = chartMap.get(key);
      cashflowSeries.push({
        date: key,
        income: Number(match?.income || 0),
        expense: Number(match?.expense || 0),
      });
    }

    return Response.json({
      kpis: {
        totalBalance,
        monthIncome,
        monthExpense,
        monthNetCashflow: monthIncome - monthExpense,
        monthGrossProfit: monthRevenue - monthCogs,
        todaySalesCount: Number(todaySalesRows[0]?.count_sales || 0),
        todaySalesTotal: Number(todaySalesRows[0]?.total_sales || 0),
        totalReceivables: Number(receivableRows[0]?.total_receivables || 0),
        totalCustomers: Number(customerCountRows[0]?.total_customers || 0),
        totalProducts: Number(productSummaryRows[0]?.total_products || 0),
        totalUnits: Number(productSummaryRows[0]?.total_units || 0),
        inventoryValue: Number(productSummaryRows[0]?.inventory_value || 0),
      },
      wallets,
      lowStockProducts,
      recentTransactions,
      recentSales,
      cashflowSeries,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
