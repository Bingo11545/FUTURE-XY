import { useEffect } from 'react';
import { APP_NAME } from '@futurexy/shared';
import { clientEnv } from '../config/env.js';
import { buildPageGraph } from '../seo/structuredData.js';

function resolveCanonicalOrigin() {
  const configured = clientEnv.siteUrl;
  if (!configured) return '';
  try {
    const url = new URL(configured);
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      url.protocol = 'https:';
    }
    return url.origin;
  } catch {
    return '';
  }
}

function buildCanonicalUrl(canonicalPath) {
  const origin = resolveCanonicalOrigin();
  const rawPath = canonicalPath ?? window.location.pathname ?? '/';
  const collapsed = `/${String(rawPath).replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
  const normalized = collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
  return origin ? `${origin}${normalized}` : normalized;
}

function resolveAbsoluteImage(origin, image) {
  const candidate = String(image ?? '').trim();
  if (!candidate) return origin ? `${origin}/logo.png` : '/logo.png';
  if (/^https?:\/\//i.test(candidate)) return candidate;
  const cleanPath = `/${candidate.replace(/^\/+/, '')}`;
  return origin ? `${origin}${cleanPath}` : cleanPath;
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

function setStructuredData(payload) {
  const existing = document.head.querySelector('script[data-fxy-seo="true"]');
  if (!payload) {
    existing?.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.setAttribute('type', 'application/ld+json');
  script.setAttribute('data-fxy-seo', 'true');
  script.textContent = JSON.stringify(payload);
  if (!existing) document.head.appendChild(script);
}

export function usePageMeta({
  title,
  description,
  keywords,
  noindex = false,
  canonicalPath,
  image,
  ogType = 'website',
  pageType = 'WebPage',
  breadcrumbs,
  structuredData,
} = {}) {
  const keywordsText = Array.isArray(keywords) ? keywords.join(', ') : keywords;
  const breadcrumbsKey = JSON.stringify(breadcrumbs ?? null);
  const structuredKey = JSON.stringify(structuredData ?? null);

  useEffect(() => {
    const fullTitle = title ? `${title} | ${APP_NAME}` : `${APP_NAME} — Digital Experiences for the Future`;
    document.title = fullTitle;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywordsText);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    const origin = resolveCanonicalOrigin();
    const canonicalUrl = buildCanonicalUrl(canonicalPath);
    const ogImage = resolveAbsoluteImage(origin, image);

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

    setMeta('property', 'og:site_name', APP_NAME);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:url', noindex ? '' : canonicalUrl);
    setMeta('property', 'og:image', ogImage);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', ogImage);

    if (noindex || !origin) {
      setStructuredData(null);
    } else {
      const extraNodes = Array.isArray(structuredData)
        ? structuredData
        : structuredData
          ? [structuredData]
          : [];
      setStructuredData(
        buildPageGraph({
          origin,
          canonicalUrl,
          title: fullTitle,
          description: description ?? '',
          pageType,
          breadcrumbs,
          extraNodes,
        }),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- serialized keys cover nested arrays/objects
  }, [title, description, keywordsText, noindex, canonicalPath, image, ogType, pageType, breadcrumbsKey, structuredKey]);
}
