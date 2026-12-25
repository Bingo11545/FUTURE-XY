import {
  isValidHttpUrl,
  mergeSocialLinks,
  normalizeTelegramContactUrl,
  publicSocialLinks,
  socialLinkDefaults,
} from '@futurexy/shared/server';
import { WebsiteSettingsModel } from '../../models/WebsiteSettings.js';
import { ApiError } from '../../utils/ApiError.js';

const SOCIAL_KEYS = socialLinkDefaults.map((item) => item.key);

/** Creates the settings document with official defaults when missing. */
export async function ensureSettings() {
  const existing = await WebsiteSettingsModel.findOne({ key: 'site' });
  if (existing) {
    if (!existing.socialLinks?.length) {
      existing.socialLinks = socialLinkDefaults;
      await existing.save();
    }
    return existing;
  }

  return WebsiteSettingsModel.create({
    key: 'site',
    contact: { telegram: socialLinkDefaults[0].url, whatsapp: socialLinkDefaults[1].url },
    socialLinks: socialLinkDefaults,
  });
}

export async function getAdminSettings() {
  const settings = await ensureSettings();
  const plain = settings.toObject();

  return {
    siteName: plain.siteName,
    tagline: plain.tagline,
    description: plain.description,
    contact: {
      ...plain.contact,
      telegram: normalizeTelegramContactUrl(plain.contact?.telegram),
    },
    socialLinks: mergeSocialLinks(plain.socialLinks),
    updatedAt: plain.updatedAt,
  };
}

/** Public payload: only enabled links that are marked for the website. */
export async function getPublicSettings() {
  const settings = await ensureSettings();
  const plain = settings.toObject();

  return {
    siteName: plain.siteName,
    tagline: plain.tagline,
    description: plain.description,
    logo: plain.logo,
    contact: {
      ...plain.contact,
      telegram: normalizeTelegramContactUrl(plain.contact?.telegram),
    },
    social: plain.social,
    seo: plain.seo,
    socialLinks: publicSocialLinks(plain.socialLinks),
  };
}

function assertUrl(errors, field, value) {
  if (!value) return;
  if (!isValidHttpUrl(value)) {
    errors.push({ field, message: 'Enter a full http:// or https:// URL' });
  }
}

export async function updateSettings(payload = {}) {
  const errors = [];
  const contact = payload.contact ?? {};
  const socialLinks = Array.isArray(payload.socialLinks) ? payload.socialLinks : [];

  assertUrl(errors, 'contact.telegram', contact.telegram);
  assertUrl(errors, 'contact.whatsapp', contact.whatsapp);

  const cleanedLinks = socialLinks.map((item) => {
    const key = SOCIAL_KEYS.includes(item?.key) ? item.key : null;
    if (!key) {
      errors.push({ field: 'socialLinks', message: 'Unknown social link' });
      return null;
    }

    const url = String(item.url ?? '').trim();
    if (!isValidHttpUrl(url)) {
      errors.push({ field: `socialLinks.${key}`, message: `${key}: enter a full URL` });
    }

    return {
      key,
      label: String(item.label ?? '').trim() || key,
      url,
      enabled: item.enabled !== false,
      showOnSite: item.showOnSite !== false,
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : 0,
    };
  });

  if (errors.length > 0) throw ApiError.validation('Validation failed', errors);

  const settings = await ensureSettings();

  if (typeof payload.siteName === 'string' && payload.siteName.trim()) settings.siteName = payload.siteName.trim();
  if (typeof payload.tagline === 'string') settings.tagline = payload.tagline.trim();
  if (typeof payload.description === 'string') settings.description = payload.description.trim();

  settings.contact.email = String(contact.email ?? settings.contact.email ?? '').trim();
  settings.contact.phone = String(contact.phone ?? settings.contact.phone ?? '').trim();
  if (contact.telegram !== undefined) {
    settings.contact.telegram = normalizeTelegramContactUrl(contact.telegram);
  }
  if (contact.whatsapp !== undefined) settings.contact.whatsapp = String(contact.whatsapp).trim();

  // Merge over defaults so a missing key keeps its official value.
  settings.socialLinks = mergeSocialLinks(cleanedLinks.filter(Boolean));

  await settings.save();
  return getAdminSettings();
}
