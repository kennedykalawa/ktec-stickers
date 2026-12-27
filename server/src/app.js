import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './shared/config/env.js';
import { pingDatabase } from './shared/config/db.js';
import { errorHandler, notFoundHandler } from './shared/middleware/error-handler.js';
import { createRateLimiter } from './shared/middleware/rate-limit.js';
import { securityGuard } from './shared/middleware/security-guard.js';
import { authRouter } from './features/auth/auth.routes.js';
import { auditRouter } from './features/audit/audit.routes.js';
import { stickersRouter } from './features/stickers/stickers.routes.js';
import { sheetsRouter } from './features/sheets/sheets.routes.js';
import { systemRouter } from './features/system/system.routes.js';
import { visitorsRouter } from './features/visitors/visitors.routes.js';

/**
 * Creates and configures the Express modular monolith application.
 * Security headers and no-store cache rules are applied before any route handlers.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
