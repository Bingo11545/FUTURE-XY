/**
 * The single source of official FUTURE XY links.
 * The dashboard can override these in MongoDB; these values are also the
 * fallback when settings are unavailable.
 */
export const socialLinks = {
  telegramContact: 'https://t.me/h1webdevelopment',
  telegramGroup: 'https://t.me/FUTUREXY01',
  telegramChannel: 'https://t.me/FUTUREXY0',
  whatsapp: 'https://wa.me/251935224855',
  tiktok: 'https://www.tiktok.com/@futurexy0',
  x: 'https://x.com/futurexy8t',
  facebook: 'https://www.facebook.com/people/Futurexy/61596711419287/',
  linkedin: 'https://www.linkedin.com/company/futurexy01/',
};

export const TELEGRAM_SUPPORT_URL = socialLinks.telegramContact;

const LEGACY_TELEGRAM_CONTACT = /^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/h1webdevlopment\/?(?:[?#].*)?$/i;

/** Maps the retired Telegram support handle to the current account. */
export function normalizeTelegramContactUrl(url, fallback = socialLinks.telegramContact) {
  const value = String(url ?? '').trim();
  if (!value) return fallback;
  return LEGACY_TELEGRAM_CONTACT.test(value) ? fallback : value;
}
export const WHATSAPP_NUMBER = '+251935224855';
export const WHATSAPP_DISPLAY_NUMBER = '+251 935 224 855';
export const WHATSAPP_URL = socialLinks.whatsapp;

/**
 * Default records stored in the database on first boot. `enabled` hides a link
 * everywhere; `showOnSite` controls the public website only.
 */
export const socialLinkDefaults = [
  {
    key: 'telegramContact',
    label: 'Telegram Support',
    url: socialLinks.telegramContact,
    enabled: true,
    showOnSite: true,
    order: 1,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    url: socialLinks.whatsapp,
    enabled: true,
    showOnSite: true,
    order: 2,
  },
  {
    key: 'telegramGroup',
    label: 'Telegram Group',
    url: socialLinks.telegramGroup,
    enabled: true,
    showOnSite: true,
    order: 3,
  },
  {
    key: 'telegramChannel',
    label: 'Telegram Channel',
    url: socialLinks.telegramChannel,
    enabled: true,
    showOnSite: true,
    order: 4,
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    url: socialLinks.tiktok,
    enabled: true,
    showOnSite: true,
    order: 5,
  },
  {
    key: 'x',
    label: 'X (Twitter)',
    url: socialLinks.x,
    enabled: true,
    showOnSite: true,
    order: 6,
  },
  {
    key: 'facebook',
    label: 'Facebook',
    url: socialLinks.facebook,
    enabled: true,
    showOnSite: true,
    order: 7,
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    url: socialLinks.linkedin,
    enabled: true,
    showOnSite: true,
    order: 8,
  },
];

export const SOCIAL_KEYS = socialLinkDefaults.map((item) => item.key);

export const SOCIAL_LABELS = socialLinkDefaults.reduce(
  (acc, item) => ({ ...acc, [item.key]: item.label }),
  {},
);

/** Only http(s) URLs are accepted for stored links. */
export function isValidHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Merges stored records over the defaults, keeping the official order. */
export function mergeSocialLinks(stored) {
  if (!Array.isArray(stored) || stored.length === 0) return socialLinkDefaults;

  // Normalize legacy unofficial URLs (e.g. web.facebook.com) to the official ones.
  const normalizeUrl = (key, url, fallback) => {
    const value = String(url ?? '').trim();
    if (!value) return fallback.url;
    if (key === 'facebook' && /web\.facebook\.com\/people\/Futurexy/i.test(value)) {
      return 'https://www.facebook.com/people/Futurexy/61596711419287/';
    }
    if (key === 'telegramContact') return normalizeTelegramContactUrl(value, fallback.url);
    return value;
  };

  return socialLinkDefaults.map((fallback) => {
    const match = stored.find((item) => item?.key === fallback.key);
    if (!match) return fallback;
    return {
      ...fallback,
      label: match.label || fallback.label,
      url: normalizeUrl(fallback.key, match.url, fallback) || fallback.url,
      enabled: match.enabled !== false,
      showOnSite: match.showOnSite !== false,
      order: Number.isFinite(match.order) ? match.order : fallback.order,
    };
  });
}

/** Public website list: enabled and allowed on the site. */
export const publicSocialLinks = (links) =>
  mergeSocialLinks(links)
    .filter((item) => item.enabled && item.showOnSite)
    .sort((a, b) => a.order - b.order);
