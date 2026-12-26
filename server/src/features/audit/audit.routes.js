import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { handleExportAuditCsv, handleListAuditLogs } from './audit.controller.js';

export const auditRouter = Router();

auditRouter.use(authGuard, requirePermission('audit:view'));
auditRouter.get('/', handleListAuditLogs);
auditRouter.get('/export', handleExportAuditCsv);
