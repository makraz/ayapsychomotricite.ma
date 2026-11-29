# ayapsychomotricite.ma

Site of the Cabinet de Psychomotricité Aya Alaoui El Hadari (Marrakech): a fully static
[Astro 7](https://astro.build) site, French at `/` and Arabic (RTL) at `/ar/`, served by the
Cloudflare Worker `ayapsychomotricite-ma` with static assets.

## Develop

Node 26 (`.nvmrc`) and pnpm.

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm check     # astro check (types)
pnpm build     # dist/
pnpm test      # checks dist/ (head tags, markdown twins, sitemap, agent files) and the www redirect
pnpm preview   # wrangler dev on dist/, with the Worker, _redirects and _headers applied
```

Pushing to `main` deploys through `.github/workflows/deploy.yml` (check, build, test, then
`wrangler deploy` when the `CLOUDFLARE_API_TOKEN` secret is set).

## Layout

- `src/pages/` — `index.astro` (fr), `ar/index.astro` (ar), `404.astro`. Section markup and inline
  styles are the hand-written pages' own, unchanged.
- `src/layouts/BaseLayout.astro` — `<html>`/`<head>`: SEO tags, icons, Umami analytics, WebMCP, skip link.
  `src/layouts/Base.astro` — the page frame: header, `<main id="main">`, footer, JSON-LD graph.
- `src/components/` — `Header`, `Footer` (with the floating WhatsApp button), and `seo/` (`SEO`, `Analytics`, `WebMcp`).
- `src/styles/global.css` — `@font-face` rules (self-hosted fonts in `public/assets/fonts/`) and the shared CSS.
- `src/data/jsonld.json` — the structured data: cabinet, practitioner, website, and the per-locale page/FAQ node.
- `public/` — images, fonts, icons, `og-image.png`, `_headers`, `_redirects`, `llms.txt`, `robots.txt`,
  `.well-known/agent-skills/` (update `sha256` in `index.json` when `SKILL.md` changes; a test checks it).
- `integrations/markdown-twins.mjs` — writes `dist/index.md` and `dist/ar/index.md` from the built pages, for AI agents.
- `worker/index.js` — 301 from `www.ayapsychomotricite.ma` to the apex (path and query kept); everything
  else goes to the static assets. `run_worker_first` in `wrangler.jsonc` makes it see every request.
- `design/` — the original design export, kept as reference. Not deployed.
- `docs/research/` — SEO/GEO/AEO audit.

The sitemap comes from `@astrojs/sitemap` (`/sitemap-index.xml`); `/sitemap.xml`, the URL submitted
before the Astro port, is a copy of the same URL set. No RSS feed: the site has no blog.
