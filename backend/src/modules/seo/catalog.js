/**
 * Catalog source for the dynamic sitemap.
 *
 * Service and project pages are defined in the frontend workspace
 * (`client/src/data/services.js` and `client/src/data/projects.js`), because the
 * site must render them without the API. The backend reads the same files so a
 * sitemap entry can never disagree with a real route.
 *
 * Deployment dependency, verified in this repository:
 * - AletCloud runs the backend from the repository root (`DEPLOYMENT.md`), so
 *   `client/src/data/` is present.
 * - The Dockerfile also copies the whole repository (`COPY . .`).
 *
 * If a future deployment ships only the `backend/` folder, these imports fail.
 * That is reported as an unavailable catalog (503 + server log) instead of an
 * empty or partial sitemap, so a broken deployment cannot look like a small
 * site.
 */
const SERVICES_MODULE = '../../../../client/src/data/services.js';
const PROJECTS_MODULE = '../../../../client/src/data/projects.js';

export class SitemapCatalogError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'SitemapCatalogError';
  }
}

async function importCatalog() {
  const [servicesModule, projectsModule] = await Promise.all([
    import(SERVICES_MODULE),
    import(PROJECTS_MODULE),
  ]);
  return { servicesModule, projectsModule };
}

/**
 * Returns `{ services, projects }` as raw slug arrays. Slugs are validated by
 * the builder, not here, so invalid catalog values are counted and dropped.
 */
export async function loadSitemapCatalog({ importer = importCatalog } = {}) {
  let modules;
  try {
    modules = await importer();
  } catch (error) {
    throw new SitemapCatalogError(
      `Frontend catalog could not be loaded from the backend deployment: ${error?.message ?? 'unknown error'}`,
      { cause: error },
    );
  }

  const services = modules?.servicesModule?.services;
  const projects = modules?.projectsModule?.projects;

  if (!Array.isArray(services) || !Array.isArray(projects)) {
    throw new SitemapCatalogError('Frontend catalog modules did not export arrays');
  }

  return {
    services: services
      .filter((service) => service && service.available !== false)
      .map((service) => service.slug),
    projects: projects.map((project) => project?.slug),
  };
}
