import {
  fetchVisitorSummary24h,
  insertVisitorEvent,
  queryVisitorEvents,
} from './visitors.repo.js';

function cleanStr(val, maxLen = 64) {
  return String(val || '')
    .replace(/[\x00-\x1f\x7f]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function extractClientIp(req) {
  return (
    req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
    req?.ip ||
    req?.socket?.remoteAddress ||
    'unknown'
  ).slice(0, 64);
}

function serializeEvent(row) {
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
    sessionId: row.session_id,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    page: row.page,
    action: row.action,
    details,
    createdAt: row.created_at,
  };
}

/**
 * Records a sanitized visitor activity or security event without ever crashing
 * the primary request path.
 */
export async function recordVisitorActivity({ req, sessionId, page, action, details = null }) {
  try {
    await insertVisitorEvent({
      sessionId: cleanStr(sessionId, 64) || null,
      ipAddress: extractClientIp(req),
      userAgent: cleanStr(req?.headers?.['user-agent'], 250) || null,
      page: cleanStr(page, 64) || 'unknown',
      action: cleanStr(action, 64) || 'PAGE_VIEW',
      details,
    });
  } catch (err) {
    console.error('[visitor tracking error]', err.message);
  }
}

export async function getVisitorMonitor(filters = {}) {
  const [rows, summary] = await Promise.all([
    queryVisitorEvents(filters),
    fetchVisitorSummary24h(),
  ]);
  return {
    summary: {
      totalEvents24h: Number(summary.total_events || 0),
      uniqueIps24h: Number(summary.unique_ips || 0),
      orderEvents24h: Number(summary.order_events || 0),
      blockedEvents24h: Number(summary.blocked_events || 0),
    },
    events: rows.map(serializeEvent),
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportVisitorCsv(filters = {}) {
  const { events } = await getVisitorMonitor({ ...filters, limit: 500 });
  const header = ['ID', 'Timestamp', 'IP', 'Page', 'Action', 'Details', 'UserAgent'].join(',');
  const lines = events.map((ev) =>
    [
      ev.id,
      new Date(ev.createdAt).toISOString(),
      ev.ipAddress || '',
      ev.page,
      ev.action,
      ev.details ? JSON.stringify(ev.details) : '',
      ev.userAgent || '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header, ...lines].join('\n');
}
