import { developmentContent } from './development.js';
import { searchContent } from './search.js';
import { marketingContent } from './marketing.js';
import { socialContent } from './social.js';
import { softwareContent } from './software.js';

/**
 * Long-form service page content, keyed by canonical service slug.
 * `services.js` merges this into each catalog entry.
 */
export const serviceContent = {
  ...developmentContent,
  ...searchContent,
  ...marketingContent,
  ...socialContent,
  ...softwareContent,
};
