import { TELEGRAM_URL } from '@futurexy/shared/server';

/** Content created on first boot. Editable afterwards from the dashboard. */

export const servicesSeed = [
  {
    title: 'Website Development',
    slug: 'website-development',
    summary: 'Business websites, e-commerce stores and custom web applications built to last.',
    content:
      'We design and build marketing sites, online stores and internal tools on a modern React stack. Every build ships responsive, accessible and with a content structure the team can maintain without a developer.',
    icon: 'code',
    category: 'Development',
    order: 1,
    features: [
      'Business websites',
      'E-commerce websites',
      'Custom websites',
      'Responsive web design',
      'Web application development',
    ],
    benefits: ['A site that matches the business', 'Pages the team can edit', 'Fast on mobile networks'],
    seoTitle: 'Website Development Services',
    seoDescription: 'Business, e-commerce and custom websites built with React, with a maintainable content structure.',
  },
  {
    title: 'Website Maintenance',
    slug: 'website-maintenance',
    summary: 'Bug fixing, updates, performance work, security maintenance and technical support.',
    content:
      'Existing sites slow down and break without attention. We handle updates, dependency and security patches, content fixes, speed work and small feature requests on a predictable monthly arrangement.',
    icon: 'wrench',
    category: 'Support',
    order: 2,
    features: ['Bug fixing', 'Website updates', 'Performance optimization', 'Security maintenance', 'Technical support'],
    benefits: ['Fewer surprises', 'One point of contact', 'Clear priorities each month'],
    seoTitle: 'Website Maintenance & Support',
    seoDescription: 'Ongoing bug fixing, updates, performance and security work for existing websites.',
  },
  {
    title: 'Progressive Web App (PWA)',
    slug: 'pwa-development',
    summary: 'Installable, mobile-friendly web applications with app-like behaviour.',
    content:
      'A progressive web app installs from the browser, keeps working through weak connections and uses one codebase across desktop and mobile.',
    icon: 'smartphone',
    category: 'Development',
    order: 3,
    features: ['Installable web applications', 'Mobile-friendly experiences', 'Offline capabilities where appropriate', 'App-like functionality'],
    benefits: ['No app store gatekeeping', 'Lower build and upkeep cost', 'Faster repeat visits'],
    seoTitle: 'PWA Development',
    seoDescription: 'Installable, offline-tolerant progressive web apps for mobile and desktop.',
  },
  {
    title: 'SEO (Search Engine Optimization)',
    slug: 'seo',
    summary: 'Technical SEO, on-page work, site optimization, search visibility and local SEO.',
    content:
      'Search work starts with what blocks visibility: crawlability, structure, metadata, internal links and load speed. We fix the foundations, then build a content plan around terms the business can win.',
    icon: 'search',
    category: 'Search',
    order: 4,
    features: ['Technical SEO', 'On-page SEO', 'Website optimization', 'Search visibility', 'Local SEO'],
    benefits: ['Compounding organic traffic', 'Clear reporting', 'Fixes that hold'],
    seoTitle: 'SEO Services',
    seoDescription: 'Technical and on-page SEO, site speed and local search visibility work.',
  },
  {
    title: 'Digital Marketing',
    slug: 'digital-marketing',
    summary: 'Marketing strategy, social media management, online advertising and business promotion.',
    content:
      'One plan across the channels that matter: what to publish, where to advertise and how enquiries are measured. Reporting is tied to business outcomes rather than impressions.',
    icon: 'megaphone',
    category: 'Advertising',
    order: 5,
    features: ['Digital marketing strategy', 'Social media management', 'Online advertising', 'Business promotion'],
    benefits: ['One coherent plan', 'Less wasted spend', 'Measurable enquiries'],
    seoTitle: 'Digital Marketing Services',
    seoDescription: 'Marketing strategy, social media management and online advertising for growing businesses.',
  },
  {
    title: 'Google Business Profile',
    slug: 'google-business-profile',
    summary: 'Profile setup, optimization, local visibility and business information management.',
    content:
      'For local businesses the profile is often the first impression. We set up or repair the listing, structure categories and services, add photography and keep reviews and posts current.',
    icon: 'map-pin',
    category: 'Search',
    order: 6,
    features: ['Business profile setup', 'Profile optimization', 'Local business visibility', 'Business information management'],
    benefits: ['Visibility in local searches', 'More calls and direction requests', 'Accurate business details'],
    seoTitle: 'Google Business Profile Setup',
    seoDescription: 'Local listing setup, optimization and ongoing business information management.',
  },
  {
    title: 'Google Ads Management',
    slug: 'google-ads-management',
    summary: 'Campaign setup, keyword research, ad optimization and performance monitoring.',
    content:
      'Accounts are built around conversion tracking first, then structure, keywords and creative. Search terms are reviewed weekly and reporting focuses on cost per qualified enquiry.',
    icon: 'target',
    category: 'Advertising',
    order: 7,
    features: ['Campaign setup', 'Keyword research', 'Ad optimization', 'Campaign performance monitoring'],
    benefits: ['Budget spent on intent', 'Measurable enquiries', 'Transparent reporting'],
    seoTitle: 'Google Ads Management',
    seoDescription: 'Search campaign setup, keyword research and conversion tracking for measurable enquiries.',
  },
  {
    title: 'Telegram Bot Development',
    slug: 'telegram-bot-development',
    summary: 'Custom bots for automation, customer support, notifications and order management.',
    content:
      'Bots handle order notifications, support triage, internal alerts and small workflows without a new app. Built against the Bot API with clear commands and safe access rules.',
    icon: 'bot',
    category: 'Automation',
    order: 8,
    features: ['Custom Telegram bots', 'Business automation', 'Customer support bots', 'Notifications', 'Order management bots'],
    benefits: ['Less manual messaging', 'Instant alerts', 'Runs on existing infrastructure'],
    seoTitle: 'Telegram Bot Development',
    seoDescription: 'Custom Telegram bots for automation, support and order notifications.',
  },
  {
    title: 'Facebook Ads & Boost',
    slug: 'facebook-ads-boost',
    summary: 'Facebook advertising campaigns, post promotion, audience targeting and management.',
    content:
      'Paid Facebook campaigns from creative direction and audience testing to pixel setup and reporting. Small tests first, scale only where the numbers justify it.',
    icon: 'facebook',
    category: 'Social',
    order: 9,
    features: ['Facebook advertising campaigns', 'Post promotion', 'Audience targeting', 'Campaign management'],
    benefits: ['Reach beyond search intent', 'Tested creative', 'Cost per result visibility'],
    seoTitle: 'Facebook Ads & Boost',
    seoDescription: 'Facebook advertising campaigns, post boosts and audience targeting management.',
  },
  {
    title: 'Instagram Boost',
    slug: 'instagram-boost',
    summary: 'Instagram post promotion, business account promotion and reach campaigns.',
    content:
      'Boosting works when the creative and the audience are right. We build the promotion around a clear objective, then track what each campaign actually returns.',
    icon: 'instagram',
    category: 'Social',
    order: 10,
    features: ['Instagram post promotion', 'Business account promotion', 'Advertising campaigns', 'Audience reach campaigns'],
    benefits: ['More reach on existing content', 'Clear objectives', 'Simple reporting'],
    seoTitle: 'Instagram Boost',
    seoDescription: 'Instagram post and business account promotion with audience reach campaigns.',
  },
  {
    title: 'TikTok Boost',
    slug: 'tiktok-boost',
    summary: 'TikTok content promotion, advertising management and audience reach campaigns.',
    content:
      'TikTok promotion for content that already performs. Campaigns are set up with clear objectives, tested audiences and reporting that shows cost per result.',
    icon: 'music',
    category: 'Social',
    order: 11,
    features: ['TikTok content promotion', 'Advertising campaign management', 'Audience reach campaigns'],
    benefits: ['Reach new audiences', 'Tested creative', 'Cost per result visibility'],
    seoTitle: 'TikTok Boost',
    seoDescription: 'TikTok content promotion and advertising campaign management.',
  },
];

/** Slugs from the earlier catalog that are replaced by the list above. */
export const deprecatedServiceSlugs = ['social-media-management', 'social-media-advertising'];

const assistanceTerms =
  'FUTURE XY provides an independent purchasing-assistance service. We are not affiliated with, endorsed by, or an official partner of the product provider. Availability, eligibility, pricing and activation windows are confirmed in writing on Telegram before payment. Never share account passwords or card details with anyone.';

export const productsSeed = [
  {
    name: 'Telegram Premium',
    slug: 'telegram-premium',
    category: 'Telegram',
    icon: 'send',
    featured: true,
    order: 1,
    availability: 'on-request',
    priceFrom: null,
    shortDescription:
      'Purchasing assistance for Telegram Premium when you do not have an eligible international card.',
    description:
      'Get help purchasing Telegram Premium through FUTURE XY. Tell us the duration you want on Telegram and we confirm availability, the final price and the delivery steps before anything is paid.',
    features: [
      'Telegram Premium subscription',
      'Purchasing assistance',
      'Clear subscription duration',
      'Clear pricing',
      'Order support through Telegram',
    ],
    benefits: ['No international card needed', 'Handled over Telegram', 'Duration and price confirmed first'],
    packages: [
      { label: '3 months', duration: '3 months', price: null, isDefault: true },
      { label: '12 months', duration: '12 months', price: null },
    ],
    deliveryInfo:
      'Send your order request on Telegram. We confirm availability and price, then activate the subscription after payment is arranged. Activation timing depends on the provider.',
    terms: assistanceTerms,
    seoTitle: 'Telegram Premium Purchasing Assistance',
    seoDescription:
      'Get help purchasing Telegram Premium without an international card. Order assistance through FUTURE XY on Telegram.',
  },
  {
    name: 'Telegram Stars',
    slug: 'telegram-stars',
    category: 'Telegram',
    icon: 'star',
    featured: true,
    order: 2,
    availability: 'on-request',
    priceFrom: null,
    shortDescription:
      'Buy Telegram Stars through FUTURE XY without making an international card payment yourself.',
    description:
      'Get Telegram Stars through FUTURE XY. Choose a package, send the request on Telegram, and we confirm the current price and delivery before you pay.',
    features: ['Available Stars packages', 'Package pricing', 'Order assistance', 'Delivery information', 'Customer support'],
    benefits: ['No international card needed', 'Package sizes confirmed first', 'Support on Telegram'],
    packages: [
      { label: '50 Stars', price: null, isDefault: true },
      { label: '100 Stars', price: null },
      { label: '500 Stars', price: null },
      { label: '1,000 Stars', price: null },
    ],
    deliveryInfo:
      'Stars are delivered to your Telegram account after the order is confirmed and paid. We confirm the delivery method on Telegram first.',
    terms: assistanceTerms,
    seoTitle: 'Telegram Stars',
    seoDescription: 'Purchase Telegram Stars through FUTURE XY with package pricing and Telegram order support.',
  },
  {
    name: 'TikTok Coins',
    slug: 'tiktok-coins',
    category: 'TikTok',
    icon: 'music',
    featured: true,
    order: 3,
    availability: 'on-request',
    priceFrom: null,
    highlight: 'TikTok ላይ ተመልካች ሳይሆን Gifter ይሁኑ!',
    shortDescription:
      'Purchase TikTok Coins through FUTURE XY and enjoy supporting your favorite creators.',
    description:
      'TikTok Coins purchased for you, without an international card. Choose a coin package, send the request on Telegram, and we confirm the price and delivery steps before payment. TikTok ላይ ተመልካች ሳይሆን Gifter ይሁኑ!',
    features: [
      'TikTok Video Boost',
      'Live ላይ Gift ለመስጠት',
      'Available coin packages',
      'Simple ordering',
      'Telegram customer support',
    ],
    benefits: ['Support creators directly', 'No international card needed', 'Package confirmed before payment'],
    packages: [
      { label: '100 Coins', price: null, isDefault: true },
      { label: '500 Coins', price: null },
      { label: '1,000 Coins', price: null },
      { label: '5,000 Coins', price: null },
    ],
    deliveryInfo:
      'Coins are delivered to the TikTok account you provide after the order is confirmed and paid. We confirm the exact process on Telegram first.',
    terms: assistanceTerms,
    seoTitle: 'TikTok Coins',
    seoDescription:
      'Buy TikTok Coins through FUTURE XY with coin packages, clear pricing and Telegram support. TikTok ላይ ተመልካች ሳይሆን Gifter ይሁኑ!',
  },
  {
    name: 'Unlimited Internet + 585 Birr Airtime',
    slug: 'unlimited-internet-airtime',
    category: 'Internet & Airtime',
    icon: 'globe',
    featured: true,
    order: 4,
    availability: 'on-request',
    priceFrom: null,
    shortDescription: 'Unlimited internet + 585 birr airtime, purchased for you by FUTURE XY.',
    description:
      'Unlimited internet plus 585 birr airtime. FUTURE XY purchases the offer for you through its available international payment method where the provider permits it. Price, provider, eligibility and activation details are confirmed before payment.',
    features: [
      'Unlimited internet + 585 birr airtime',
      'Purchasing assistance',
      'Price confirmed before payment',
      'Terms confirmed before payment',
    ],
    benefits: ['Single monthly bundle', 'Purchased for you', 'Conditions confirmed in writing'],
    packages: [
      { label: 'Monthly plan', price: null, duration: '1 month', isDefault: true },
    ],
    deliveryInfo:
      'We confirm the current provider offer, eligibility and activation time on Telegram before you pay. Activation is performed by the provider, not by FUTURE XY.',
    terms:
      'Offer details — provider, eligibility, fair-use policy, device restrictions, coverage limitations and activation conditions — must be verified before publishing or ordering. Nothing here guarantees availability, speed or instant activation. FUTURE XY is an independent purchasing-assistance service and is not the network operator.',
    seoTitle: 'Unlimited Internet and Airtime Offer',
    seoDescription:
      'Unlimited internet plus 585 birr airtime, 1,700 ETB per month, purchased for you by FUTURE XY subject to provider terms.',
  },
];

export const offersSeed = [
  {
    title: 'Unlimited Internet + 585 Birr Airtime',
    subtitle: 'Monthly bundle purchased for you',
    description:
      'Unlimited internet plus 585 birr airtime. FUTURE XY arranges the purchase through its international payment method where the provider allows it.',
    badge: 'Bundle',
    price: null,
    currency: 'ETB',
    period: 'month',
    points: [
      'Unlimited internet',
      '585 birr airtime',
      'Price confirmed before payment',
      'Provider terms confirmed before payment',
    ],
    ctaLabel: 'Order via Telegram',
    featured: true,
    isActive: true,
    order: 1,
  },
];

export const settingsSeed = {
  key: 'site',
  siteName: 'FUTURE XY',
  tagline: 'Building Digital Experiences for the Future.',
  description:
    'FUTURE XY helps businesses grow through modern websites, digital marketing, smart automation, and scalable technology solutions.',
  contact: { email: '', telegram: TELEGRAM_URL, whatsapp: 'https://wa.me/251935224855' },
  social: { telegram: TELEGRAM_URL },
  seo: {
    titleTemplate: '%s | FUTURE XY',
    description:
      'Websites, SEO, advertising, automation and supported digital subscriptions — digital services and digital products from FUTURE XY.',
  },
};
