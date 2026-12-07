import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { query, withTransaction } from '@/lib/db';
import { createJournalEntry, getAccountIdByCode } from '@/lib/accounting';

export const dynamic = 'force-dynamic';

function makeInvoiceNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MC-${y}${m}${d}-${rand}`;
}

export async function GET(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const status = searchParams.get('status') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let where = 'WHERE 1=1';
    const params = [];

    if (ctx.isImpersonating) {
      where += ' AND s.created_by = ?';
      params.push(ctx.effectiveUser.id);
    }
    if (status !== 'all') {
      where += ' AND s.payment_status = ?';
      params.push(status);
    }
    if (startDate) {
      where += ' AND DATE(s.sale_date) >= ?';
      params.push(startDate);
    }
    if (endDate) {
      where += ' AND DATE(s.sale_date) <= ?';
      params.push(endDate);
    }
    if (search) {
      where += ' AND (s.invoice_number LIKE ? OR s.customer_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [sales, products, customers, wallets, settingsRows] = await Promise.all([
      query(
        `SELECT s.*, w.name AS wallet_name, u.full_name AS cashier_name,
                (SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id) AS item_count
         FROM sales s
         LEFT JOIN wallets w ON w.id = s.wallet_id
         LEFT JOIN users u ON u.id = s.created_by
         ${where}
         ORDER BY s.sale_date DESC, s.id DESC
         LIMIT 200`,
        params
      ),
      query('SELECT * FROM products WHERE is_active = 1 ORDER BY name ASC'),
      query('SELECT id, name, phone, address, customer_type FROM customers ORDER BY name ASC'),
      query('SELECT id, name, type, current_balance FROM wallets WHERE is_active = 1 ORDER BY id ASC'),
      query('SELECT * FROM store_settings ORDER BY id ASC LIMIT 1'),
    ]);

    return Response.json({
      sales,
      products,
      customers,
      wallets,
      storeSettings: settingsRows[0] || { store_name: 'MasterCleaner' },
    });
  } catch (error) {
    console.error('GET /api/sales error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const customerId = body.customer_id ? Number(body.customer_id) : null;
    const customerNameInput = String(body.customer_name || '').trim();
    const discount = Math.max(0, Number(body.discount || 0));
    const shippingCost = Math.max(0, Number(body.shipping_cost || 0));
    const taxRate = Math.max(0, Number(body.tax_rate || 0));
    const paymentMethod = String(body.payment_method || 'Tunai').trim();
    const walletId = body.wallet_id ? Number(body.wallet_id) : 1;
    const paidInput = Number(body.paid_amount ?? 0);
    const notes = String(body.notes || '').trim();
    const rawDate = body.sale_date || new Date().toISOString().slice(0, 19).replace('T', ' ');
    const saleDate = rawDate.length === 10 ? `${rawDate} 12:00:00` : rawDate.replace('T', ' ').slice(0, 19);

    if (items.length === 0) {
      return Response.json({ error: 'Pilih minimal 1 produk MasterCleaner.' }, { status: 400 });
    }

    const saleId = await withTransaction(async (conn) => {
      let customerName = customerNameInput || 'Pelanggan Umum';
      if (customerId) {
        const [custRows] = await conn.execute('SELECT name FROM customers WHERE id = ? LIMIT 1', [
          customerId,
        ]);
        if (custRows[0]) customerName = custRows[0].name;
      }

      let subtotal = 0;
      let totalCogs = 0;
      const preparedItems = [];

      for (const item of items) {
        const productId = Number(item.product_id);
        const qty = parseInt(item.quantity || 0, 10);
        if (!productId || qty <= 0) {
          throw new Error('Item produk atau jumlah beli tidak valid.');
        }

        const [pRows] = await conn.execute('SELECT * FROM products WHERE id = ? LIMIT 1', [
          productId,
        ]);
        const prod = pRows[0];
        if (!prod || !prod.is_active) {
          throw new Error('Salah satu produk tidak ditemukan atau nonaktif.');
        }
        if (Number(prod.stock) < qty) {
          throw new Error(
            `Stok "${prod.name}" tidak mencukupi (tersedia ${prod.stock} ${prod.unit}).`
          );
        }

        const unitPrice = Number(item.unit_price ?? prod.sell_price);
        const costPrice = Number(prod.cost_price || 0);
        const lineSubtotal = unitPrice * qty;

        subtotal += lineSubtotal;
        totalCogs += costPrice * qty;

        preparedItems.push({
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          quantity: qty,
          costPrice,
          unitPrice,
          subtotal: lineSubtotal,
          previousStock: Number(prod.stock),
          newStock: Number(prod.stock) - qty,
        });
      }

      const taxableBase = Math.max(0, subtotal - discount);
      const taxAmount = Math.round((taxableBase * taxRate) / 100);
      const totalAmount = Math.max(0, taxableBase + shippingCost + taxAmount);

      const effectivePaid = Math.min(Math.max(0, paidInput), totalAmount);
      const changeAmount = Math.max(0, paidInput - totalAmount);
      let paymentStatus = 'unpaid';
      if (effectivePaid >= totalAmount && totalAmount > 0) paymentStatus = 'paid';
      else if (totalAmount === 0) paymentStatus = 'paid';
      else if (effectivePaid > 0) paymentStatus = 'partial';

      const invoiceNumber = makeInvoiceNumber();

      const [saleRes] = await conn.execute(
        `INSERT INTO sales
         (invoice_number, customer_id, customer_name, sale_date, subtotal, discount, shipping_cost, tax_amount,
          total_amount, total_cogs, paid_amount, change_amount, payment_status, payment_method, wallet_id, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoiceNumber,
          customerId,
          customerName,
          saleDate,
          subtotal,
          discount,
          shippingCost,
          taxAmount,
          totalAmount,
          totalCogs,
          effectivePaid,
          changeAmount,
          paymentStatus,
          paymentMethod,
          walletId,
          notes || null,
          ctx.effectiveUser.id,
        ]
      );

      const newSaleId = saleRes.insertId;

      for (const line of preparedItems) {
        await conn.execute(
          `INSERT INTO sale_items
           (sale_id, product_id, product_name, unit, quantity, cost_price, unit_price, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newSaleId,
            line.productId,
            line.productName,
            line.unit,
            line.quantity,
            line.costPrice,
            line.unitPrice,
            line.subtotal,
          ]
        );

        await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [
          line.newStock,
          line.productId,
        ]);

        await conn.execute(
          `INSERT INTO stock_movements
           (product_id, type, quantity, previous_stock, new_stock, reference_type, reference_id, notes, created_by)
           VALUES (?, 'out', ?, ?, ?, 'sale', ?, ?, ?)`,
          [
            line.productId,
            line.quantity,
            line.previousStock,
            line.newStock,
            newSaleId,
            `Penjualan ${invoiceNumber}`,
            ctx.effectiveUser.id,
          ]
        );
      }

      // Record cash/bank inflow if paid > 0
      const salesRevAccId = await getAccountIdByCode(conn, '4101');
      if (effectivePaid > 0) {
        await conn.execute(
          `INSERT INTO transactions
           (type, wallet_id, account_id, category, amount, transaction_date, description, reference_type, reference_id, created_by)
           VALUES ('income', ?, ?, 'Penjualan Produk', ?, ?, ?, 'sale', ?, ?)`,
          [
            walletId,
            salesRevAccId,
            effectivePaid,
            saleDate,
            `Nota ${invoiceNumber} - ${customerName}`,
            newSaleId,
            ctx.effectiveUser.id,
          ]
        );

        await conn.execute('UPDATE wallets SET current_balance = current_balance + ? WHERE id = ?', [
          effectivePaid,
          walletId,
        ]);
      }

      // Double-entry accounting journal
      const cashAccId = await getAccountIdByCode(conn, '1101');
      const arAccId = await getAccountIdByCode(conn, '1102');
      const invAccId = await getAccountIdByCode(conn, '1103');
      const cogsAccId = await getAccountIdByCode(conn, '5101');

      const unpaidAmount = Math.max(0, totalAmount - effectivePaid);
      const journalLines = [];
      if (effectivePaid > 0 && cashAccId) {
        journalLines.push({
          accountId: cashAccId,
          debit: effectivePaid,
          credit: 0,
          memo: `Pembayaran ${invoiceNumber}`,
        });
      }
      if (unpaidAmount > 0 && arAccId) {
        journalLines.push({
          accountId: arAccId,
          debit: unpaidAmount,
          credit: 0,
          memo: `Piutang ${customerName}`,
        });
      }
      if (totalAmount > 0 && salesRevAccId) {
        journalLines.push({
          accountId: salesRevAccId,
          debit: 0,
          credit: totalAmount,
          memo: `Penjualan ${invoiceNumber}`,
        });
      }
      if (totalCogs > 0 && cogsAccId && invAccId) {
        journalLines.push({
          accountId: cogsAccId,
          debit: totalCogs,
          credit: 0,
          memo: `HPP ${invoiceNumber}`,
        });
        journalLines.push({
          accountId: invAccId,
          debit: 0,
          credit: totalCogs,
          memo: `Keluar persediaan ${invoiceNumber}`,
        });
      }

      if (journalLines.length >= 2) {
        await createJournalEntry(conn, {
          entryDate: saleDate,
          description: `Penjualan ${invoiceNumber} (${customerName})`,
          referenceType: 'sale',
          referenceId: newSaleId,
          createdBy: ctx.effectiveUser.id,
          lines: journalLines,
        });
      }

      return newSaleId;
    });

    return Response.json({ id: saleId, ok: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/sales error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
