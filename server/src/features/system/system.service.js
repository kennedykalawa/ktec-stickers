import { pool } from '../../shared/config/db.js';
import { env } from '../../shared/config/env.js';

const FREE_DB_LIMIT_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB TiDB Serverless free tier

async function safeCount(table) {
  try {
    const [rows] = await pool.execute(`SELECT COUNT(*) AS total FROM ${table}`);
    return Number(rows[0]?.total || 0);
  } catch {
    return 0;
  }
}

async function safeStorageBytes() {
  try {
    const [rows] = await pool.execute(
      'SELECT COALESCE(SUM(OCTET_LENGTH(data)), 0) AS total_bytes FROM stored_images',
    );
    return Number(rows[0]?.total_bytes || 0);
  } catch {
    return 0;
  }
}

/**
 * Collects live database latency, row counts, image storage quota status,
 * and Node.js runtime health metrics.
 */
export async function getSystemHealth() {
  const started = Date.now();
  let dbConnected = false;
  let dbLatencyMs = null;

  try {
    await pool.execute('SELECT 1');
    dbConnected = true;
    dbLatencyMs = Date.now() - started;
  } catch {
    dbConnected = false;
  }

  const [admins, stickers, catalogStickers, printSheets, storedImages, auditLogs, storageBytes] =
    await Promise.all([
      safeCount('admins'),
      safeCount('stickers'),
      safeCount('catalog_stickers'),
      safeCount('print_sheets'),
      safeCount('stored_images'),
      safeCount('audit_logs'),
      safeStorageBytes(),
    ]);

  const storageMb = Number((storageBytes / (1024 * 1024)).toFixed(2));
  const quotaPercent = Number(((storageBytes / FREE_DB_LIMIT_BYTES) * 100).toFixed(2));
  const storageAlert = quotaPercent >= 80 ? 'warning' : 'ok';

  const mem = process.memoryUsage();

  return {
    status: dbConnected ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    database: {
      connected: dbConnected,
      latencyMs: dbLatencyMs,
      counts: {
        admins,
        stickers,
        catalogStickers,
        printSheets,
        storedImages,
        auditLogs,
      },
    },
    storage: {
      mode: env.cloudinaryUrl ? 'cloudinary' : env.storageMode,
      dbImageBytes: storageBytes,
      dbImageMb: storageMb,
      freeQuotaGb: 5,
      quotaPercent,
      alert: storageAlert,
    },
    server: {
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
    },
  };
}
