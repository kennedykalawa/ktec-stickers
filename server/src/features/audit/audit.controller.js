import { exportAuditLogsCsv, getAuditLogs } from './audit.service.js';

export async function handleListAuditLogs(req, res, next) {
  try {
    const logs = await getAuditLogs({
      action: req.query.action,
      actor: req.query.actor,
      search: req.query.search,
      limit: req.query.limit,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function handleExportAuditCsv(req, res, next) {
  try {
    const csv = await exportAuditLogsCsv({
      action: req.query.action,
      actor: req.query.actor,
      search: req.query.search,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ktec-audit-logs.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
