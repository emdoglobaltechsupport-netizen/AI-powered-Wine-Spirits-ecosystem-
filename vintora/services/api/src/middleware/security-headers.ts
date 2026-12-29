import type { Request, Response, NextFunction } from 'express';

/**
 * Baseline HTTP response headers for the prototype API and storefront.
 *
 * These are defence-in-depth defaults for the zero-build prototype, not
 * production deployment evidence: TLS, HSTS, reverse-proxy policy and
 * production CSP tuning remain deployment/launch gaps.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  if (req.path.startsWith('/v1')) res.setHeader('Cache-Control', 'no-store');
  next();
}
