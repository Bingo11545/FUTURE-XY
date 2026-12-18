/**
 * Digital Services live in the frontend on purpose: the section must render
 * instantly and keep working when the API is unreachable.
 *
 * This file is the single source of truth for service metadata. Long-form page
 * copy lives in `./serviceContent/` and is merged below, so `/services/<slug>`,
 * the sitemap and the Service/FAQPage structured data all read the same record.
 *
 * Adding a service: add the metadata here and the content entry in
 * `serviceContent/`. The sitemap and the prerender step pick it up on build.
 */
import { serviceContent } from './serviceContent/index.js';
import { giftServices } from './gifts.js';

const catalog = [
  {
    slug: 'website-development',
    title: 'Website Development',
    category: 'Development',
    icon: 'code',
    shortDescription:
      'Business websites, e-commerce stores and custom web applications built to last.',
    features: [
      'Business websites',
      'E-commerce websites',
      'Portfolio and personal websites',
      'Custom web applications',
      'Responsive web design',
    ],
    benefits: ['A site that matches the business', 'Pages the team can edit', 'Fast on mobile networks'],
    seoTitle: 'Website Development in Ethiopia',
    seoDescription:
      'FUTURE XY builds modern, responsive and professional websites for businesses, organizations and individuals in Ethiopia. Get a website designed for performance, usability and growth.',
    keywords: [
      'Website Development Ethiopia',
      'Web Development Company Ethiopia',
      'Professional Website Development',
      'Business Website Development',
    ],
    related: ['seo', 'progressive-web-apps', 'website-maintenance'],
  },
  {
    slug: 'website-maintenance',
    title: 'Website Maintenance',
    category: 'Support',
    icon: 'wrench',
    shortDescription:
      'Bug fixing, updates, performance work, security maintenance and technical support.',
    features: [
      'Bug fixing',
      'Website updates',
      'Security maintenance',
      'Performance optimization',
      'Technical support',
    ],
    benefits: ['Fewer surprises', 'One point of contact', 'Clear priorities each month'],
    seoTitle: 'Website Maintenance Services in Ethiopia',
    seoDescription:
      'Keep your website secure, updated and running smoothly with FUTURE XY website maintenance services. Get technical support, performance improvements and regular updates.',
    keywords: [
      'Website Maintenance Ethiopia',
      'Website Support Services',
      'Website Management',
      'Website Updates and Security',
    ],
    related: ['website-development', 'seo', 'progressive-web-apps'],
  },
  {
    slug: 'progressive-web-apps',
    aliases: ['pwa-development'],
    title: 'PWA Development',
    category: 'Development',
    icon: 'smartphone',
    shortDescription: 'Installable, mobile-friendly web applications with app-like behaviour.',
    features: [
      'Installable web applications',
      'Offline capabilities where supported',
      'Push notifications where supported',
      'App-like mobile experiences',
    ],
    benefits: ['No app store gatekeeping', 'Lower build and upkeep cost', 'Faster repeat visits'],
    seoTitle: 'Progressive Web App Development in Ethiopia',
    seoDescription:
      'Build fast, installable and responsive Progressive Web Apps with FUTURE XY. Deliver an app-like experience through the web with modern PWA technology.',
    keywords: [
      'PWA Development Ethiopia',
      'Progressive Web App Development',
      'Installable Web Applications',
      'PWA Developer',
    ],
    related: ['website-development', 'website-maintenance', 'react-mobile-app-development'],
  },
  {
    slug: 'seo',
    title: 'SEO (Search Engine Optimization)',
    category: 'Search',
    icon: 'search',
    shortDescription: 'Technical SEO, on-page work, site optimization, search visibility and local SEO.',
    features: [
      'Technical SEO',
      'Keyword research',
      'On-page SEO',
      'Metadata optimization',
      'Core Web Vitals',
    ],
    benefits: ['Compounding organic traffic', 'Clear reporting', 'Fixes that hold'],
    seoTitle: 'SEO Services in Ethiopia | Search Engine Optimization',
    seoDescription:
      "Improve your website's search visibility with FUTURE XY SEO services. Get technical SEO, keyword research, on-page optimization and content improvements.",
    keywords: [
      'SEO Services Ethiopia',
      'Search Engine Optimization Ethiopia',
      'Website SEO Optimization',
      'SEO Consultant Ethiopia',
    ],
    related: ['local-seo', 'generative-engine-optimization', 'google-business-profile-setup'],
  },
  {
    slug: 'generative-engine-optimization',
    title: 'GEO (Generative Engine Optimization)',
    category: 'Search',
    icon: 'sparkles',
    shortDescription:
      'Structure content so AI-powered search engines and generative platforms can find and understand it.',
    features: [
      'AI search visibility audit',
      'Content structure for answer engines',
      'Entity and brand consistency',
      'Structured data implementation',
    ],
    benefits: [
      'Content that is easier for AI systems to parse and quote',
      'Consistent facts about the business',
      'A measurable baseline instead of guesswork',
    ],
    seoTitle: 'Generative Engine Optimization (GEO) Services',
    seoDescription:
      'Improve your digital presence for AI-powered search and answer engines with FUTURE XY Generative Engine Optimization services.',
    keywords: [
      'Generative Engine Optimization',
      'GEO Services',
      'AI Search Optimization',
      'AI Search Visibility',
    ],
    related: ['seo', 'local-seo', 'website-development'],
  },
  {
    slug: 'local-seo',
    title: 'Local SEO',
    category: 'Search',
    icon: 'map-pin',
    shortDescription:
      'Improve local visibility on Google Search and Google Maps with local search work.',
    features: [
      'Local keyword research',
      'Location-based optimization',
      'Business information consistency',
      'Local landing pages',
      'Local structured data',
    ],
    benefits: [
      'Clearer presence for nearby searches',
      'Accurate business details everywhere',
      'A local plan measured against real queries',
    ],
    seoTitle: 'Local SEO Services in Ethiopia',
    seoDescription:
      'Help customers discover your business in local search results with FUTURE XY Local SEO services. Improve local visibility, business information and location-based search presence.',
    keywords: [
      'Local SEO Ethiopia',
      'Local Business SEO',
      'Local Search Optimization',
      'Local Google Search Visibility',
    ],
    related: ['google-business-profile-setup', 'seo', 'generative-engine-optimization'],
  },
  {
    slug: 'google-business-profile-setup',
    aliases: ['google-business-profile'],
    title: 'Google Business Profile Setup',
    category: 'Search',
    icon: 'map-pin',
    shortDescription: 'Profile setup, optimization, verification guidance and business information management.',
    features: [
      'Business profile setup',
      'Category and service selection',
      'Description optimization',
      'Business photos and branding',
      'Verification guidance',
    ],
    benefits: ['Visibility in local searches', 'Accurate business details', 'A profile customers can trust'],
    seoTitle: 'Google Business Profile Setup in Ethiopia',
    seoDescription:
      'Set up and optimize your Google Business Profile with FUTURE XY. Improve your business information, local presence and visibility on Google Search and Maps.',
    keywords: [
      'Google Business Profile Setup Ethiopia',
      'Google Business Profile Optimization',
      'Google Maps Business Listing',
      'Google Business Setup',
    ],
    related: ['local-seo', 'seo', 'digital-marketing'],
  },
  {
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    category: 'Advertising',
    icon: 'megaphone',
    shortDescription:
      'Marketing strategy, social media management, online advertising and business promotion.',
    features: [
      'Digital marketing strategy',
      'Social media marketing',
      'Online advertising',
      'Campaign planning',
      'Campaign performance analysis',
    ],
    benefits: ['One coherent plan', 'Less wasted spend', 'Measurable enquiries'],
    seoTitle: 'Digital Marketing Services in Ethiopia',
    seoDescription:
      'Grow your online presence with FUTURE XY digital marketing services, including online advertising, social media marketing, campaign management and digital strategy.',
    keywords: [
      'Digital Marketing Ethiopia',
      'Digital Marketing Services',
      'Online Marketing Services',
      'Business Digital Marketing',
    ],
    related: ['google-ads-management', 'facebook-ads', 'instagram-promotion', 'social-media-management'],
  },
  {
    slug: 'google-ads-management',
    title: 'Google Ads Management',
    category: 'Advertising',
    icon: 'target',
    shortDescription: 'Campaign setup, keyword research, ad optimization and performance monitoring.',
    features: [
      'Campaign setup',
      'Keyword research',
      'Ad copy development',
      'Conversion tracking',
      'Performance reporting',
    ],
    benefits: ['Budget spent on intent', 'Measurable enquiries', 'Transparent reporting'],
    seoTitle: 'Google Ads Management Services in Ethiopia',
    seoDescription:
      'Reach potential customers through Google advertising with FUTURE XY. Get campaign setup, keyword targeting, ad optimization and performance monitoring.',
    keywords: [
      'Google Ads Management Ethiopia',
      'Google Advertising Services',
      'Google PPC Management',
      'Google Ads Campaign Setup',
    ],
    related: ['digital-marketing', 'facebook-ads', 'seo'],
  },
  {
    slug: 'facebook-ads',
    aliases: ['facebook-ads-boost'],
    title: 'Facebook Ads & Boost',
    category: 'Social',
    icon: 'facebook',
    shortDescription: 'Facebook advertising campaigns, post promotion, audience targeting and management.',
    features: [
      'Facebook advertising campaigns',
      'Post promotion',
      'Audience targeting',
      'Campaign objectives',
      'Performance monitoring',
    ],
    benefits: ['Reach beyond search intent', 'Tested creative', 'Cost per result visibility'],
    seoTitle: 'Facebook Ads Management in Ethiopia',
    seoDescription:
      'Promote your business with Facebook advertising services from FUTURE XY. Get campaign setup, audience targeting, ad optimization and performance monitoring.',
    keywords: [
      'Facebook Ads Ethiopia',
      'Facebook Advertising Services',
      'Facebook Ads Management',
      'Facebook Page Promotion',
    ],
    related: ['digital-marketing', 'instagram-promotion', 'google-ads-management'],
  },
  {
    slug: 'instagram-promotion',
    aliases: ['instagram-boost'],
    title: 'Instagram Promotion',
    category: 'Social',
    icon: 'instagram',
    shortDescription: 'Instagram post promotion, business account promotion and reach campaigns.',
    features: [
      'Instagram advertising',
      'Post and content promotion',
      'Audience targeting',
      'Creative optimization',
      'Performance monitoring',
    ],
    benefits: ['More reach on existing content', 'Clear objectives', 'Simple reporting'],
    seoTitle: 'Instagram Promotion Services in Ethiopia',
    seoDescription:
      'Improve your Instagram business visibility with FUTURE XY Instagram promotion and advertising services. Reach relevant audiences and promote your brand.',
    keywords: [
      'Instagram Promotion Ethiopia',
      'Instagram Advertising Services',
      'Instagram Business Promotion',
      'Instagram Ads Management',
    ],
    related: ['facebook-ads', 'social-media-management', 'digital-marketing'],
  },
  {
    slug: 'tiktok-promotion',
    aliases: ['tiktok-boost'],
    title: 'TikTok Promotion',
    category: 'Social',
    icon: 'music',
    shortDescription: 'TikTok content promotion, advertising management and audience reach campaigns.',
    features: [
      'TikTok marketing strategy',
      'TikTok advertising campaigns',
      'Content promotion',
      'Audience targeting',
      'Campaign performance monitoring',
    ],
    benefits: ['Reach new audiences', 'Tested creative', 'Cost per result visibility'],
    seoTitle: 'TikTok Promotion Services in Ethiopia',
    seoDescription:
      'Promote your brand and content through TikTok marketing services from FUTURE XY. Explore campaign planning, advertising and audience targeting.',
    keywords: [
      'TikTok Promotion Ethiopia',
      'TikTok Marketing Services',
      'TikTok Advertising',
      'TikTok Business Promotion',
    ],
    related: ['social-media-management', 'instagram-promotion', 'digital-marketing'],
  },
  {
    slug: 'social-media-management',
    title: 'Social Media Management',
    category: 'Social',
    icon: 'share-2',
    shortDescription:
      'Content planning, publishing, account management and social media strategy for business accounts.',
    features: [
      'Account management',
      'Content planning',
      'Content publishing',
      'Social media calendar',
      'Performance reporting',
    ],
    benefits: ['A consistent publishing rhythm', 'One brand standard', 'Faster replies to customers'],
    seoTitle: 'Social Media Management Services in Ethiopia',
    seoDescription:
      'Manage and grow your business social media presence with FUTURE XY. Get content planning, publishing, account management and social media strategy.',
    keywords: [
      'Social Media Management Ethiopia',
      'Social Media Marketing Services',
      'Business Social Media Management',
      'Social Media Manager Ethiopia',
    ],
    related: ['digital-marketing', 'instagram-promotion', 'tiktok-promotion'],
  },
  {
    slug: 'telegram-bot-development',
    title: 'Telegram Bot Development',
    category: 'Automation',
    icon: 'bot',
    shortDescription: 'Custom bots for automation, customer support, notifications and order management.',
    features: [
      'Custom Telegram bots',
      'Customer support bots',
      'Order management bots',
      'Notification bots',
      'API and database integration',
    ],
    benefits: ['Less manual messaging', 'Instant alerts', 'Runs on existing infrastructure'],
    seoTitle: 'Telegram Bot Development Services in Ethiopia',
    seoDescription:
      'Automate workflows and improve Telegram interactions with custom Telegram bot development from FUTURE XY. Build bots for business, customer support and automation.',
    keywords: [
      'Telegram Bot Development Ethiopia',
      'Custom Telegram Bots',
      'Telegram Automation',
      'Telegram Business Bot',
    ],
    related: ['website-development', 'social-media-management', 'electron-desktop-app-development'],
  },
  {
    slug: 'react-mobile-app-development',
    aliases: ['mobile-app-development'],
    title: 'React Mobile App Development',
    category: 'Development',
    icon: 'app-window',
    shortDescription:
      'Android and iOS applications built with React Native from a shared, maintainable codebase.',
    features: [
      'Android application development',
      'iOS application development',
      'Cross-platform development with React Native',
      'API and backend integration',
      'Authentication and user management',
      'Testing and deployment',
    ],
    benefits: [
      'One React Native codebase for Android and iOS',
      'Release-ready builds and store submission support',
      'Architecture that supports future features',
    ],
    seoTitle: 'React Mobile App Development Services',
    seoDescription:
      'Build modern mobile applications with FUTURE XY React development services. Create responsive mobile experiences with maintainable application architecture.',
    keywords: [
      'React Mobile App Development',
      'React Native Development Ethiopia',
      'Mobile App Development Ethiopia',
      'Custom Mobile Applications',
    ],
    related: ['website-development', 'progressive-web-apps', 'electron-desktop-app-development'],
  },
  {
    slug: 'chrome-extension-development',
    title: 'Chrome Extension Development',
    category: 'Browser Development',
    icon: 'chrome',
    shortDescription:
      'Custom Chrome extensions that improve browser workflows, automate repetitive tasks and add useful browser functionality.',
    features: [
      'Custom Chrome extension development',
      'Manifest V3 implementation',
      'Popup and options interfaces',
      'Content scripts and service workers',
      'Chrome Web Store preparation',
    ],
    benefits: [
      'A focused tool instead of another browser tab',
      'Narrow permissions and documented data handling',
      'Works alongside the sites the team already uses',
    ],
    technology: ['JavaScript', 'HTML', 'CSS', 'Chrome Extensions API', 'Manifest V3'],
    seoTitle: 'Chrome Extension Development Services',
    seoDescription:
      'Develop custom Chrome extensions with FUTURE XY. Build browser tools, productivity extensions, workflow automation and custom browser experiences.',
    keywords: [
      'Chrome Extension Development',
      'Custom Chrome Extensions',
      'Browser Extension Development',
      'Chrome Extension Developer',
    ],
    related: ['website-development', 'electron-desktop-app-development', 'telegram-bot-development'],
  },
  {
    slug: 'electron-desktop-app-development',
    aliases: ['desktop-application-development'],
    title: 'Desktop Application Development',
    category: 'Desktop Software Development',
    icon: 'monitor',
    shortDescription:
      'Modern desktop applications built with Electron for Windows, macOS and Linux.',
    features: [
      'Custom Electron applications',
      'React-based desktop interfaces',
      'Local data storage',
      'Secure inter-process communication',
      'Windows, macOS and Linux packaging',
      'Application updates and maintenance',
    ],
    benefits: [
      'One desktop codebase for Windows, macOS and Linux where the tooling supports it',
      'Native file, notification and window capabilities',
      'Platform limits documented before the build starts',
    ],
    technology: ['Electron', 'JavaScript', 'React', 'Node.js', 'HTML', 'CSS'],
    seoTitle: 'Electron Desktop App Development Services',
    seoDescription:
      'Build cross-platform desktop applications with FUTURE XY Electron development services. Create modern desktop software for Windows, macOS and Linux.',
    keywords: [
      'Electron App Development',
      'Electron Desktop Application Development',
      'Cross-Platform Desktop Apps',
      'Desktop Software Development',
    ],
    related: ['react-mobile-app-development', 'chrome-extension-development', 'website-development'],
  },
  // Personalized Digital Gifts: full records (content and packages included)
  // live in `./gifts.js` and share one category.
  ...giftServices,
];

export const services = catalog.map((item) => {
  const content = serviceContent[item.slug] ?? {};
  return {
    id: item.slug,
    ...item,
    ...content,
    aliases: item.aliases ?? [],
    available: true,
  };
});

export const serviceCategories = ['All', ...new Set(services.map((service) => service.category))];

export const getServiceBySlug = (slug) =>
  services.find((service) => service.slug === slug) ?? null;

/** Old catalog slugs that must forward to the current canonical URL. */
export const getServiceByAlias = (slug) =>
  services.find((service) => service.aliases?.includes(slug)) ?? null;

/** Related services: the curated list first, then the rest of the catalog. */
export const getRelatedServices = (slug, limit = 4) => {
  const current = getServiceBySlug(slug);
  if (!current) return services.slice(0, limit);

  const curated = (current.related ?? [])
    .map((relatedSlug) => getServiceBySlug(relatedSlug))
    .filter((service) => service && service.slug !== slug);

  const rest = services.filter(
    (service) => service.slug !== slug && !curated.some((item) => item.slug === service.slug),
  );

  return [...curated, ...rest].slice(0, limit);
};
