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
    const now = new Date();
    const defaultStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const defaultEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    ).padStart(2, '0')}`;

    const startDate = searchParams.get('startDate') || defaultStart;
    const endDate = searchParams.get('endDate') || defaultEnd;

    const userFilter = ctx.isImpersonating ? ' AND created_by = ?' : '';
    const userParams = ctx.isImpersonating ? [ctx.effectiveUser.id] : [];

    const [
      salesAggRows,
      otherIncomeRows,
      expenseRows,
      wallets,
      receivableRows,
      inventoryRows,
      accounts,
      journalEntries,
    ] = await Promise.all([
      query(
        `SELECT
           COUNT(*) AS total_invoices,
           COALESCE(SUM(subtotal), 0) AS gross_sales,
           COALESCE(SUM(discount), 0) AS total_discount,
           COALESCE(SUM(shipping_cost), 0) AS total_shipping,
           COALESCE(SUM(tax_amount), 0) AS total_tax,
           COALESCE(SUM(total_amount), 0) AS net_sales,
           COALESCE(SUM(total_cogs), 0) AS total_cogs
         FROM sales
         WHERE DATE(sale_date) >= ? AND DATE(sale_date) <= ? ${userFilter}`,
        [startDate, endDate, ...userParams]
      ),
      query(
        `SELECT
           COALESCE(a.name, t.category) AS label,
           COALESCE(SUM(t.amount), 0) AS total
         FROM transactions t
         LEFT JOIN accounts a ON a.id = t.account_id
         WHERE t.type = 'income'
           AND t.reference_type != 'sale'
           AND DATE(t.transaction_date) >= ? AND DATE(t.transaction_date) <= ?
           ${ctx.isImpersonating ? 'AND t.created_by = ?' : ''}
         GROUP BY label
         ORDER BY total DESC`,
        [startDate, endDate, ...userParams]
      ),
      query(
        `SELECT
           COALESCE(a.code, '-') AS account_code,
           COALESCE(a.name, t.category) AS category_name,
           COALESCE(a.type, 'expense') AS account_type,
           COALESCE(SUM(t.amount), 0) AS total
         FROM transactions t
         LEFT JOIN accounts a ON a.id = t.account_id
         WHERE t.type = 'expense'
           AND t.reference_type != 'stock_restock'
           AND DATE(t.transaction_date) >= ? AND DATE(t.transaction_date) <= ?
           ${ctx.isImpersonating ? 'AND t.created_by = ?' : ''}
         GROUP BY account_code, category_name, account_type
         ORDER BY total DESC`,
        [startDate, endDate, ...userParams]
      ),
      query('SELECT id, name, type, current_balance FROM wallets WHERE is_active = 1 ORDER BY id ASC'),
      query(
        `SELECT COALESCE(SUM(GREATEST(total_amount - paid_amount, 0)), 0) AS total_receivables
         FROM sales
         WHERE payment_status IN ('partial', 'unpaid') ${userFilter}`,
        userParams
      ),
      query(
        `SELECT
           COALESCE(SUM(stock * cost_price), 0) AS inventory_cost_value,
           COALESCE(SUM(stock * sell_price), 0) AS inventory_retail_value,
           COALESCE(SUM(stock), 0) AS total_units
         FROM products WHERE is_active = 1`
      ),
      query('SELECT * FROM accounts ORDER BY code ASC'),
      query(
        `SELECT je.id, je.entry_date, je.description, je.reference_type, je.reference_id, u.full_name AS user_name
         FROM journal_entries je
         LEFT JOIN users u ON u.id = je.created_by
         WHERE DATE(je.entry_date) >= ? AND DATE(je.entry_date) <= ?
         ORDER BY je.entry_date DESC, je.id DESC
         LIMIT 60`,
        [startDate, endDate]
      ),
    ]);

    // Fetch journal lines for the returned journal entries
    let journalLinesMap = {};
    if (journalEntries.length > 0) {
      const entryIds = journalEntries.map((e) => e.id);
      const placeholders = entryIds.map(() => '?').join(',');
      const lines = await query(
        `SELECT jl.*, a.code AS account_code, a.name AS account_name
         FROM journal_lines jl
         LEFT JOIN accounts a ON a.id = jl.account_id
         WHERE jl.journal_entry_id IN (${placeholders})
         ORDER BY jl.id ASC`,
        entryIds
      );
      for (const l of lines) {
        if (!journalLinesMap[l.journal_entry_id]) journalLinesMap[l.journal_entry_id] = [];
        journalLinesMap[l.journal_entry_id].push(l);
      }
    }

    const salesAgg = salesAggRows[0] || {};
    const grossSales = Number(salesAgg.gross_sales || 0);
    const totalDiscount = Number(salesAgg.total_discount || 0);
    const netSales = Number(salesAgg.net_sales || 0);
    const totalCogs = Number(salesAgg.total_cogs || 0);
    const otherIncomeTotal = otherIncomeRows.reduce((s, r) => s + Number(r.total || 0), 0);
    const totalRevenue = netSales + otherIncomeTotal;
    const grossProfit = totalRevenue - totalCogs;
    const grossMarginPercent = totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(2)) : 0;

    const totalExpenses = expenseRows.reduce((s, r) => s + Number(r.total || 0), 0);
    const netProfit = grossProfit - totalExpenses;
    const netMarginPercent = totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(2)) : 0;

    const cashAndBank = wallets.reduce((s, w) => s + Number(w.current_balance || 0), 0);
    const receivables = Number(receivableRows[0]?.total_receivables || 0);
    const inventoryValue = Number(inventoryRows[0]?.inventory_cost_value || 0);
    const totalAssets = cashAndBank + receivables + inventoryValue;

    return Response.json({
      period: { startDate, endDate },
      profitLoss: {
        totalInvoices: Number(salesAgg.total_invoices || 0),
        grossSales,
        totalDiscount,
        totalShipping: Number(salesAgg.total_shipping || 0),
        totalTax: Number(salesAgg.total_tax || 0),
        netSales,
        otherIncome: otherIncomeRows,
        otherIncomeTotal,
        totalRevenue,
        totalCogs,
        grossProfit,
        grossMarginPercent,
        expenses: expenseRows,
        totalExpenses,
        netProfit,
        netMarginPercent,
      },
      balanceSheet: {
        wallets,
        cashAndBank,
        receivables,
        inventoryValue,
        inventoryRetailValue: Number(inventoryRows[0]?.inventory_retail_value || 0),
        totalUnits: Number(inventoryRows[0]?.total_units || 0),
        totalAssets,
      },
      accounts,
      journals: journalEntries.map((je) => ({
        ...je,
        lines: journalLinesMap[je.id] || [],
      })),
    });
  } catch (error) {
    console.error('GET /api/accounting/reports error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
