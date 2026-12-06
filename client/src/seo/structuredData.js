import { APP_DESCRIPTION, APP_NAME, socialLinks } from '@futurexy/shared/server';

const SAME_AS_PROFILES = [
  socialLinks.telegramChannel,
  socialLinks.telegramGroup,
  socialLinks.tiktok,
  socialLinks.x,
  socialLinks.facebook,
  socialLinks.linkedin,
].filter(Boolean);

export function organizationNode(origin) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: APP_NAME,
    url: origin,
    logo: `${origin}/logo.png`,
    description: APP_DESCRIPTION,
    sameAs: SAME_AS_PROFILES,
  };
}

export function webSiteNode(origin) {
  return {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: APP_NAME,
    url: origin,
    publisher: { '@id': `${origin}/#organization` },
  };
}

export function breadcrumbNode(origin, items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.path ? `${origin}${item.path === '/' ? '/' : item.path}` : undefined,
    })),
  };
}

export function serviceNode(origin, service, url) {
  if (!service) return null;
  return {
    '@type': 'Service',
    name: service.title,
    description: service.fullDescription || service.seoDescription || service.shortDescription,
    serviceType: service.category,
    url,
    provider: { '@id': `${origin}/#organization` },
    ...(Array.isArray(service.features) && service.features.length
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: service.title,
            itemListElement: service.features.map((feature) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: feature },
            })),
          },
        }
      : {}),
  };
}

export function productNode(origin, product, url) {
  if (!product) return null;

  const activePrices = (product.packages ?? [])
    .filter((pkg) => pkg?.isActive !== false && typeof pkg?.price === 'number' && pkg.price >= 0)
    .map((pkg) => pkg.price);

  if (activePrices.length === 0 && typeof product.priceFrom === 'number' && product.priceFrom >= 0) {
    activePrices.push(product.priceFrom);
  }

  let offers;
  if (activePrices.length === 1) {
    offers = {
      '@type': 'Offer',
      price: activePrices[0],
      priceCurrency: product.currency || 'ETB',
      url,
      availability:
        product.availability === 'unavailable'
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
    };
  } else if (activePrices.length > 1) {
    offers = {
      '@type': 'AggregateOffer',
      lowPrice: Math.min(...activePrices),
      highPrice: Math.max(...activePrices),
      offerCount: activePrices.length,
      priceCurrency: product.currency || 'ETB',
      url,
    };
  }

  return {
    '@type': 'Product',
    name: product.name,
    description: product.seoDescription || product.shortDescription || product.description,
    category: product.category,
    url,
    image: product.image ? (product.image.startsWith('http') ? product.image : `${origin}${product.image}`) : `${origin}/logo.png`,
    brand: { '@type': 'Brand', name: APP_NAME },
    ...(offers ? { offers } : {}),
  };
}

export function projectNode(origin, project, url) {
  if (!project) return null;
  return {
    '@type': 'CreativeWork',
    name: project.name,
    description: project.summary || project.shortDescription,
    genre: project.category,
    url,
    creator: { '@id': `${origin}/#organization` },
  };
}

export function buildPageGraph({
  origin,
  canonicalUrl,
  title,
  description,
  pageType = 'WebPage',
  breadcrumbs,
  extraNodes = [],
}) {
  const graph = [
    organizationNode(origin),
    webSiteNode(origin),
    {
      '@type': pageType,
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      isPartOf: { '@id': `${origin}/#website` },
      about: { '@id': `${origin}/#organization` },
    },
  ];

  const crumb = breadcrumbNode(origin, breadcrumbs);
  if (crumb) graph.push(crumb);

  for (const node of extraNodes) {
    if (node) graph.push(node);
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
