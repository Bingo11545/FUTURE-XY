import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { socialLinkDefaults, socialLinks as officialLinks } from '@futurexy/shared';
import { api } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';

const SettingsContext = createContext(null);

const FALLBACK_LINKS = socialLinkDefaults
  .filter((item) => item.enabled && item.showOnSite)
  .sort((a, b) => a.order - b.order);

/**
 * Loads editable settings once. If the API is unavailable the official shared
 * configuration is used, so contact links never disappear from the site.
 */
export function SiteSettingsProvider({ children }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setEnabled(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  const { data } = useApi(
    (signal) =>
      enabled
        ? api.get('/settings/public', { signal }).then((payload) => payload.data)
        : Promise.resolve(null),
    [enabled],
  );

  const value = useMemo(() => {
    const links = data?.socialLinks?.length ? data.socialLinks : FALLBACK_LINKS;

    return {
      settings: data ?? null,
      socialLinks: [...links].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      contact: {
        telegram: data?.contact?.telegram || officialLinks.telegramContact,
        whatsapp: data?.contact?.whatsapp || officialLinks.whatsapp,
        phone: data?.contact?.phone ?? '',
        email: data?.contact?.email ?? '',
      },
    };
  }, [data]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SettingsContext);

  // Pages rendered outside the provider still get the official links.
  return (
    context ?? {
      settings: null,
      socialLinks: FALLBACK_LINKS,
      contact: {
        telegram: officialLinks.telegramContact,
        whatsapp: officialLinks.whatsapp,
        phone: '',
        email: '',
      },
    }
  );
}
