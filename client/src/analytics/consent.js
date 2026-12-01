/**
 * Cookie/storage consent helpers. Consent is stored in first-party
 * localStorage only — no cookie and no identifier is sent anywhere until the
 * visitor allows analytics.
 */
export const CONSENT_STORAGE_KEY = 'fxy_cookie_consent';
export const CONSENT_VERSION = '2026-11';
export const CONSENT_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 180;

export const OPT_OUT_STORAGE_KEY = 'fxy_analytics_optout';
export const SESSION_STORAGE_KEY = 'fxy_analytics_session';

function safeStorage(kind) {
  try {
    return window[kind] ?? null;
  } catch {
    // Storage can be blocked (private mode, browser policy); the site still works.
    return null;
  }
}

/** Returns saved preferences, or null when absent, stale or from an older policy. */
export function readConsent() {
  const store = safeStorage('localStorage');
  if (!store) return null;

  try {
    const raw = store.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== CONSENT_VERSION) return null;

    const updated = Date.parse(parsed.updatedAt ?? '');
    if (!Number.isFinite(updated) || Date.now() - updated > CONSENT_MAX_AGE_MS) return null;

    return {
      necessary: true,
      analytics: parsed.analytics === true,
      functional: parsed.functional === true,
      version: CONSENT_VERSION,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function writeConsent({ analytics = false, functional = false } = {}) {
  const record = {
    necessary: true,
    analytics: Boolean(analytics),
    functional: Boolean(functional),
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };

  try {
    safeStorage('localStorage')?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* preferences simply will not persist */
  }

  return record;
}

export function isAnalyticsOptedOut() {
  try {
    return safeStorage('localStorage')?.getItem(OPT_OUT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAnalyticsOptOut(value) {
  try {
    const store = safeStorage('localStorage');
    if (!store) return;
    if (value) store.setItem(OPT_OUT_STORAGE_KEY, '1');
    else store.removeItem(OPT_OUT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
