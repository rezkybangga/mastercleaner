import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db';
import { createJournalEntry, getAccountIdByCode } from '@/lib/accounting';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all';
    const walletId = searchParams.get('walletId') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = (searchParams.get('search') || '').trim();

    let where = 'WHERE 1=1';
    const params = [];

    if (ctx.isImpersonating) {
      where += ' AND t.created_by = ?';
      params.push(ctx.effectiveUser.id);
    }
    if (type !== 'all') {
      where += ' AND t.type = ?';
      params.push(type);
    }
    if (walletId !== 'all') {
      where += ' AND (t.wallet_id = ? OR t.to_wallet_id = ?)';
      params.push(Number(walletId), Number(walletId));
    }
    if (startDate) {
      where += ' AND DATE(t.transaction_date) >= ?';
      params.push(startDate);
    }
    if (endDate) {
      where += ' AND DATE(t.transaction_date) <= ?';
      params.push(endDate);
    }
    if (search) {
      where += ' AND (t.description LIKE ? OR t.category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [transactions, wallets, accounts] = await Promise.all([
      query(
        `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name, u.full_name AS created_by_name,
                a.code AS account_code, a.name AS account_name
         FROM transactions t
         LEFT JOIN wallets w ON w.id = t.wallet_id
         LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
         LEFT JOIN users u ON u.id = t.created_by
         LEFT JOIN accounts a ON a.id = t.account_id
         ${where}
         ORDER BY t.transaction_date DESC, t.id DESC
         LIMIT 250`,
        params
      ),
      query('SELECT * FROM wallets WHERE is_active = 1 ORDER BY id ASC'),
      query('SELECT * FROM accounts ORDER BY code ASC'),
    ]);

    const summary = transactions.reduce(
      (acc, tx) => {
        const amt = Number(tx.amount || 0);
        if (tx.type === 'income') acc.totalIncome += amt;
        if (tx.type === 'expense') acc.totalExpense += amt;
        if (tx.type === 'transfer') acc.totalTransfer += amt;
        return acc;
      },
      { totalIncome: 0, totalExpense: 0, totalTransfer: 0 }
    );

    return Response.json({
      transactions,
      wallets,
      accounts,
      summary: {
        ...summary,
        netCashflow: summary.totalIncome - summary.totalExpense,
      },
    });
  } catch (error) {
    console.error('GET /api/transactions error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const type = body.type;
    const walletId = Number(body.wallet_id);
    const toWalletId = body.to_wallet_id ? Number(body.to_wallet_id) : null;
    const accountId = body.account_id ? Number(body.account_id) : null;
    const amount = Number(body.amount);
    const category = String(body.category || (type === 'transfer' ? 'Transfer Antar Dompet' : 'Umum')).trim();
    const description = String(body.description || '').trim();
    const receiptImage = body.receipt_image || null;
    const rawDate = body.transaction_date || new Date().toISOString().slice(0, 19).replace('T', ' ');
    const transactionDate = rawDate.length === 10 ? `${rawDate} 12:00:00` : rawDate.replace('T', ' ').slice(0, 19);

    if (!['income', 'expense', 'transfer'].includes(type)) {
      return Response.json({ error: 'Jenis transaksi tidak valid.' }, { status: 400 });
    }
    if (!walletId || Number.isNaN(amount) || amount <= 0) {
      return Response.json({ error: 'Dompet dan nominal (> 0) wajib diisi.' }, { status: 400 });
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      return Response.json({ error: 'Dompet tujuan transfer harus berbeda dari dompet asal.' }, { status: 400 });
    }

    const result = await withTransaction(async (conn) => {
      const [insertRes] = await conn.execute(
        `INSERT INTO transactions
         (type, wallet_id, to_wallet_id, account_id, category, amount, transaction_date, description, receipt_image, reference_type, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?)`,
        [
          type,
          walletId,
          toWalletId,
          accountId,
          category,
          amount,
          transactionDate,
          description || category,
          receiptImage,
          ctx.effectiveUser.id,
        ]
      );

      const txId = insertRes.insertId;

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
            referenceId: txId,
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
            referenceId: txId,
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

      return txId;
    });

    return Response.json({ id: result, ok: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/transactions error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
