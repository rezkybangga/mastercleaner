import mysql from 'mysql2/promise';

const globalForDb = globalThis;

function buildConnectionConfig() {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const needsTls =
      databaseUrl.includes('tidbcloud.com') ||
      databaseUrl.includes('ssl=') ||
      databaseUrl.includes('ssl-mode=') ||
      process.env.DB_SSL === 'true';

    // Parse URL cleanly so we can pass explicit ssl options for TiDB Cloud
    const parsed = new URL(databaseUrl);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 4000),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'mastercleaner',
      ssl: needsTls
        ? {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: true,
          }
        : undefined,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
      decimalNumbers: true,
      timezone: '+07:00',
    };
  }

  const host = process.env.DB_HOST || '127.0.0.1';
  const needsTls = host.includes('tidbcloud.com') || process.env.DB_SSL === 'true';

  return {
    host,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'mastercleaner',
    ssl: needsTls
      ? {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: true,
        }
      : undefined,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    decimalNumbers: true,
    timezone: '+07:00',
  };
}

export function getPool() {
  if (!globalForDb.__mcPool) {
    globalForDb.__mcPool = mysql.createPool(buildConnectionConfig());
  }
  return globalForDb.__mcPool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function withTransaction(callback) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback errors
    }
    throw error;
  } finally {
    conn.release();
  }
}
