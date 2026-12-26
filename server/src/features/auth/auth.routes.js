import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import {
  handleCreateAdmin,
  handleDeleteAdmin,
  handleListAdmins,
  handleLogin,
  handleMe,
  handleUpdateAdmin,
} from './auth.controller.js';

export const authRouter = Router();
