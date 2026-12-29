/**
 * Fail-safe log redaction helpers.
 *
 * Prototype logs must never emit credentials, tokens, connection strings or
 * request query values. These helpers are intentionally conservative: unknown
 * object shapes are walked recursively, sensitive keys are replaced, and
 * inline credential patterns in free-form error messages are scrubbed before
 * they reach stdout/stderr.
 */

const REDACTED = '[REDACTED]';
const MAX_DEPTH = 4;

const SENSITIVE_KEY = /(pass(word|phrase)?|secret|token|api[_-]?key|auth(orization)?|cookie|credential|dsn|database[_-]?url|private[_-]?key|signature|client[_-]?secret)/i;
// Explicit scheme allowlist avoids an ambiguous [a-z0-9+.-]* prefix that can
// backtrack quadratically on long untrusted strings without '://'.
const URL_CREDENTIALS = /((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|https?|wss?):\/\/)([^/\s:@]+):([^/\s@]+)@/gi;
const BEARER = /(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi;
const SECRET_KEY_SUFFIX = /(password|passwd|secret|token|api[_-]?key|authorization|auth|client[_-]?secret|access[_-]?token|refresh[_-]?token)$/i;
const VALUE_DELIMITER = /[\s,;"'}]/;

/**
 * Linear scan for `key: value` or `key=value` secrets. Avoids nested
 * quantifiers so untrusted log text cannot trigger polynomial backtracking.
 */
function redactInlineSecrets(text: string): string {
  const parts: string[] = [];
  let emitted = 0;
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (char !== ':' && char !== '=') {
      index += 1;
      continue;
    }
    const preceding = text.slice(Math.max(0, index - 48), index);
    const key = preceding.match(/[\w-]+$/)?.[0] ?? '';
    if (!key || !SECRET_KEY_SUFFIX.test(key)) {
      index += 1;
      continue;
    }
    let valueStart = index + 1;
    while (valueStart < text.length && (text[valueStart] === ' ' || text[valueStart] === '\t')) valueStart += 1;
    let valueEnd = valueStart;
    if (text[valueStart] === '"' || text[valueStart] === "'") {
      const quote = text[valueStart];
      valueEnd += 1;
      while (valueEnd < text.length && text[valueEnd] !== quote) valueEnd += 1;
      if (valueEnd < text.length) valueEnd += 1;
    } else {
      while (valueEnd < text.length && !VALUE_DELIMITER.test(text.charAt(valueEnd))) valueEnd += 1;
    }
    if (valueEnd <= valueStart) {
      index += 1;
      continue;
    }
    parts.push(text.slice(emitted, index + 1), REDACTED);
    emitted = valueEnd;
    index = valueEnd;
  }
  parts.push(text.slice(emitted));
  return parts.join('');
}

export function redactText(value: string): string {
  return redactInlineSecrets(
    value
      .replace(URL_CREDENTIALS, `$1$2:${REDACTED}@`)
      .replace(BEARER, `$1${REDACTED}`),
  );
}

/** Strip query strings and path identifiers before logging a request path. */
export function safeLogPath(originalUrl: string): string {
  return redactText((String(originalUrl ?? '').split('?')[0] ?? ''))
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/(sku|case|RFQ|VNT)-[A-Za-z0-9_-]+/gi, '/$1-:code');
}

/** Return a log-safe copy of an arbitrary value, redacting sensitive keys. */
export function redactLogValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > MAX_DEPTH) return '[TRUNCATED]';
  if (typeof value === 'string') return redactText(value);
  if (typeof value !== 'object') return value;
  if (value instanceof Error) {
    const err = value as Error & { code?: unknown };
    return {
      name: err.name,
      message: redactText(err.message),
      ...(err.code === undefined ? {} : { code: redactLogValue(err.code, depth + 1) }),
    };
  }
  if (Array.isArray(value)) return value.map((item) => redactLogValue(item, depth + 1));
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    result[key] = SENSITIVE_KEY.test(key) ? REDACTED : redactLogValue(item, depth + 1);
  }
  return result;
}
