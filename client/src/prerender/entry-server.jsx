/**
 * Build-time renderer for service pages.
 *
 * The site is a client-rendered React app. Search crawlers that do not run
 * JavaScript would otherwise see an empty document, so `scripts/prerender.mjs`
 * renders each service page to HTML and writes it to
 * `dist/services/<slug>/index.html` with the correct head tags.
 *
 * The browser still boots the full app on load; this file only adds the static
 * first paint and the metadata crawlers read.
 */
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { APP_NAME } from '@futurexy/shared';
import { ServiceDetailsPage } from '../pages/ServiceDetailsPage.jsx';
import { getServiceBySlug, services } from '../data/services.js';
import { buildPageGraph, faqPageNode, serviceNode } from '../seo/structuredData.js';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function servicePageSlugs() {
  return services.filter((service) => service?.slug && service.available !== false).map((service) => service.slug);
}

function renderHead({ title, description, keywords, canonicalUrl, image, graph }) {
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    keywords ? `<meta name="keywords" content="${escapeHtml(keywords)}" />` : '',
    '<meta name="robots" content="index, follow" />',
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(APP_NAME)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    `<script type="application/ld+json" data-fxy-seo="true">${JSON.stringify(graph).replace(
      /</g,
      '\\u003c',
    )}</script>`,
  ].filter(Boolean);

  return tags.join('\n    ');
}

export function renderServicePage(slug, origin) {
  const service = getServiceBySlug(slug);
  if (!service) throw new Error(`[prerender] Unknown service slug "${slug}"`);

  const canonicalUrl = `${origin}/services/${service.slug}`;
  const title = `${service.seoTitle} | ${APP_NAME}`;

  const html = renderToString(
    <MemoryRouter initialEntries={[`/services/${service.slug}`]}>
      <Routes>
        <Route path="/services/:slug" element={<ServiceDetailsPage />} />
      </Routes>
    </MemoryRouter>,
  );

  const graph = buildPageGraph({
    origin,
    canonicalUrl,
    title,
    description: service.seoDescription,
    pageType: 'WebPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: service.title, path: `/services/${service.slug}` },
    ],
    extraNodes: [serviceNode(origin, service, canonicalUrl), faqPageNode(canonicalUrl, service.faqs)],
  });

  return {
    html,
    head: renderHead({
      title,
      description: service.seoDescription,
      keywords: service.keywords,
      canonicalUrl,
      // Use the service image when it has one (digital gifts), otherwise the logo.
      image: service.image ? `${origin}${service.image}` : `${origin}/logo.png`,
      graph,
    }),
  };
}
