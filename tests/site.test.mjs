// Checks the built site (run `pnpm build` first): head tags, markdown twins, sitemap, agent files, www redirect.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import worker from '../worker/index.js';

const dist = (p) => new URL(`../dist/${p}`, import.meta.url);
const read = (p) => readFileSync(dist(p), 'utf8');
const PAGES = { '': { lang: 'fr', locale: 'fr_MA' }, 'ar/': { lang: 'ar', locale: 'ar_MA' } };

for (const [slug, { lang, locale }] of Object.entries(PAGES)) {
  test(`/${slug} has its head tags and markdown twin`, () => {
    const html = read(`${slug}index.html`);
    const url = `https://ayapsychomotricite.ma/${slug}`;
    assert.ok(html.includes(`<html lang="${lang}"`));
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<meta name="description" content="[^"]{120,250}">/);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
    for (const l of ['hreflang="fr" href="https://ayapsychomotricite.ma/"', 'hreflang="ar" href="https://ayapsychomotricite.ma/ar/"', 'hreflang="x-default" href="https://ayapsychomotricite.ma/"'])
      assert.ok(html.includes(l), l);
    for (const tag of ['og:title', 'og:description', 'og:image', 'og:image:width', 'og:image:height', `og:locale" content="${locale}`, 'og:locale:alternate', 'twitter:image'])
      assert.ok(html.includes(tag), tag);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.deepEqual(ld['@graph'].map((n) => [n['@type']].flat().join('+')), ['MedicalBusiness', 'Person', 'WebSite', 'WebPage+FAQPage']);
    assert.match(html, /data-website-id="d98b4e0c-78a5-455e-94ce-b05b3d8303ef"/);
    assert.equal(html.match(/umami\.codestika\.com\/script\.js/g)?.length, 1, 'one Umami tracker');
    assert.match(html, /<main id="main" tabindex="-1">/);
    assert.match(html, /class="skip-link"/);
    const md = read(`${slug}index.md`);
    assert.ok(md.startsWith('# ') && md.includes(`Source: ${url}`));
    assert.equal(md.match(/^### /gm)?.length, 9 + 2 + 11, 'services, expertises and FAQ questions as h3');
  });
}

test('404 page is noindex and has no canonical', () => {
  const html = read('404.html');
  assert.match(html, /<meta name="robots" content="noindex, follow">/);
  assert.doesNotMatch(html, /rel="canonical"/);
});

test('sitemap.xml (old URL) and the sitemap index list both pages', () => {
  assert.ok(read('sitemap-index.xml').includes('https://ayapsychomotricite.ma/sitemap-0.xml'));
  const xml = read('sitemap.xml');
  assert.equal(xml, read('sitemap-0.xml'));
  assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), ['https://ayapsychomotricite.ma/', 'https://ayapsychomotricite.ma/ar/']);
  assert.equal(xml.match(/hreflang="x-default"/g)?.length, 2);
});

test('agent-skills index matches its SKILL.md files', () => {
  const index = JSON.parse(read('.well-known/agent-skills/index.json'));
  for (const s of index.skills) {
    const path = new URL(s.url).pathname.slice(1);
    assert.ok(existsSync(dist(path)), path);
    assert.equal(createHash('sha256').update(readFileSync(dist(path))).digest('hex'), s.sha256, `${path}: update sha256 in index.json`);
  }
});

test('worker 301s www to apex with path and query, serves assets otherwise', async () => {
  const env = { ASSETS: { fetch: (req) => new Response(`asset ${new URL(req.url).pathname}`) } };
  const res = await worker.fetch(new Request('https://www.ayapsychomotricite.ma/ar/?utm_source=x&b=2'), env);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://ayapsychomotricite.ma/ar/?utm_source=x&b=2');
  const apex = await worker.fetch(new Request('https://ayapsychomotricite.ma/ar/'), env);
  assert.equal(await apex.text(), 'asset /ar/');
});
