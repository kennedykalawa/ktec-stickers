import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { handleCreateSheet, handleListSheets, handleMarkPrinted } from './sheets.controller.js';

export const sheetsRouter = Router();
