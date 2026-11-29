// @ts-check
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import markdownTwins from './integrations/markdown-twins.mjs';

const site = 'https://ayapsychomotricite.ma';

// Fully static: dist/ is served by the Worker's static assets (wrangler.jsonc); worker/index.js only adds the www → apex 301.
export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      i18n: { defaultLocale: 'fr', locales: { fr: 'fr', ar: 'ar' } },
      // Same alternates as the old hand-written sitemap.xml, x-default included.
      serialize: (item) => ({ ...item, links: [...(item.links ?? []), { lang: 'x-default', url: `${site}/` }] }),
    }),
    {
      // /sitemap.xml was the submitted sitemap before the Astro port: keep it answering 200 with the same URL set.
      name: 'sitemap-xml-alias',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          await copyFile(fileURLToPath(new URL('sitemap-0.xml', dir)), fileURLToPath(new URL('sitemap.xml', dir)));
        },
      },
    },
    markdownTwins({ site }),
  ],
});
