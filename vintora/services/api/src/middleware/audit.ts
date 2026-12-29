import type { Request, Response, NextFunction } from 'express';
import { safeLogPath } from '../lib/log-redaction.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function actionFor(req: Request): string {
  return `${req.method.toLowerCase()}:${safeLogPath(req.originalUrl)}`;
}

/**
 * Structured stdout request audit baseline. Financial, approval and catalogue
 * events additionally use append-only database audit tables. Production must
 * ship these records to a retained, append-only audit store.
 */
export function auditRequests(req: Request, res: Response, next: NextFunction): void {
  if (!MUTATING.has(req.method)) {
    next();
    return;
  }

  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const status = res.statusCode;
    const result = status === 401 || status === 403
      ? 'denied'
      : status >= 400 ? 'failure' : 'success';
    const record = {
      type: 'request_audit',
      at: new Date().toISOString(),
      requestId: req.id,
      action: actionFor(req),
      actor: req.auth?.userId ?? 'anonymous',
      roles: req.auth?.roles ?? [],
      source: 'api',
      method: req.method,
      path: safeLogPath(req.originalUrl),
      status,
      result,
      reason: null,
      durationMs: Number(process.hrtime.bigint() - started) / 1_000_000,
      retentionClass: 'operational',
    };
    console.log(JSON.stringify(record));
  });
  next();
}
