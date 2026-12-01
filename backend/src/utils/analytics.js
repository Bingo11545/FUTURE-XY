import crypto from 'node:crypto';
import { env } from '../config/env.js';

const DAY = 24 * 60 * 60 * 1000;

export const RANGE_OPTIONS = ['today', 'yesterday', '7d', '30d', '90d', 'custom'];

/* Dates -------------------------------------------------------------- */

export function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function parseDateOnly(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Turns a range key (or a custom from/to pair) into absolute dates. Everything
 * is computed in UTC so day buckets are stable regardless of server timezone.
 */
export function resolveRange(query = {}) {
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const requested = RANGE_OPTIONS.includes(String(query.range)) ? String(query.range) : '7d';

  const withDays = (range) => ({
    ...range,
    days: Math.max(1, Math.round((range.to.getTime() - range.from.getTime()) / DAY) + 1),
  });

  if (requested === 'today') {
    return withDays({ key: 'today', bucket: 'hour', from: todayStart, to: now });
  }

  if (requested === 'yesterday') {
    return withDays({
      key: 'yesterday',
      bucket: 'hour',
      from: new Date(todayStart.getTime() - DAY),
      to: new Date(todayStart.getTime() - 1),
    });
  }

  if (requested === '7d' || requested === '30d' || requested === '90d') {
    const days = Number.parseInt(requested, 10);
    return withDays({
      key: requested,
      bucket: 'day',
      from: new Date(todayStart.getTime() - (days - 1) * DAY),
      to: now,
    });
  }

  const from = parseDateOnly(query.from);
  const toDay = parseDateOnly(query.to);

  if (from && toDay && from <= toDay) {
    let to = new Date(toDay.getTime() + DAY - 1);
    if (to > now) to = now;
    const span = Math.round((to.getTime() - from.getTime()) / DAY);
    // A custom range is capped so a single report can never scan years of data.
    if (span <= 366) {
      return withDays({ key: 'custom', bucket: span <= 2 ? 'hour' : 'day', from, to });
    }
  }

  return withDays({
    key: '7d',
    bucket: 'day',
    from: new Date(todayStart.getTime() - 6 * DAY),
    to: now,
  });
}

/* IP addresses ------------------------------------------------------- */

export function normalizeIp(raw) {
  let ip = String(raw ?? '').trim();
  if (!ip) return '';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  const zoneIndex = ip.indexOf('%');
  if (zoneIndex > 0) ip = ip.slice(0, zoneIndex);
  return ip.slice(0, 45);
}

export function isLoopbackIp(ip) {
  return ip === '::1' || ip === 'localhost' || ip.startsWith('127.');
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6 = /^[0-9a-f:]{2,45}$/i;

export function isValidIp(value) {
  const ip = normalizeIp(value);
  if (!ip) return false;
  if (IPV4.test(ip)) return true;
  return ip.includes(':') && IPV6.test(ip);
}

/** Salted hash, used only for unique-visitor counting. It cannot be reversed. */
export function hashIp(ip) {
  if (!ip) return '';
  return crypto.createHash('sha256').update(`${env.sessionSecret}:${ip}`).digest('hex').slice(0, 32);
}

/* Request data ------------------------------------------------------- */

export function sanitizePath(value) {
  const text = String(value ?? '').trim().slice(0, 300);
  if (!text.startsWith('/')) return '';

  let pathname;
  try {
    // Parsing strips query strings and fragments, so no parameters are stored.
    pathname = new URL(text, 'http://analytics.local').pathname;
  } catch {
    return '';
  }

  pathname = pathname.replace(/[\u0000-\u001f\u007f]/g, '');
  if (!pathname.startsWith('/')) return '';
  return pathname.slice(0, 200);
}

export function sanitizeTitle(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

const SEARCH_HOSTS = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'search.yahoo.',
  'yandex.',
  'baidu.com',
  'ecosia.org',
  'startpage.com',
  'search.brave.com',
  'qwant.com',
];

const SOCIAL_HOSTS = [
  'facebook.com',
  'fb.com',
  'instagram.com',
  't.me',
  'telegram.org',
  'telegram.me',
  'twitter.com',
  'x.com',
  'tiktok.com',
  'linkedin.com',
  'youtube.com',
  'youtu.be',
  'whatsapp.com',
  'wa.me',
  'reddit.com',
  'pinterest.',
  'threads.net',
];

function classifySource(host) {
  if (SEARCH_HOSTS.some((item) => host === item || host.endsWith(`.${item}`) || host.startsWith(item) || host.includes(item))) {
    return 'search';
  }
  if (SOCIAL_HOSTS.some((item) => host === item || host.endsWith(`.${item}`) || host.includes(item))) {
    return 'social';
  }
  return 'referral';
}

function ownHosts() {
  const hosts = new Set();
  for (const value of [env.clientUrl, env.adminUrl]) {
    try {
      const url = new URL(value.split(',')[0].trim());
      hosts.add(url.hostname.toLowerCase());
    } catch {
      /* ignore malformed configuration */
    }
  }
  return hosts;
}

/**
 * Keeps the referring host only (never its query string, which can contain
 * search terms or tokens) and maps it to a coarse traffic source.
 */
export function sanitizeReferrer(value) {
  const text = String(value ?? '').trim().slice(0, 400);
  if (!text) return { referrerHost: '', source: 'direct' };

  let url;
  try {
    url = new URL(text);
  } catch {
    return { referrerHost: '', source: 'direct' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { referrerHost: '', source: 'direct' };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '').slice(0, 120);
  if (!host || ownHosts().has(host)) return { referrerHost: '', source: 'internal' };

  return { referrerHost: host, source: classifySource(host) };
}

/** Accepts only the coarse geo headers our own host/CDN sets in front of Express. */
export function readGeoHeaders(req) {
  if (!env.analytics.geoHeaders) return { countryCode: '', region: '', city: '', timezone: '' };

  const pick = (names) => {
    for (const name of names) {
      const value = req.get(name);
      if (value) return value;
    }
    return '';
  };

  const clean = (value, max = 60) => {
    let text = String(value ?? '').trim();
    if (!text) return '';
    try {
      text = decodeURIComponent(text);
    } catch {
      /* keep the raw value when decoding fails */
    }
    return text
      .replace(/[^\p{L}\p{N}\s.,'’()/_-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);
  };

  const code = clean(pick(['cf-ipcountry', 'x-vercel-ip-country']), 3).toUpperCase();

  return {
    countryCode: /^[A-Z0-9]{2}$/.test(code) ? code : '',
    region: clean(pick(['cf-region', 'x-vercel-ip-country-region'])),
    city: clean(pick(['cf-ipcity', 'x-vercel-ip-city'])),
    timezone: clean(pick(['cf-timezone', 'x-vercel-ip-timezone'])),
  };
}

/* Reporting helpers -------------------------------------------------- */

export function eachDay(from, to) {
  const days = [];
  let cursor = startOfUtcDay(from);
  const end = startOfUtcDay(to);
  while (cursor <= end && days.length < 400) {
    days.push(dayKey(cursor));
    cursor = new Date(cursor.getTime() + DAY);
  }
  return days;
}

export function eachHour(from, to) {
  const hours = [];
  let cursor = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), from.getUTCHours()),
  );
  while (cursor <= to && hours.length < 240) {
    hours.push(`${cursor.toISOString().slice(0, 13)}:00`);
    cursor = new Date(cursor.getTime() + 60 * 60 * 1000);
  }
  return hours;
}

export function formatDayLabel(key) {
  return new Date(`${key}T00:00:00.000Z`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function secondsBetween(first, last) {
  if (!first || !last) return 0;
  return Math.max(0, Math.round((new Date(last).getTime() - new Date(first).getTime()) / 1000));
}

export function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}
