export const APP_NAME = 'FUTURE XY';
export const APP_TAGLINE = 'Building Digital Experiences for the Future.';
export const APP_DESCRIPTION =
  'FUTURE XY helps businesses grow through modern websites, digital marketing, smart automation, and scalable technology solutions.';

export const API_PREFIX = '/api/v1';
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;

export const BUDGET_RANGES = [
  { value: 'under-1k', label: 'Under $1,000' },
  { value: '1k-3k', label: '$1,000 – $3,000' },
  { value: '3k-6k', label: '$3,000 – $6,000' },
  { value: '6k-12k', label: '$6,000 – $12,000' },
  { value: '12k-plus', label: '$12,000+' },
  { value: 'not-sure', label: 'Not sure yet' },
];

export const TIMELINES = [
  { value: 'asap', label: 'As soon as possible' },
  { value: '2-4-weeks', label: 'In 2–4 weeks' },
  { value: '1-2-months', label: 'In 1–2 months' },
  { value: 'flexible', label: 'Flexible' },
];

export const PROCESS_STEPS = [
  { step: '01', title: 'Discover', description: 'Services, customers and the questions they arrive with.' },
  { step: '02', title: 'Plan', description: 'Page structure, scope and a written technical approach.' },
  { step: '03', title: 'Design', description: 'Layout and interface reviewed before development starts.' },
  { step: '04', title: 'Develop', description: 'Built in reviewable stages with a staging link.' },
  { step: '05', title: 'Launch', description: 'Redirects, analytics, sitemap and a clean handover.' },
  { step: '06', title: 'Maintain', description: 'Updates, monitoring and improvements after launch.' },
];

/** Only routes that exist are listed, so no navigation link is ever dead. */
export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services', menu: 'services' },
  { label: 'Projects', to: '/projects' },
  { label: 'Digital Products', to: '/products', menu: 'products' },
  { label: 'Contact', to: '/contact' },
];

export const DIVISIONS = [
  {
    key: 'services',
    eyebrow: 'Division A',
    title: 'Digital Services',
    description: 'Build your business with modern technology and digital solutions.',
    to: '/services',
    cta: 'Explore services',
  },
  {
    key: 'products',
    eyebrow: 'Division B',
    title: 'Digital Products',
    description:
      'Access supported digital subscriptions, coins, and purchasing assistance through FUTURE XY.',
    to: '/products',
    cta: 'Browse products',
  },
];
