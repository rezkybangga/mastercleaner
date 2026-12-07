import { ensureDatabaseInitialized } from '@/lib/db-init';
import { getAuthContext } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const ctx = await getAuthContext();
    if (!ctx) {
      return Response.json({ error: 'Belum login' }, { status: 401 });
    }

    const settingsRows = await query('SELECT * FROM store_settings ORDER BY id ASC LIMIT 1');
    return Response.json({
      authUser: ctx.authUser,
      effectiveUser: ctx.effectiveUser,
      isImpersonating: ctx.isImpersonating,
      storeSettings: settingsRows[0] || {
        store_name: 'MasterCleaner',
        tagline: 'Solusi Produk Pembersih Berkualitas',
      },
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
