import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/db';
import { createJournalEntry, getAccountIdByCode } from '@/lib/accounting';

export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const productId = Number(params.id);
    const body = await request.json();
    const type = body.type; // 'in' | 'out' | 'adjustment'
    const quantity = parseInt(body.quantity || 0, 10);
    const notes = String(body.notes || '').trim();
    const recordPurchaseExpense = Boolean(body.record_expense);
    const walletId = body.wallet_id ? Number(body.wallet_id) : null;
    const totalCostInput = body.total_cost !== undefined ? Number(body.total_cost) : null;

    if (!['in', 'out', 'adjustment'].includes(type)) {
      return Response.json({ error: 'Tipe mutasi stok tidak valid.' }, { status: 400 });
    }
    if (Number.isNaN(quantity) || (type !== 'adjustment' && quantity <= 0) || quantity < 0) {
      return Response.json({ error: 'Jumlah stok tidak valid.' }, { status: 400 });
    }

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.execute('SELECT * FROM products WHERE id = ? LIMIT 1', [productId]);
      const product = rows[0];
      if (!product) throw new Error('Produk tidak ditemukan.');

      const previousStock = Number(product.stock || 0);
      let newStock = previousStock;
      let deltaQty = quantity;

      if (type === 'in') {
        newStock = previousStock + quantity;
      } else if (type === 'out') {
        if (quantity > previousStock) {
          throw new Error(`Stok tidak cukup. Tersedia: ${previousStock} ${product.unit}.`);
        }
        newStock = previousStock - quantity;
      } else if (type === 'adjustment') {
        newStock = quantity;
        deltaQty = Math.abs(newStock - previousStock);
      }

      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [newStock, productId]);

      const [movRes] = await conn.execute(
        `INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, reference_type, notes, created_by)
         VALUES (?, ?, ?, ?, ?, 'manual', ?, ?)`,
        [
          productId,
          type,
          deltaQty,
          previousStock,
          newStock,
          notes || (type === 'in' ? 'Restok produk' : type === 'out' ? 'Pengurangan stok' : 'Stock opname'),
          ctx.effectiveUser.id,
        ]
      );

      // Optionally record restock payment in keuangan & accounting
      if (type === 'in' && recordPurchaseExpense && walletId) {
        const expenseAmount =
          totalCostInput !== null && totalCostInput > 0
            ? totalCostInput
            : quantity * Number(product.cost_price || 0);

        if (expenseAmount > 0) {
          const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
          const desc = `Belanja Restok ${product.name} (${quantity} ${product.unit})`;
          const [txRes] = await conn.execute(
            `INSERT INTO transactions
             (type, wallet_id, category, amount, transaction_date, description, reference_type, reference_id, created_by)
             VALUES ('expense', ?, 'Belanja Stok Produk', ?, ?, ?, 'stock_restock', ?, ?)`,
            [walletId, expenseAmount, nowStr, desc, movRes.insertId, ctx.effectiveUser.id]
          );

          await conn.execute('UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?', [
            expenseAmount,
            walletId,
          ]);

          const invAccId = await getAccountIdByCode(conn, '1103');
          const cashAccId = await getAccountIdByCode(conn, '1101');
          if (invAccId && cashAccId) {
            await createJournalEntry(conn, {
              entryDate: nowStr,
              description: desc,
              referenceType: 'transaction',
              referenceId: txRes.insertId,
              createdBy: ctx.effectiveUser.id,
              lines: [
                { accountId: invAccId, debit: expenseAmount, credit: 0, memo: product.name },
                { accountId: cashAccId, debit: 0, credit: expenseAmount, memo: 'Pembelian stok' },
              ],
            });
          }
        }
      }

      return { previousStock, newStock };
    });

    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error('POST /api/products/[id]/stock error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
