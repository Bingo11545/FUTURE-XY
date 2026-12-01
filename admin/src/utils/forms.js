/** Textarea <-> array helpers so list fields stay simple in the editors. */
export const toLines = (value) =>
  String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export const fromLines = (items) => (Array.isArray(items) ? items.join('\n') : '');

export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

/** Packages are edited as rows; empty rows are dropped before saving. */
export const emptyPackage = () => ({
  label: '',
  price: '',
  duration: '',
  description: '',
  isDefault: false,
  isActive: true,
});

export const emptyService = () => ({
  title: '',
  slug: '',
  summary: '',
  content: '',
  icon: 'code',
  category: 'Development',
  features: '',
  benefits: '',
  startingPrice: '',
  seoTitle: '',
  seoDescription: '',
  status: 'draft',
  order: 0,
});

export const emptyProduct = () => ({
  name: '',
  slug: '',
  category: 'Telegram',
  icon: 'send',
  shortDescription: '',
  description: '',
  highlight: '',
  image: '',
  features: '',
  benefits: '',
  priceFrom: '',
  availability: 'on-request',
  deliveryInfo: '',
  terms: '',
  packages: [emptyPackage()],
  featured: false,
  status: 'draft',
  order: 0,
  seoTitle: '',
  seoDescription: '',
});

export const emptyOffer = () => ({
  title: '',
  subtitle: '',
  description: '',
  badge: '',
  price: '',
  period: '',
  points: '',
  ctaLabel: 'Order via Telegram',
  startsAt: '',
  expiresAt: '',
  featured: false,
  isActive: true,
  order: 0,
});
