import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { handleCreateSheet, handleListSheets, handleMarkPrinted } from './sheets.controller.js';

export const sheetsRouter = Router();

sheetsRouter.use(authGuard, requirePermission('sheets:manage'));
sheetsRouter.get('/', handleListSheets);
sheetsRouter.post('/', handleCreateSheet);
sheetsRouter.patch('/:id/printed', handleMarkPrinted);
