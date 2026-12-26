import { insertAuditLog, queryAuditLogs } from './audit.repo.js';

function serializeAuditRow(row) {
  let details = row.details_json;
  if (typeof details === 'string') {
    try {
      details = JSON.parse(details);
    } catch {
      details = null;
    }
  }
  return {
    id: row.id,
    actorId: row.actor_id,
    actorUsername: row.actor_username,
    action: row.action,
    target: row.target,
    details,
    ipAddress: row.ip_address,
    createdAt: row.created_at,
  };
}

/**
 * Records an admin or security audit event. Fails silently on DB error so
 * audit logging never breaks primary user requests.
 */
export async function recordAudit({ req, actor, action, target = null, details = null }) {
  try {
    const resolvedActor = actor || req?.admin || {};
    const ipAddress =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.ip ||
      req?.socket?.remoteAddress ||
      null;

    await insertAuditLog({
      actorId: resolvedActor.id || null,
      actorUsername: resolvedActor.username || 'anonymous',
      action,
      target,
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('[audit error]', err.message);
  }
}

export async function getAuditLogs(filters = {}) {
  const rows = await queryAuditLogs(filters);
  return rows.map(serializeAuditRow);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportAuditLogsCsv(filters = {}) {
  const logs = await getAuditLogs({ ...filters, limit: 500 });
  const header = ['ID', 'Timestamp', 'Actor', 'Action', 'Target', 'IP', 'Details'].join(',');
  const rows = logs.map((log) =>
    [
      log.id,
      new Date(log.createdAt).toISOString(),
      log.actorUsername,
      log.action,
      log.target || '',
      log.ipAddress || '',
      log.details ? JSON.stringify(log.details) : '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header, ...rows].join('\n');
}
