const buckets = new Map();

/**
 * In-memory fixed-window rate limiter keyed by client IP.
 * When `skipSuccessful` is true, 2xx/3xx responses do not consume attempts.
 */
export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 10,
  skipSuccessful = false,
  message = 'Too many requests, please try again later',
} = {}) {
  return (req, res, next) => {
    const key = req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
    const now = Date.now();

    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
