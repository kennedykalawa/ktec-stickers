import { Router } from 'express';
import { authGuard, requireSuperAdmin } from '../../shared/middleware/auth-guard.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import {
  exportVisitorCsv,
  getVisitorMonitor,
  recordVisitorActivity,
} from './visitors.service.js';

export const visitorsRouter = Router();

const trackLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many activity events',
});

visitorsRouter.post('/track', trackLimiter, async (req, res) => {
  const { sessionId, page, action, details } = req.body || {};
  await recordVisitorActivity({ req, sessionId, page, action, details });
  res.status(204).end();
});

visitorsRouter.get('/', authGuard, requireSuperAdmin, async (req, res, next) => {
  try {
    const data = await getVisitorMonitor({
      action: req.query.action,
      page: req.query.page,
      search: req.query.search,
      limit: req.query.limit,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

visitorsRouter.get('/export', authGuard, requireSuperAdmin, async (req, res, next) => {
  try {
    const csv = await exportVisitorCsv({
      action: req.query.action,
      page: req.query.page,
      search: req.query.search,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ktec-visitor-logs.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});
