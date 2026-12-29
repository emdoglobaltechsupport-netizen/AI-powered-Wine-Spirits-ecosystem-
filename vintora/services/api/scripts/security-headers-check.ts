#!/usr/bin/env node
/**
 * Baseline response-header assertions.
 *
 * Prototype-only defence-in-depth check; passing it is not TLS, HSTS,
 * reverse-proxy, CSP production tuning or launch security evidence.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import { securityHeaders } from '../src/middleware/security-headers.js';

const probe = express();
probe.use(securityHeaders);
probe.get('/', (_req, res) => res.type('html').send('<!doctype html><title>Vintora</title>'));
probe.get('/v1/__header_probe', (_req, res) => res.json({ ok: true }));

const server = createServer(probe);
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = server.address();
assert.ok(address && typeof address === 'object');
const base = `http://127.0.0.1:${address.port}`;

try {
  const storefront = await fetch(`${base}/`);
  assert.equal(storefront.status, 200);
  assert.equal(storefront.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(storefront.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(storefront.headers.get('x-frame-options'), 'DENY');
  assert.equal(storefront.headers.get('permissions-policy'), 'geolocation=(), camera=(), microphone=()');
  const csp = storefront.headers.get('content-security-policy') ?? '';
  for (const directive of ["default-src 'self'", "script-src 'self'", "frame-ancestors 'none'", "object-src 'none'"]) {
    assert.ok(csp.includes(directive), `CSP missing ${directive}`);
  }

  const api = await fetch(`${base}/v1/__header_probe`);
  assert.equal(api.status, 200);
  assert.equal(api.headers.get('cache-control'), 'no-store');
  assert.equal(api.headers.get('x-content-type-options'), 'nosniff');

  console.log('Security headers check passed: 11 assertions.');
} finally {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
}
