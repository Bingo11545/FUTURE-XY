/**
 * Digital Services live in the frontend on purpose: the section must render
 * instantly and keep working when the API is unreachable.
 *
 * This file is the single source of truth for service content. Product data,
 * orders, contacts and authentication still come from the API.
 */
export const services = [
  {
    id: 'website-development',
    slug: 'website-development',
    title: 'Website Development',
    shortDescription: 'Business websites, e-commerce stores and custom web applications built to last.',
    fullDescription:
      'We design and build marketing sites, online stores and internal tools on a modern React stack. Every build ships responsive, accessible and with a content structure the team can maintain without a developer.',
    features: [
      'Business websites',
      'E-commerce websites',
      'Custom websites',
      'Responsive web design',
      'Web application development',
    ],
    benefits: ['A site that matches the business', 'Pages the team can edit', 'Fast on mobile networks'],
    icon: 'code',
    category: 'Development',
    available: true,
    seoTitle: 'Website Development Services',
    seoDescription:
      'Business, e-commerce and custom websites built with React, with a maintainable content structure.',
  },
  {
    id: 'website-maintenance',
    slug: 'website-maintenance',
    title: 'Website Maintenance',
    shortDescription: 'Bug fixing, updates, performance work, security maintenance and technical support.',
    fullDescription:
      'Existing sites slow down and break without attention. We handle updates, dependency and security patches, content fixes, speed work and small feature requests on a predictable monthly arrangement.',
    features: [
      'Bug fixing',
      'Website updates',
      'Performance optimization',
      'Security maintenance',
      'Technical support',
    ],
    benefits: ['Fewer surprises', 'One point of contact', 'Clear priorities each month'],
    icon: 'wrench',
    category: 'Support',
    available: true,
    seoTitle: 'Website Maintenance & Support',
    seoDescription: 'Ongoing bug fixing, updates, performance and security work for existing websites.',
  },
  {
    id: 'pwa-development',
    slug: 'pwa-development',
    title: 'PWA Development',
    shortDescription: 'Installable, mobile-friendly web applications with app-like behaviour.',
    fullDescription:
      'A progressive web app installs from the browser, keeps working through weak connections and uses one codebase across desktop and mobile. We build offline-tolerant flows and installable interfaces where they genuinely help.',
    features: [
      'Installable web applications',
      'Mobile-friendly experiences',
      'Offline capabilities where appropriate',
      'App-like functionality',
    ],
    benefits: ['No app store gatekeeping', 'Lower build and upkeep cost', 'Faster repeat visits'],
    icon: 'smartphone',
    category: 'Development',
    available: true,
    seoTitle: 'PWA Development',
    seoDescription: 'Installable, offline-tolerant progressive web apps for mobile and desktop.',
  },
  {
    id: 'seo',
    slug: 'seo',
    title: 'SEO (Search Engine Optimization)',
    shortDescription: 'Technical SEO, on-page work, site optimization, search visibility and local SEO.',
    fullDescription:
      'Search work starts with what blocks visibility: crawlability, structure, metadata, internal links and load speed. We fix the foundations, then build a content plan around the terms the business can realistically win.',
    features: [
      'Technical SEO',
      'On-page SEO',
      'Website optimization',
      'Search visibility',
      'Local SEO',
    ],
    benefits: ['Compounding organic traffic', 'Clear reporting', 'Fixes that hold'],
    icon: 'search',
    category: 'Search',
    available: true,
    seoTitle: 'SEO Services',
    seoDescription: 'Technical and on-page SEO, site speed and local search visibility work.',
  },
  {
    id: 'mobile-app-development',
    slug: 'mobile-app-development',
    title: 'Mobile App Development',
    shortDescription:
      'Android and iOS applications built with React Native from a shared, maintainable codebase.',
    fullDescription:
      'We build modern, responsive and user-friendly mobile applications with React Native, so one codebase can serve Android and iOS audiences. Screens, navigation, authentication, APIs and notifications are developed with the same care as the web projects we ship. Shared code does not mean identical behaviour everywhere: platform-specific details such as permissions, store review rules and device capabilities are still handled per platform.',
    features: [
      'Android application development',
      'iOS application development',
      'Cross-platform mobile app development with React Native',
      'Custom UI/UX design',
      'API and backend integration',
      'Authentication and user management',
      'Database integration',
      'Push notifications',
      'App performance optimization',
      'Application maintenance and updates',
      'App deployment assistance',
    ],
    benefits: [
      'One React Native codebase for Android and iOS',
      'Release-ready builds and store submission support',
      'Architecture that supports future features',
    ],
    icon: 'app-window',
    category: 'Development',
    available: true,
    seoTitle: 'Mobile App Development (React Native)',
    seoDescription:
      'Android and iOS mobile application development with React Native, including UI/UX, API integration, authentication, push notifications and deployment assistance.',
    keywords: [
      'mobile app development',
      'React Native development',
      'Android app development',
      'iOS app development',
      'cross-platform app development',
      'push notifications',
      'app deployment',
    ],
  },
  {
    id: 'local-seo',
    slug: 'local-seo',
    title: 'Local SEO',
    shortDescription:
      'Improve local visibility on Google Search and Google Maps with Business Profile and local search work.',
    fullDescription:
      'Local searches are decided by proximity, relevance and trust. We optimize the Google Business Profile, research the terms customers use in the area, correct business information across the web and structure the site around local intent so nearby customers can find and understand the business. Outcomes depend on competition, market size and existing reputation; no ranking position is promised.',
    features: [
      'Google Business Profile optimization',
      'Local keyword research',
      'Business information optimization (NAP consistency)',
      'Local SEO strategy',
      'Local landing pages',
      'Google Maps visibility improvements',
      'Review profile guidance',
    ],
    benefits: [
      'Clearer presence for nearby searches',
      'Accurate business details everywhere customers look',
      'A local plan measured against real queries',
    ],
    icon: 'map-pin',
    category: 'Search',
    available: true,
    seoTitle: 'Local SEO Services',
    seoDescription:
      'Local SEO for Google Search and Google Maps: Business Profile optimization, local keyword research, business information cleanup and local search strategy.',
    keywords: [
      'local SEO',
      'Google Business Profile optimization',
      'local keyword research',
      'Google Maps visibility',
      'local search optimization',
      'NAP consistency',
      'local landing pages',
    ],
  },
  {
    id: 'generative-engine-optimization',
    slug: 'generative-engine-optimization',
    title: 'GEO (Generative Engine Optimization)',
    shortDescription:
      'Structure content so AI-powered search engines and generative platforms can find and understand it.',
    fullDescription:
      'Generative search answers questions instead of listing links. We audit how the site is crawled and understood, then structure content around clear entities, direct answers, clean headings, structured data and citable facts. The goal is discoverability and accurate representation of the business; what an AI platform chooses to cite or recommend is outside anyone\'s control.',
    features: [
      'AI search visibility audit',
      'Content structure for generative engines',
      'Entity and structured data markup',
      'Answer-focused content writing',
      'Crawl and bot access guidance',
      'Brand and fact consistency across sources',
      'AI referral measurement',
    ],
    benefits: [
      'Content that is easier for AI systems to parse and quote',
      'Consistent facts about the business across the web',
      'A measurable baseline instead of guesswork',
    ],
    icon: 'sparkles',
    category: 'Search',
    available: true,
    seoTitle: 'GEO (Generative Engine Optimization)',
    seoDescription:
      'Generative Engine Optimization: structure website content and data so AI-powered search engines and generative AI platforms can understand and surface it.',
    keywords: [
      'generative engine optimization',
      'GEO optimization',
      'AI search optimization',
      'AI visibility',
      'LLM optimization',
      'structured data',
      'entity optimization',
    ],
  },
  {
    id: 'digital-marketing',
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    shortDescription: 'Marketing strategy, social media management, online advertising and business promotion.',
    fullDescription:
      'One plan across the channels that matter: what to publish, where to advertise and how enquiries are measured. Reporting is tied to business outcomes rather than impressions.',
    features: [
      'Digital marketing strategy',
      'Social media management',
      'Online advertising',
      'Business promotion',
    ],
    benefits: ['One coherent plan', 'Less wasted spend', 'Measurable enquiries'],
    icon: 'megaphone',
    category: 'Advertising',
    available: true,
    seoTitle: 'Digital Marketing Services',
    seoDescription:
      'Marketing strategy, social media management and online advertising for growing businesses.',
  },
  {
    id: 'google-business-profile',
    slug: 'google-business-profile',
    title: 'Google Business Profile Setup',
    shortDescription: 'Profile setup, optimization, local visibility and business information management.',
    fullDescription:
      'For local businesses the profile is often the first impression. We set up or repair the listing, structure categories and services, add photography and keep reviews and posts current.',
    features: [
      'Business profile setup',
      'Profile optimization',
      'Local business visibility',
      'Business information management',
    ],
    benefits: ['Visibility in local searches', 'More calls and direction requests', 'Accurate business details'],
    icon: 'map-pin',
    category: 'Search',
    available: true,
    seoTitle: 'Google Business Profile Setup',
    seoDescription: 'Local listing setup, optimization and ongoing business information management.',
  },
  {
    id: 'google-ads-management',
    slug: 'google-ads-management',
    title: 'Google Ads Management',
    shortDescription: 'Campaign setup, keyword research, ad optimization and performance monitoring.',
    fullDescription:
      'Accounts are built around conversion tracking first, then structure, keywords and creative. Search terms are reviewed weekly and reporting focuses on cost per qualified enquiry.',
    features: [
      'Campaign setup',
      'Keyword research',
      'Ad optimization',
      'Campaign performance monitoring',
    ],
    benefits: ['Budget spent on intent', 'Measurable enquiries', 'Transparent reporting'],
    icon: 'target',
    category: 'Advertising',
    available: true,
    seoTitle: 'Google Ads Management',
    seoDescription:
      'Search campaign setup, keyword research and conversion tracking for measurable enquiries.',
  },
  {
    id: 'telegram-bot-development',
    slug: 'telegram-bot-development',
    title: 'Telegram Bot Development',
    shortDescription: 'Custom bots for automation, customer support, notifications and order management.',
    fullDescription:
      'Bots handle order notifications, support triage, internal alerts and small workflows without a new app. We build against the Bot API with clear commands and safe access rules.',
    features: [
      'Custom Telegram bots',
      'Business automation',
      'Customer support bots',
      'Notifications',
      'Order management bots',
    ],
    benefits: ['Less manual messaging', 'Instant alerts', 'Runs on existing infrastructure'],
    icon: 'bot',
    category: 'Automation',
    available: true,
    seoTitle: 'Telegram Bot Development',
    seoDescription: 'Custom Telegram bots for automation, support and order notifications.',
  },
  {
    id: 'facebook-ads',
    slug: 'facebook-ads',
    title: 'Facebook Ads & Boost',
    shortDescription: 'Facebook advertising campaigns, post promotion, audience targeting and management.',
    fullDescription:
      'Paid Facebook campaigns from creative direction and audience testing to pixel setup and reporting. Small tests first, then scale only where the numbers justify it.',
    features: [
      'Facebook advertising campaigns',
      'Post promotion',
      'Audience targeting',
      'Campaign management',
    ],
    benefits: ['Reach beyond search intent', 'Tested creative', 'Cost per result visibility'],
    icon: 'facebook',
    category: 'Social',
    available: true,
    seoTitle: 'Facebook Ads & Boost',
    seoDescription: 'Facebook advertising campaigns, post boosts and audience targeting management.',
  },
  {
    id: 'instagram-boost',
    slug: 'instagram-boost',
    title: 'Instagram Boost',
    shortDescription: 'Instagram post promotion, business account promotion and reach campaigns.',
    fullDescription:
      'Boosting works when the creative and the audience are right. We build the promotion around a clear objective, then track what each campaign actually returns.',
    features: [
      'Instagram post promotion',
      'Business account promotion',
      'Advertising campaigns',
      'Audience reach campaigns',
    ],
    benefits: ['More reach on existing content', 'Clear objectives', 'Simple reporting'],
    icon: 'instagram',
    category: 'Social',
    available: true,
    seoTitle: 'Instagram Boost',
    seoDescription: 'Instagram post and business account promotion with audience reach campaigns.',
  },
  {
    id: 'tiktok-boost',
    slug: 'tiktok-boost',
    title: 'TikTok Boost',
    shortDescription: 'TikTok content promotion, advertising management and audience reach campaigns.',
    fullDescription:
      'TikTok promotion for content that already performs. Campaigns are set up with clear objectives, tested audiences and reporting that shows cost per result.',
    features: ['TikTok content promotion', 'Advertising campaign management', 'Audience reach campaigns'],
    benefits: ['Reach new audiences', 'Tested creative', 'Cost per result visibility'],
    icon: 'music',
    category: 'Social',
    available: true,
    seoTitle: 'TikTok Boost',
    seoDescription: 'TikTok content promotion and advertising campaign management.',
  },
  {
    id: 'chrome-extension-development',
    slug: 'chrome-extension-development',
    title: 'Chrome Extension Development',
    shortDescription:
      'Custom Chrome extensions that improve browser workflows, automate repetitive tasks and add useful browser functionality.',
    fullDescription:
      'We build Chrome extensions on Manifest V3: the popup interface, content scripts, background service workers and the integrations the workflow needs. Permissions are kept as narrow as the task allows, data handling is documented, and every build is tested against current Chrome releases. Features that depend on site permissions, Chrome Extensions APIs or Chrome Web Store review are scoped with those constraints identified up front, and data extraction is only implemented where the source site and applicable terms permit it.',
    features: [
      'Custom Chrome extension development',
      'Manifest V3 implementation',
      'Browser popup and user interface development',
      'Content scripts and background service workers',
      'Chrome Extensions API integration',
      'API and backend integration',
      'Browser workflow automation',
      'Data extraction and processing where permitted',
      'Extension testing and debugging',
      'Extension maintenance and improvements',
      'Chrome Web Store submission assistance',
    ],
    benefits: [
      'A focused tool instead of another browser tab',
      'Narrow permissions and documented data handling',
      'Works alongside the sites the team already uses',
    ],
    icon: 'chrome',
    category: 'Browser Development',
    available: true,
    technology: ['JavaScript', 'HTML', 'CSS', 'Chrome Extensions API', 'Manifest V3'],
    seoTitle: 'Chrome Extension Development (Manifest V3)',
    seoDescription:
      'Custom Chrome extension development with Manifest V3: popup interfaces, content scripts, background service workers, Chrome Extensions API and backend integration, testing and Chrome Web Store submission assistance.',
    keywords: [
      'Chrome extension development',
      'Manifest V3',
      'browser extension development',
      'Chrome Extensions API',
      'content scripts',
      'service workers',
      'browser automation',
      'Chrome Web Store submission',
    ],
  },
  {
    id: 'desktop-application-development',
    slug: 'desktop-application-development',
    title: 'Desktop Application Development',
    shortDescription:
      'Modern desktop applications built with Electron, combining web technologies with desktop capabilities for Windows, macOS and Linux.',
    fullDescription:
      'We build desktop software with Electron, using React interfaces and Node.js behind them so one codebase can target Windows, macOS and Linux. Native capabilities such as local files, notifications and secure inter-process communication are implemented deliberately rather than assumed. Packaging is handled per operating system: build tooling, code signing, notarization and auto-update requirements differ, and macOS packaging is only offered where the required Apple tooling and account access are available. Behaviour and compatibility are not identical on every platform, so platform-specific limitations are identified before development starts.',
    features: [
      'Custom desktop software development',
      'Electron application development',
      'React-based desktop user interfaces',
      'Windows application packaging',
      'macOS application packaging where supported',
      'Linux application packaging',
      'Local file system integration',
      'Desktop notifications',
      'API and backend integration',
      'Secure communication between Electron processes',
      'Application auto-update implementation where appropriate',
      'Application testing and debugging',
      'Desktop application maintenance',
      'Packaging and distribution assistance',
    ],
    benefits: [
      'One desktop codebase for Windows, macOS and Linux where the tooling supports it',
      'Native file, notification and window capabilities',
      'Platform limits documented before the build starts',
    ],
    icon: 'monitor',
    category: 'Desktop Software Development',
    available: true,
    technology: ['Electron', 'JavaScript', 'React', 'Node.js', 'HTML', 'CSS'],
    seoTitle: 'Desktop Application Development (Electron)',
    seoDescription:
      'Electron desktop application development with React and Node.js: native file access, desktop notifications, secure IPC, packaging for Windows, macOS and Linux, and distribution assistance.',
    keywords: [
      'desktop application development',
      'Electron development',
      'cross-platform desktop app',
      'React desktop app',
      'Electron packaging',
      'Windows application development',
      'macOS application packaging',
      'Linux application packaging',
    ],
  },
];

export const serviceCategories = ['All', ...new Set(services.map((service) => service.category))];

export const getServiceBySlug = (slug) => services.find((service) => service.slug === slug) ?? null;

/** Related services: same category first, then the rest in catalog order. */
export const getRelatedServices = (slug, limit = 3) => {
  const current = getServiceBySlug(slug);
  if (!current) return services.slice(0, limit);

  const sameCategory = services.filter(
    (service) => service.slug !== slug && service.category === current.category,
  );
  const others = services.filter(
    (service) => service.slug !== slug && service.category !== current.category,
  );

  return [...sameCategory, ...others].slice(0, limit);
};
