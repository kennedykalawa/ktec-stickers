import { Router } from 'express';
import { authGuard } from '../../shared/middleware/auth-guard.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import { handleLogin, handleMe } from './auth.controller.js';

export const authRouter = Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes.',
});

authRouter.post('/login', loginLimiter, handleLogin);
authRouter.get('/me', authGuard, handleMe);
