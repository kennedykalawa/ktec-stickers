import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { getSystemHealth } from './system.service.js';

export const systemRouter = Router();

systemRouter.get('/health', authGuard, requirePermission('audit:view'), async (_req, res, next) => {
  try {
    const health = await getSystemHealth();
    res.json(health);
  } catch (err) {
    next(err);
  }
});
