import rateLimit from 'express-rate-limit';
import type {Request, RequestHandler} from 'express';

const enabled = process.env.RATE_LIMIT_ENABLED !== 'false';
const noop: RequestHandler = (_req, _res, next) => next();

function makeLimiter(opts: Parameters<typeof rateLimit>[0]): RequestHandler {
  return enabled ? (rateLimit(opts) as RequestHandler) : noop;
}

const rateLimitHandler: RequestHandler = (_req, res) => {
  res.status(429).json({
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests. Please try again later.'
  });
};

const AUTH_WINDOW_MINUTES = 15;

const authAttemptsHandler: RequestHandler = (_req, res) => {
  res.status(429).json({
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: `Too many attempts for this email. Please wait ${AUTH_WINDOW_MINUTES} minutes and try again.`
  });
};

/**
 * Counts per visitor *and* email address. Behind Vercel's /api proxy many students can reach the
 * backend from the same address, so an IP-only key would let one person's typos lock out everyone.
 * x-real-ip is set by Vercel's edge; locally it is absent and req.ip is used.
 */
function visitorAndEmailKey(req: Request) {
  const visitor = (req.headers['x-real-ip'] as string | undefined) ?? req.ip ?? 'unknown';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  return `${visitor}|${email}`;
}

// shortcut: in-memory counts are per serverless instance and reset on cold starts; move to a shared store (e.g. Redis) if brute-force protection must be strict.
const authAttemptLimits = {
  windowMs: AUTH_WINDOW_MINUTES * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: visitorAndEmailKey,
  // The key above deliberately doesn't use X-Forwarded-For, so skip the library's warning about it.
  validate: {xForwardedForHeader: false},
  handler: authAttemptsHandler
} as const;

/** Sign-in: only wrong-password attempts count; signing in successfully never locks anyone out. */
export const loginLimiter = makeLimiter({...authAttemptLimits, skipSuccessfulRequests: true});

/** Sign-up, email verification and password reset codes. */
export const authLimiter = makeLimiter(authAttemptLimits);

export const authActionLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

export const authReadLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

export const uploadLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

export const defaultLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});
