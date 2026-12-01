import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isAnalyticsOptedOut, readConsent, setAnalyticsOptOut, writeConsent } from '../../analytics/consent.js';
import { clearAnalyticsSession, loadAnalyticsConfig, setConsentState } from '../../analytics/tracker.js';

const ConsentContext = createContext(null);

const FALLBACK_CONFIG = {
  enabled: false,
  consentRequired: true,
  sessionTimeoutMinutes: 30,
  retentionDays: 90,
  ipRetentionDays: 30,
};

/**
 * Owns cookie preferences for the public site. Analytics runs only when the
 * visitor allowed it (or the dashboard owner disabled the consent gate).
 */
export function CookieConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => readConsent());
  const [config, setConfig] = useState(FALLBACK_CONFIG);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [optedOut, setOptedOut] = useState(() => isAnalyticsOptedOut());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadAnalyticsConfig().then((value) => {
      if (!active) return;
      if (value) setConfig((previous) => ({ ...previous, ...value }));
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const trackingAllowed =
    config.enabled && !optedOut && (!config.consentRequired || consent?.analytics === true);
  const functionalAllowed = consent?.functional === true;

  useEffect(() => {
    setConsentState({
      allowed: trackingAllowed,
      functional: functionalAllowed,
      sessionTimeoutMinutes: config.sessionTimeoutMinutes,
    });
    if (!trackingAllowed) clearAnalyticsSession();
  }, [trackingAllowed, functionalAllowed, config.sessionTimeoutMinutes]);

  const savePreferences = useCallback(({ analytics = false, functional = false }) => {
    const record = writeConsent({ analytics, functional });
    setConsent(record);
    setPreferencesOpen(false);
    return record;
  }, []);

  const acceptAll = useCallback(() => savePreferences({ analytics: true, functional: true }), [savePreferences]);
  const rejectOptional = useCallback(
    () => savePreferences({ analytics: false, functional: false }),
    [savePreferences],
  );

  const updateOptOut = useCallback((value) => {
    setAnalyticsOptOut(value);
    setOptedOut(value);
    if (value) clearAnalyticsSession();
  }, []);

  const value = useMemo(
    () => ({
      consent,
      config,
      optedOut,
      ready,
      trackingAllowed,
      bannerOpen: !consent,
      preferencesOpen,
      openPreferences: () => setPreferencesOpen(true),
      closePreferences: () => setPreferencesOpen(false),
      acceptAll,
      rejectOptional,
      savePreferences,
      setOptOut: updateOptOut,
    }),
    [
      consent,
      config,
      optedOut,
      ready,
      trackingAllowed,
      preferencesOpen,
      acceptAll,
      rejectOptional,
      savePreferences,
      updateOptOut,
    ],
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useCookieConsent() {
  const context = useContext(ConsentContext);

  if (!context) {
    return {
      consent: null,
      config: FALLBACK_CONFIG,
      optedOut: false,
      ready: false,
      trackingAllowed: false,
      bannerOpen: false,
      preferencesOpen: false,
      openPreferences: () => {},
      closePreferences: () => {},
      acceptAll: () => {},
      rejectOptional: () => {},
      savePreferences: () => {},
      setOptOut: () => {},
    };
  }

  return context;
}
