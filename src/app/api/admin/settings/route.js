import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const [settingsRows, wallets] = await Promise.all([
      query('SELECT * FROM store_settings ORDER BY id ASC LIMIT 1'),
      query('SELECT * FROM wallets ORDER BY id ASC'),
    ]);

    return Response.json({
      settings: settingsRows[0] || {},
      wallets,
      dbConnected: true,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await request.json();
    const storeName = String(body.store_name || 'MasterCleaner').trim();
    const tagline = String(body.tagline || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const address = String(body.address || '').trim();
    const receiptFooter = String(body.receipt_footer || '').trim();
    const taxRate = Math.max(0, Number(body.tax_rate || 0));
    const lowStockThreshold = Math.max(1, parseInt(body.low_stock_threshold || 5, 10));

    const existing = await query('SELECT id FROM store_settings ORDER BY id ASC LIMIT 1');
    if (existing[0]) {
      await query(
        `UPDATE store_settings
         SET store_name = ?, tagline = ?, phone = ?, email = ?, address = ?, receipt_footer = ?, tax_rate = ?, low_stock_threshold = ?
         WHERE id = ?`,
        [storeName, tagline, phone, email, address, receiptFooter, taxRate, lowStockThreshold, existing[0].id]
      );
    } else {
      await query(
        `INSERT INTO store_settings (store_name, tagline, phone, email, address, receipt_footer, tax_rate, low_stock_threshold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [storeName, tagline, phone, email, address, receiptFooter, taxRate, lowStockThreshold]
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
