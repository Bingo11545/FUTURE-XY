/**
 * IP helpers for the security layer. Everything here works on values that the
 * Express `req.ip` getter produced (already resolved through the configured
 * number of trusted proxy hops), never on a header a client can choose.
 */

const IPV4_BITS = 32;
const IPV6_BITS = 128;

const stripBrackets = (value) => value.replace(/^\[|\]$/g, '');

export function parseIPv4(input) {
  const value = String(input ?? '');
  const parts = value.split('.');
  if (parts.length !== 4) return null;

  let result = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    // Leading zeros are ambiguous (octal in some parsers), so reject them.
    if (part.length > 1 && part.startsWith('0')) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    result = (result << 8n) + BigInt(octet);
  }

  return { version: 4, value: result, bits: IPV4_BITS };
}

export function parseIPv6(input) {
  let value = String(input ?? '').toLowerCase();

  // An embedded IPv4 tail (::ffff:192.0.2.1) becomes two hex groups.
  if (value.includes('.')) {
    const lastColon = value.lastIndexOf(':');
    if (lastColon === -1) return null;
    const embedded = parseIPv4(value.slice(lastColon + 1));
    if (!embedded) return null;
    const high = ((embedded.value >> 16n) & 0xffffn).toString(16);
    const low = (embedded.value & 0xffffn).toString(16);
    value = `${value.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = value.split('::');
  if (halves.length > 2) return null;

  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 ? (halves[1] ? halves[1].split(':') : []) : [];
  const missing = 8 - head.length - tail.length;

  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 1) return null;

  const groups = [...head, ...Array(Math.max(0, missing)).fill('0'), ...tail];
  if (groups.length !== 8) return null;

  let result = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    result = (result << 16n) + BigInt(Number.parseInt(group, 16));
  }

  return { version: 6, value: result, bits: IPV6_BITS };
}

/** Returns `{ version, value }` where value is a BigInt, or null. */
export function parseIp(input) {
  const raw = stripBrackets(String(input ?? '').trim());
  if (!raw) return null;

  const withoutZone = raw.split('%')[0];
  const lower = withoutZone.toLowerCase();

  // IPv4-mapped IPv6 is treated as the IPv4 address it represents.
  if (lower.startsWith('::ffff:')) {
    const mapped = parseIPv4(lower.slice(7));
    if (mapped) return mapped;
  }

  if (lower.includes(':')) return parseIPv6(lower);
  return parseIPv4(lower);
}

/** Canonical text form used in storage and comparisons. */
export function normalizeIp(input) {
  const parsed = parseIp(input);
  if (!parsed) return '';
  if (parsed.version === 4) return formatIPv4(parsed.value);
  return formatIPv6(parsed.value);
}

function formatIPv4(value) {
  const parts = [];
  let rest = value;
  for (let index = 0; index < 4; index += 1) {
    parts.unshift(String(rest & 0xffn));
    rest >>= 8n;
  }
  return parts.join('.');
}

function formatIPv6(value) {
  const groups = [];
  let rest = value;
  for (let index = 0; index < 8; index += 1) {
    groups.unshift((rest & 0xffffn).toString(16));
    rest >>= 16n;
  }

  // Compress the longest run of zero groups, as RFC 5952 recommends.
  let bestStart = -1;
  let bestLength = 0;
  let currentStart = -1;
  let currentLength = 0;

  groups.forEach((group, index) => {
    if (group === '0') {
      if (currentStart === -1) currentStart = index;
      currentLength += 1;
      if (currentLength > bestLength) {
        bestLength = currentLength;
        bestStart = currentStart;
      }
    } else {
      currentStart = -1;
      currentLength = 0;
    }
  });

  if (bestLength < 2) return groups.join(':');
  const before = groups.slice(0, bestStart).join(':');
  const after = groups.slice(bestStart + bestLength).join(':');
  return `${before}::${after}`;
}

export function isValidIp(input) {
  return Boolean(parseIp(input));
}

/**
 * Parses `1.2.3.4`, `2001:db8::1` or `10.0.0.0/8` into a numeric range.
 * Returns null for anything malformed so callers can reject it.
 */
export function parseIpRule(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;

  const [addressPart, prefixPart, ...rest] = raw.split('/');
  if (rest.length > 0) return null;

  const parsed = parseIp(addressPart);
  if (!parsed) return null;

  const maxBits = parsed.bits;
  let prefix = maxBits;

  if (prefixPart !== undefined) {
    if (!/^\d{1,3}$/.test(prefixPart)) return null;
    prefix = Number(prefixPart);
    if (prefix < 0 || prefix > maxBits) return null;
  }

  const hostBits = BigInt(maxBits - prefix);
  const allOnes = (1n << BigInt(maxBits)) - 1n;
  const mask = hostBits === 0n ? allOnes : (allOnes << hostBits) & allOnes;
  const start = parsed.value & mask;
  const end = start | (allOnes & ~mask & allOnes);

  return {
    version: parsed.version,
    prefix,
    isRange: prefixPart !== undefined,
    value: prefixPart === undefined ? normalizeIp(addressPart) : `${normalizeIp(addressPart)}/${prefix}`,
    start,
    end,
  };
}

/** True when `ip` falls inside the parsed rule range. */
export function ipMatchesRule(ip, rule) {
  const parsed = parseIp(ip);
  if (!parsed || !rule) return false;
  if (parsed.version !== rule.version) return false;
  return parsed.value >= rule.start && parsed.value <= rule.end;
}

const PRIVATE_V4 = [
  ['10.0.0.0', 8],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['100.64.0.0', 10],
  ['0.0.0.0', 8],
  ['192.0.2.0', 24],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

const PRIVATE_RANGES = PRIVATE_V4.map(([address, prefix]) =>
  parseIpRule(`${address}/${prefix}`),
).concat([
  parseIpRule('::1/128'),
  parseIpRule('fc00::/7'),
  parseIpRule('fe80::/10'),
  parseIpRule('::/128'),
]);

export function isPrivateIp(input) {
  const ip = normalizeIp(input);
  if (!ip) return true;
  return PRIVATE_RANGES.some((rule) => ipMatchesRule(ip, rule));
}

export function isLoopbackIp(input) {
  const ip = normalizeIp(input);
  if (!ip) return false;
  if (ip === '::1') return true;
  return ip.startsWith('127.');
}

/**
 * Single source of truth for the client address. `req.ip` is derived by Express
 * from the socket and the configured trust-proxy hop count, so an attacker
 * cannot choose it by adding X-Forwarded-For headers beyond the trusted hops.
 */
export function clientIp(req) {
  return normalizeIp(req.ip ?? req.socket?.remoteAddress ?? '') || 'unknown';
}

/** Coarse pre-filter used before storing anything: only real addresses. */
export function isStorableIp(value) {
  const ip = normalizeIp(value);
  return Boolean(ip) && ip !== 'unknown';
}
