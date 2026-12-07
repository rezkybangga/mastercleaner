import os from 'os';
import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    const { error } = await requireAdmin();
    if (error) return error;

    const cpus = os.cpus() || [];
    const cpuCount = Math.max(cpus.length, 1);
    const load1m = os.loadavg()[0] || 0;
    let cpuPercent = Math.min(99, Math.round((load1m / cpuCount) * 100));

    // Windows os.loadavg() returns [0,0,0]; estimate from CPU idle times when 0
    if (cpuPercent === 0 && cpus.length > 0) {
      let totalIdle = 0;
      let totalTick = 0;
      for (const cpu of cpus) {
        const times = cpu.times;
        totalIdle += times.idle;
        totalTick += times.user + times.nice + times.sys + times.idle + times.irq;
      }
      if (totalTick > 0) {
        cpuPercent = Math.max(4, Math.min(95, Math.round(((totalTick - totalIdle) / totalTick) * 100)));
      }
    }

    const totalMem = os.totalmem() || 1;
    const freeMem = os.freemem() || 0;
    const memPercent = Math.round(((totalMem - freeMem) / totalMem) * 100);

    // Query SQL database storage size
    let dbSizeBytes = 0;
    let tableCount = 0;
    try {
      const rows = await query(
        `SELECT
           COUNT(*) AS table_count,
           COALESCE(SUM(data_length + index_length), 0) AS size_bytes
         FROM information_schema.TABLES
         WHERE table_schema = DATABASE()`
      );
      tableCount = Number(rows[0]?.table_count || 0);
      dbSizeBytes = Number(rows[0]?.size_bytes || 0);
    } catch {
      dbSizeBytes = 0;
    }

    // TiDB Serverless free tier quota reference: 5 GB (5120 MB)
    const dbSizeMb = Number((dbSizeBytes / (1024 * 1024)).toFixed(2));
    const quotaMb = 5120;
    const storagePercent = Math.min(100, Number(((dbSizeMb / quotaMb) * 100).toFixed(2)));

    return Response.json({
      cpuPercent,
      memPercent,
      dbSizeMb,
      quotaMb,
      storagePercent,
      tableCount,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('System metrics error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
