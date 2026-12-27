import { recordVisitorActivity } from '../../features/visitors/visitors.service.js';

const SUSPICIOUS_PATTERN = /(\.\.[/\\]|<script\b|javascript:|union\s+select\b|\x00)/i;

/**
 * Blocks obvious path-traversal, null-byte, and script/SQL probe payloads in URLs
 * and query strings, recording blocked attempts for Super Admin review.
 */
export async function securityGuard(req, res, next) {
  const target = `${req.originalUrl || ''} ${JSON.stringify(req.query || {})}`;
