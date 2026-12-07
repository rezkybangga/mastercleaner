import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/db';
import {
  createJournalEntry,
  deleteJournalsByReference,
  getAccountIdByCode,
} from '@/lib/accounting';

export const dynamic = 'force-dynamic';

async function reverseWalletImpact(conn, tx) {
  const amt = Number(tx.amount || 0);
  if (tx.type === 'income') {
    await conn.execute('UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?', [
      amt,
      tx.wallet_id,
    ]);
  } else if (tx.type === 'expense') {
    await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
      amt,
      tx.wallet_id,
    ]);
  } else if (tx.type === 'transfer') {
    await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
      amt,
      tx.wallet_id,
    ]);
    if (tx.to_wallet_id) {
      await conn.execute('UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?', [
        amt,
        tx.to_wallet_id,
      ]);
    }
  }
}

export async function PUT(request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);
    const body = await request.json();

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute('SELECT * FROM transactions WHERE id = ? LIMIT 1', [id]);
      const existing = rows[0];
      if (!existing) throw new Error('Transaksi tidak ditemukan.');
      if (existing.reference_type === 'sale') {
        throw new Error('Transaksi dari penjualan nota harus diubah/dibatalkan dari menu Penjualan.');
      }

      await reverseWalletImpact(conn, existing);
      await deleteJournalsByReference(conn, 'transaction', id);

      const type = body.type || existing.type;
      const walletId = Number(body.wallet_id || existing.wallet_id);
      const toWalletId = type === 'transfer' ? Number(body.to_wallet_id || existing.to_wallet_id) : null;
      const accountId = body.account_id ? Number(body.account_id) : existing.account_id;
      const amount = Number(body.amount ?? existing.amount);
      const category = String(body.category ?? existing.category).trim();
      const description = String(body.description ?? existing.description ?? '').trim();
      const receiptImage = body.receipt_image !== undefined ? body.receipt_image : existing.receipt_image;
      const rawDate = body.transaction_date || existing.transaction_date;
      const transactionDate =
        typeof rawDate === 'string' && rawDate.length === 10
          ? `${rawDate} 12:00:00`
          : new Date(rawDate).toISOString().slice(0, 19).replace('T', ' ');

      if (amount <= 0) throw new Error('Nominal harus lebih besar dari 0.');

      await conn.execute(
        `UPDATE transactions
         SET type = ?, wallet_id = ?, to_wallet_id = ?, account_id = ?, category = ?,
             amount = ?, transaction_date = ?, description = ?, receipt_image = ?
         WHERE id = ?`,
        [
          type,
          walletId,
          toWalletId,
          accountId,
          category,
          amount,
          transactionDate,
          description,
          receiptImage,
          id,
        ]
      );

      if (type === 'income') {
        await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
          amount,
          walletId,
        ]);
        const cashAccId = await getAccountIdByCode(conn, '1101');
        const revAccId = accountId || (await getAccountIdByCode(conn, '4102'));
        if (cashAccId && revAccId) {
          await createJournalEntry(conn, {
            entryDate: transactionDate,
            description: `Pemasukan: ${description || category}`,
            referenceType: 'transaction',
            referenceId: id,
            createdBy: ctx.effectiveUser.id,
            lines: [
              { accountId: cashAccId, debit: amount, credit: 0, memo: category },
              { accountId: revAccId, debit: 0, credit: amount, memo: description || category },
            ],
          });
        }
      } else if (type === 'expense') {
        await conn.execute('UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?', [
          amount,
          walletId,
        ]);
        const cashAccId = await getAccountIdByCode(conn, '1101');
        const expAccId = accountId || (await getAccountIdByCode(conn, '6107'));
        if (cashAccId && expAccId) {
          await createJournalEntry(conn, {
            entryDate: transactionDate,
            description: `Pengeluaran: ${description || category}`,
            referenceType: 'transaction',
            referenceId: id,
            createdBy: ctx.effectiveUser.id,
            lines: [
              { accountId: expAccId, debit: amount, credit: 0, memo: description || category },
              { accountId: cashAccId, debit: 0, credit: amount, memo: category },
            ],
          });
        }
      } else if (type === 'transfer') {
        await conn.execute('UPDATE wallets SET current_balance = current_balance - ? WHERE id = ?', [
          amount,
          walletId,
        ]);
        await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
          amount,
          toWalletId,
        ]);
      }
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error('PUT /api/transactions/[id] error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAuth();
    if (error) return error;

    const id = Number(params.id);

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute('SELECT * FROM transactions WHERE id = ? LIMIT 1', [id]);
      const existing = rows[0];
      if (!existing) throw new Error('Transaksi tidak ditemukan.');
      if (existing.reference_type === 'sale') {
        throw new Error('Transaksi otomatis dari penjualan harus dihapus melalui menu Penjualan.');
      }

      await reverseWalletImpact(conn, existing);
      await deleteJournalsByReference(conn, 'transaction', id);
      await conn.execute('DELETE FROM transactions WHERE id = ?', [id]);
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/transactions/[id] error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
