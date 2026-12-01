/**
 * Project case studies live in the frontend so the portfolio renders instantly
 * and never depends on the API being up.
 *
 * Adding a project: append an object here and it appears on /projects, gets its
 * own /projects/<slug> page, is added to the sitemap, and shows on the homepage
 * when `featured` is true. Only add work that was actually delivered, and only
 * numbers that can be verified.
 */
export const projects = [
  {
    slug: 'yeshicloth',
    name: 'YeshiCloth',
    category: 'Ethiopian Fashion E-commerce',
    shortCategory: 'E-commerce · Fashion · Ethiopian cultural clothing',
    url: 'https://www.yeshiclothe.com.et/',
    domain: 'yeshiclothe.com.et',
    monogram: 'YC',
    featured: true,
    // Drop a real screenshot at src/assets/images/projects/yeshicloth.jpg,
    // import it and set it here. No placeholder screenshots are shipped.
    image: null,
    summary:
      'YeshiCloth is an online clothing business specialising in Ethiopian traditional clothing and modern fashion. FUTURE XY worked on the website, SEO, generative engine optimization, PWA capabilities, Google Business Profile presence and local SEO behind its digital storefront.',
    shortDescription:
      'An online storefront for Ethiopian traditional and modern clothing, built and optimized by FUTURE XY.',
    overview: [
      'YeshiCloth is an online clothing business specialising in Ethiopian traditional clothing and modern fashion. Customers browse styles, discover the collection and place orders for traditional and contemporary pieces, so the website has to work as a storefront, a lookbook and a point of contact at the same time.',
      'Like many growing local brands, the business had strong product knowledge and an audience, but no dedicated digital home where customers could explore the full range, understand the styles and start an order. Social profiles carried the brand, yet they could not be structured, indexed and measured the way a website can.',
      'FUTURE XY built that home and then worked on making it findable: a website that presents the collection clearly, an SEO and local-search foundation, content structured for AI-assisted discovery, progressive web app behaviour for mobile visitors, and consistent business information for local search.',
    ],
    work: [
      {
        key: 'website-development',
        icon: 'code',
        title: 'Website Development',
        description:
          'Developed the YeshiCloth website to present products, showcase Ethiopian clothing and give customers an online shopping experience: collection and product presentation, a clear path from browsing to ordering, and a mobile-first layout for customers browsing on their phones.',
      },
      {
        key: 'seo',
        icon: 'search',
        title: 'SEO',
        description:
          'Worked on search engine optimization to improve website structure, metadata, discoverability, indexing and organic search visibility: page titles, headings, internal links and crawlable product information.',
      },
      {
        key: 'geo',
        icon: 'sparkles',
        title: 'GEO (Generative Engine Optimization)',
        description:
          'Improved content organization and information clarity so the business and its products are easier for AI-powered search and discovery systems to understand: clear entity descriptions, direct answers and self-contained product sections. No AI recommendation or AI search ranking is guaranteed.',
      },
      {
        key: 'pwa',
        icon: 'smartphone',
        title: 'PWA Development',
        description:
          'Implemented Progressive Web App capabilities so the store can be installed to a phone home screen and opened in a standalone, app-like window instead of a browser tab — a more convenient experience for returning mobile customers.',
      },
      {
        key: 'google-business-profile',
        icon: 'map-pin',
        title: 'Google Business Profile',
        description:
          'Worked on the Google Business Profile presence and business information so the brand appears with consistent name, category, location and contact details in Google Search and Maps, supporting discovery and trust.',
      },
      {
        key: 'local-seo',
        icon: 'map',
        title: 'Local SEO',
        description:
          'Improved local business discoverability through consistent business information (NAP), locality-relevant content and category clarity, so nearby customers searching for Ethiopian clothing can find and understand the business.',
      },
    ],
    story: [
      'YeshiCloth needed a place online that could do what a social feed cannot: hold the full collection, describe each style properly, and give customers a straightforward way to order. Traditional Ethiopian clothing is a visual, cultural purchase — customers want to see the fabric, understand the cut and know how to ask about sizing before they commit.',
      'FUTURE XY approached it as two connected problems. The first was presentation: a website that treats the collection as a catalog rather than a feed, with product pages that read clearly on a phone and a path to ordering that does not lose the customer halfway through.',
      'The second was visibility. A new website is quiet until search engines and local discovery surfaces can read it. We worked through the structural side — titles, headings, metadata, internal links, indexing — and then the local side, aligning the business information customers see on Google with what the website says.',
      'The result is a digital storefront that the business can point customers to, that search engines can crawl, that AI-assisted tools can describe accurately, and that mobile customers can install and reopen like an app.',
    ],
    results: [
      'Established a dedicated online storefront for traditional and modern Ethiopian clothing.',
      'Improved website organization and product presentation, with a clearer path from browsing to ordering.',
      'Built a search foundation: structured titles, metadata, headings and internal links ready for indexing.',
      'Added mobile-friendly, installable web experiences for returning customers.',
      'Created a stronger, consistent digital presence across the website and Google Business Profile.',
      'Organized content so search engines and AI-assisted discovery tools can describe the business accurately.',
    ],
    resultsNote:
      'No traffic, revenue, conversion or ranking figures are published for this project. The outcomes below are the completed work and the improvements it delivered.',
  },
];

export const getProjectBySlug = (slug) => projects.find((project) => project.slug === slug) ?? null;

export const featuredProjects = projects.filter((project) => project.featured);
