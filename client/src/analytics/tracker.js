import { SESSION_STORAGE_KEY, isAnalyticsOptedOut } from './consent.js';

/**
 * Lightweight first-party page-view tracker.
 *
 * Nothing is sent until the visitor has allowed analytics (or the owner has
 * switched consent off in the dashboard). Only a path, a page title and — for
 * the first view of a session — the referring host are sent. Query strings,
 * form values and cookies are never included.
 */
const API_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;
const ALLOW_LOCALHOST = import.meta.env.VITE_ANALYTICS_DEV === 'true';
const DUPLICATE_WINDOW_MS = 2500;

const state = {
  loaded: false,
  enabled: false,
  consentRequired: true,
  sessionTimeoutMs: 30 * 60 * 1000,
  allowed: false,
  functional: false,
  lastPath: '',
  lastAt: 0,
};

const snapshot = () => ({
  enabled: state.enabled,
  consentRequired: state.consentRequired,
  sessionTimeoutMinutes: Math.round(state.sessionTimeoutMs / 60000),
});

let pending = null;

/** Loads the public analytics configuration once per page load. */
export function loadAnalyticsConfig() {
  if (pending) return pending;

  pending = (async () => {
    try {
      const response = await fetch(`${API_BASE}/analytics/config`, {
        credentials: 'omit',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const payload = await response.json();
        const data = payload?.data;
        if (data) {
          state.enabled = data.enabled !== false;
          state.consentRequired = data.consentRequired !== false;
          state.sessionTimeoutMs = Math.max(5, Number(data.sessionTimeoutMinutes) || 30) * 60 * 1000;
        }
      }
    } catch {
      // Analytics is optional: an unreachable API must never affect the website.
    }

    state.loaded = true;
    return snapshot();
  })();

  return pending;
}

export function setConsentState({ allowed, functional, sessionTimeoutMinutes } = {}) {
  state.allowed = allowed === true;
  state.functional = functional === true;
  if (sessionTimeoutMinutes) state.sessionTimeoutMs = Math.max(5, sessionTimeoutMinutes) * 60 * 1000;
}

function sessionArea() {
  try {
    return state.functional ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function readSession() {
  const area = sessionArea();
  if (!area) return null;

  try {
    const raw = area.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed?.id || !/^[a-f0-9]{32}$/.test(parsed.id)) return null;
    if (Date.now() - Number(parsed.last ?? 0) > state.sessionTimeoutMs) return null;

    return parsed;
  } catch {
    return null;
  }
}

function writeSession(id) {
  const area = sessionArea();
  if (!area) return;

  try {
    area.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id, last: Date.now() }));
  } catch {
    /* ignore quota or privacy errors */
  }
}

export function clearAnalyticsSession() {
  for (const kind of ['localStorage', 'sessionStorage']) {
    try {
      window[kind]?.removeItem(SESSION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
}

/** Development machines, loopback hosts, Do Not Track and owner opt-out. */
export function isTrackingExcluded() {
  if (typeof window === 'undefined') return true;
  if (import.meta.env.DEV && !ALLOW_LOCALHOST) return true;

  const host = window.location.hostname;
  const isLocal =
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local');
  if (isLocal && !ALLOW_LOCALHOST) return true;

  const dnt = navigator.doNotTrack ?? window.doNotTrack ?? navigator.msDoNotTrack;
  if (dnt === '1' || dnt === 'yes') return true;

  return isAnalyticsOptedOut();
}

function normalizePath(value) {
  const text = String(value ?? '/').split('?')[0].split('#')[0].trim();
  return text.startsWith('/') ? text.slice(0, 200) : '';
}

/**
 * Records one page view. Safe to call from every route change.
 * `allowed`/`functional` are passed explicitly by the route tracker so the very
 * first view after a consent choice is not lost to effect ordering.
 */
export function trackPageView({ path, title, allowed, functional } = {}) {
  if (typeof allowed === 'boolean') state.allowed = allowed;
  if (typeof functional === 'boolean') state.functional = functional;
  if (!state.loaded || !state.enabled || !state.allowed) return;
  if (isTrackingExcluded()) return;

  const cleanPath = normalizePath(path);
  if (!cleanPath) return;

  const now = Date.now();
  // Route changes and React StrictMode can fire twice within a frame.
  if (cleanPath === state.lastPath && now - state.lastAt < DUPLICATE_WINDOW_MS) return;
  state.lastPath = cleanPath;
  state.lastAt = now;

  const session = readSession();
  const body = { path: cleanPath, title: String(title ?? '').slice(0, 120) };
  if (session?.id) body.sessionId = session.id;
  else body.referrer = typeof document !== 'undefined' ? document.referrer : '';

  try {
    fetch(`${API_BASE}/analytics/track`, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        const id = payload?.data?.sessionId;
        if (typeof id === 'string') writeSession(id);
      })
      .catch(() => {
        /* never surface tracking errors to the visitor */
      });
  } catch {
    /* ignore */
  }
}
