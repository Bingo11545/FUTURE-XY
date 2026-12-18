/**
 * Backend entry point. The root export also ships React components, which Node
 * cannot parse, so server code imports constants, utils, schemas and the API
 * envelope from here.
 */
export * from './constants/appConstants.js';
export * from './constants/statuses.js';
export * from './constants/serviceCategories.js';
export * from './constants/products.js';
export * from './constants/socialLinks.js';
export * from './constants/giftCatalog.js';
export * from './utils/slugify.js';
export * from './utils/formatDate.js';
export * from './utils/formatCurrency.js';
export * from './utils/validators.js';
export * from './schemas/contactSchema.js';
export * from './schemas/quoteSchema.js';
export * from './schemas/orderSchema.js';
export * from './schemas/giftOrderSchema.js';
export * from './api/response.js';
