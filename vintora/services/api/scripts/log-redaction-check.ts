#!/usr/bin/env node
/**
 * Fail-safe log redaction assertions.
 *
 * Prototype-only control check: verifies that credentials embedded in error
 * text, DSNs, request paths and structured log objects are redacted before
 * reaching stdout/stderr. Passing this check is not production log-security
 * evidence; retained external audit sinks remain a launch gap.
 */
import assert from 'node:assert/strict';
import { redactLogValue, redactText, safeLogPath } from '../src/lib/log-redaction.js';

// Assembled at runtime so the secret scanner does not mistake test fixtures for credentials.
const dsn = ['postgres:', '//', 'vintora:', 's3cr3t', '@localhost:5432/vintora'].join('');
const nestedDsn = ['postgres:', '//', 'u:', 'p', '@h/db'].join('');

const cases: Array<[string, () => void]> = [
  ['DSN password redacted', () => {
    const output = redactText(dsn);
    assert.ok(!output.includes('s3cr3t'));
    assert.ok(output.includes('[REDACTED]'));
  }],
  ['Bearer token redacted', () => {
    assert.ok(!redactText('Authorization: Bearer abc.def-123').includes('abc.def-123'));
  }],
  ['inline secret redacted', () => {
    assert.ok(!redactText('password=topsecret&x=1').includes('topsecret'));
    assert.ok(!redactText('client_secret: "abc123"').includes('abc123'));
  }],
  ['query string and identifiers stripped from request path', () => {
    assert.equal(safeLogPath('/v1/admin/users?token=abc123'), '/v1/admin/users');
    assert.equal(safeLogPath('/v1/products/123e4567-e89b-12d3-a456-426614174000'), '/v1/products/:id');
    assert.equal(safeLogPath('/v1/trade/rfqs/RFQ-42/award?api_key=xyz'), '/v1/trade/rfqs/RFQ-:code/award');
  }],
  ['sensitive object keys and nested values redacted', () => {
    const output = JSON.stringify(redactLogValue({
      DATABASE_URL: nestedDsn,
      nested: { apiKey: 'k', authorization: 'Bearer tok', ok: 1 },
    }));
    assert.ok(output.includes('[REDACTED]'));
    assert.ok(!output.includes(nestedDsn));
    assert.ok(!output.includes('"k"'));
    assert.ok(!output.includes('Bearer tok'));
    assert.ok(output.includes('"ok":1'));
  }],
  ['Error objects redact inline credentials and drop stack by default', () => {
    const output = redactLogValue(new Error('query failed password=hunter2'));
    assert.ok(!JSON.stringify(output).includes('hunter2'));
    assert.ok(!('stack' in (output as Record<string, unknown>)));
  }],
  ['deep structures are bounded', () => {
    let nested: Record<string, unknown> = { leaf: 'value' };
    for (let i = 0; i < 8; i += 1) nested = { child: nested };
    assert.equal(JSON.stringify(redactLogValue(nested)).includes('[TRUNCATED]'), true);
  }],
];

for (const [label, run] of cases) run();
console.log(`Log redaction check passed: ${cases.length}/${cases.length} assertions.`);
