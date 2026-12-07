import { ensureDatabaseInitialized } from '../src/lib/db-init.js';
import { getPool } from '../src/lib/db.js';

async function main() {
  console.log('Menyiapkan schema & data awal MasterCleaner...');
  await ensureDatabaseInitialized();
  console.log('Database MasterCleaner siap! Akun default: admin / qwerty');
  const pool = getPool();
  await pool.end();
}

main().catch((err) => {
  console.error('Gagal melakukan seed database:', err);
  process.exit(1);
});
