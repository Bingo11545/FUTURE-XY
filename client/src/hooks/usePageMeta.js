import { useEffect } from 'react';
import { APP_NAME } from '@futurexy/shared';

const DEFAULT_SITE_ORIGIN = 'https://futurexy.com.et';

function resolveCanonicalOrigin() {
  const configured = (import.meta.env.VITE_SITE_URL ?? '').trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
        url.protocol = 'https:';
        return url.origin;
      }
    } catch {
      /* ignore invalid VITE_SITE_URL */
    }
  }
  return DEFAULT_SITE_ORIGIN;
}

function buildCanonicalUrl(canonicalPath) {
  const origin = resolveCanonicalOrigin();
  const rawPath = canonicalPath ?? window.location.pathname ?? '/';
  const collapsed = `/${String(rawPath).replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
  const normalized = collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
  return `${origin}${normalized}`;
}

function setMeta(attribute, key, content) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function usePageMeta({ title, description, keywords, noindex = false, canonicalPath } = {}) {
  const keywordsText = Array.isArray(keywords) ? keywords.join(', ') : keywords;

  useEffect(() => {
    const fullTitle = title ? `${title} | ${APP_NAME}` : `${APP_NAME} — Digital Experiences for the Future`;
    document.title = fullTitle;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywordsText);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    const canonicalUrl = buildCanonicalUrl(canonicalPath);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (noindex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', canonicalUrl);
    }

    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', noindex ? '' : canonicalUrl);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
  }, [title, description, keywordsText, noindex, canonicalPath]);
}
