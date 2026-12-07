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

    const id = Number(params.id);
    const body = await request.json();
    const payAmount = Number(body.amount || 0);
    const walletId = Number(body.wallet_id || 1);
    const paymentMethod = String(body.payment_method || 'Tunai').trim();

    if (payAmount <= 0) {
      return Response.json({ error: 'Nominal pembayaran harus lebih dari 0.' }, { status: 400 });
    }

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute('SELECT * FROM sales WHERE id = ? LIMIT 1', [id]);
      const sale = rows[0];
      if (!sale) throw new Error('Nota tidak ditemukan.');

      const remaining = Math.max(0, Number(sale.total_amount) - Number(sale.paid_amount));
      if (remaining <= 0) throw new Error('Nota ini sudah lunas.');

      const applied = Math.min(payAmount, remaining);
      const newPaid = Number(sale.paid_amount) + applied;
      const newStatus = newPaid >= Number(sale.total_amount) ? 'paid' : 'partial';

      await conn.execute(
        'UPDATE sales SET paid_amount = ?, payment_status = ?, payment_method = ? WHERE id = ?',
        [newPaid, newStatus, paymentMethod, id]
      );

      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const arAccId = await getAccountIdByCode(conn, '1102');
      const cashAccId = await getAccountIdByCode(conn, '1101');

      await conn.execute(
        `INSERT INTO transactions
         (type, wallet_id, account_id, category, amount, transaction_date, description, reference_type, reference_id, created_by)
         VALUES ('income', ?, ?, 'Pelunasan Piutang', ?, ?, ?, 'sale', ?, ?)`,
        [
          walletId,
          arAccId,
          applied,
          nowStr,
          `Pelunasan ${sale.invoice_number} - ${sale.customer_name}`,
          id,
          ctx.effectiveUser.id,
        ]
      );

      await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
        applied,
        walletId,
      ]);

      if (cashAccId && arAccId) {
        await createJournalEntry(conn, {
          entryDate: nowStr,
          description: `Pelunasan Piutang ${sale.invoice_number} (${sale.customer_name})`,
          referenceType: 'sale_payment',
          referenceId: id,
          createdBy: ctx.effectiveUser.id,
          lines: [
            { accountId: cashAccId, debit: applied, credit: 0, memo: paymentMethod },
            { accountId: arAccId, debit: 0, credit: applied, memo: sale.invoice_number },
          ],
        });
      }
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error('POST /api/sales/[id]/pay error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
