import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db';
import { deleteJournalsByReference } from '@/lib/accounting';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    const [saleRows, items, settingsRows] = await Promise.all([
      query(
        `SELECT s.*, c.phone AS customer_phone, c.address AS customer_address, c.email AS customer_email,
                w.name AS wallet_name, u.full_name AS cashier_name
         FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         LEFT JOIN wallets w ON w.id = s.wallet_id
         LEFT JOIN users u ON u.id = s.created_by
         WHERE s.id = ? LIMIT 1`,
        [id]
      ),
      query('SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id ASC', [id]),
      query('SELECT * FROM store_settings ORDER BY id ASC LIMIT 1'),
    ]);

    if (!saleRows[0]) {
      return Response.json({ error: 'Nota penjualan tidak ditemukan.' }, { status: 404 });
    }

    return Response.json({
      sale: saleRows[0],
      items,
      storeSettings: settingsRows[0] || { store_name: 'MasterCleaner' },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);

    await withTransaction(async (conn) => {
      const [saleRows] = await conn.execute('SELECT * FROM sales WHERE id = ? LIMIT 1', [id]);
      const sale = saleRows[0];
      if (!sale) throw new Error('Nota tidak ditemukan.');

      // Restore product stock
      const [items] = await conn.execute('SELECT * FROM sale_items WHERE sale_id = ?', [id]);
      for (const item of items) {
        if (!item.product_id) continue;
        const [pRows] = await conn.execute('SELECT stock FROM products WHERE id = ? LIMIT 1', [
          item.product_id,
        ]);
        if (pRows[0]) {
          const prevStock = Number(pRows[0].stock);
          const newStock = prevStock + Number(item.quantity);
          await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [
            newStock,
            item.product_id,
          ]);
          await conn.execute(
            `INSERT INTO stock_movements
             (product_id, type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
             VALUES (?, 'in', ?, ?, ?, 'sale_void', ?, ?, ?)`,
            [
              item.product_id,
              item.quantity,
              prevStock,
              newStock,
              id,
              `Pembatalan Nota ${sale.invoice_number}`,
              ctx.effectiveUser.id,
            ]
          );
        }
      }

      // Reverse wallet inflow from linked sale transactions
      const [txRows] = await conn.execute(
        "SELECT * FROM transactions WHERE reference_type = 'sale' AND reference_id = ?",
        [id]
      );
      for (const tx of txRows) {
        if (tx.type === 'income') {
          await conn.execute(
            'UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?',
            [Number(tx.amount), tx.wallet_id]
          );
        }
      }
      await conn.execute("DELETE FROM transactions WHERE reference_type = 'sale' AND reference_id = ?", [
        id,
      ]);

      await deleteJournalsByReference(conn, 'sale', id);
      await deleteJournalsByReference(conn, 'sale_payment', id);
      await conn.execute('DELETE FROM sale_items WHERE sale_id = ?', [id]);
      await conn.execute('DELETE FROM sales WHERE id = ?', [id]);
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/sales/[id] error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
