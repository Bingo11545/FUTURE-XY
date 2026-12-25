import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  socialLinkDefaults,
  socialLinks as officialLinks,
  mergeSocialLinks,
  normalizeTelegramContactUrl,
} from '@futurexy/shared';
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
    // Merge backend records over the official defaults so any platform missing
    // from older backends (e.g. LinkedIn) is still restored from the shared config.
    const links = data?.socialLinks?.length
      ? mergeSocialLinks(data.socialLinks).filter((item) => item.enabled && item.showOnSite)
      : FALLBACK_LINKS;

    return {
      settings: data ?? null,
      socialLinks: [...links].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      contact: {
        telegram: normalizeTelegramContactUrl(data?.contact?.telegram),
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
        telegram: normalizeTelegramContactUrl(officialLinks.telegramContact),
        whatsapp: officialLinks.whatsapp,
        phone: '',
        email: '',
      },
    }
  );
}
