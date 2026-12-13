#!/usr/bin/env node
/**
 * Prerenders every service route after `vite build`.
 *
 * For each service it renders the page to HTML (see `src/prerender/entry-server.jsx`),
 * replaces the SEO tags in the built `index.html` and writes
 * `dist/services/<slug>/index.html`. The `/services/<slug>` rewrite in
 * vercel.json points at that file, so crawlers get real content and a correct
 * head without JavaScript. Client-side navigation is unchanged.
 *
 * Run automatically by `npm run build`. Requires the same SITE_URL as the
 * sitemap generator.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'vite';

import { resolveSiteUrl } from './generate-sitemap.mjs';

const clientDir = fileURLToPath(new URL('../', import.meta.url));
const distDir = join(clientDir, 'dist');
const ssrDir = join(clientDir, '.prerender');

function stripSeoTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="keywords"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="robots"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
}

async function main() {
  const siteUrl = resolveSiteUrl();

  await build({
    root: clientDir,
    logLevel: 'warn',
    build: {
      ssr: 'src/prerender/entry-server.jsx',
      outDir: '.prerender',
      emptyOutDir: true,
      minify: false,
    },
    ssr: { noExternal: ['@futurexy/shared'] },
  });

  const entryPath = join(ssrDir, 'entry-server.js');
  const entry = await import(`${pathToFileURL(entryPath).href}?t=${Date.now()}`);

  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  const cleanTemplate = stripSeoTags(template);

  if (!cleanTemplate.includes('<div id="root"></div>')) {
    throw new Error('[prerender] Could not find the empty #root element in dist/index.html');
  }

  const slugs = entry.servicePageSlugs();
  for (const slug of slugs) {
    const { html, head } = entry.renderServicePage(slug, siteUrl);
    const pageHtml = cleanTemplate
      .replace('</head>', `  ${head}\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root">${html}</div>`);

    const dir = join(distDir, 'services', slug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), pageHtml, 'utf8');
  }

  await rm(ssrDir, { recursive: true, force: true });
  console.log(`[prerender] ${slugs.length} service pages written to dist/services/ for ${siteUrl}`);
}

main().catch(async (error) => {
  console.error('[prerender] failed:', error);
  await rm(ssrDir, { recursive: true, force: true }).catch(() => {});
  process.exit(1);
});
