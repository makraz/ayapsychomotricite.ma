// Writes a markdown twin next to every built page (dist/index.md, dist/ar/index.md) for AI agents:
// the page's <main> (services through contact), converted from the final HTML so the copy can never
// drift from the site. Served with text/markdown by public/_headers and fetched by the WebMCP tools.
// Adapted from palmarena.ma's integration.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { parse } from 'node-html-parser';

export function toMarkdown(html, url) {
  const title = html.match(/<title>(.*?)<\/title>/s)?.[1] ?? '';
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const main = parse(html).querySelector('main');
  // FAQ: the question is the <summary>'s first span (the second is the "+" marker); publish every answer.
  for (const s of main.querySelectorAll('summary')) s.replaceWith(`<h3>${s.querySelector('span').innerHTML}</h3>`);
  for (const el of main.querySelectorAll('iframe, svg')) el.remove();
  // The design lays inline runs side by side with flex gaps, not spaces: keep the words apart.
  const markup = main.innerHTML.replace(/(<\/(?:span|strong|a|em|b)>)(?=<)/g, '$1 ');
  const body = NodeHtmlMarkdown.translate(markup).replace(/\]\(\//g, `](${new URL('/', url).href}`);
  const unescape = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  return `# ${unescape(title)}\n\n> ${unescape(description)}\n\nSource: ${url}\n\n${body}\n`;
}

export default function markdownTwins({ site }) {
  return {
    name: 'markdown-twins',
    hooks: {
      'astro:build:done': async ({ dir, pages, logger }) => {
        let n = 0;
        for (const { pathname } of pages) {
          if (pathname.startsWith('404')) continue;
          const html = await readFile(new URL(`${pathname}index.html`, dir), 'utf8');
          const url = new URL(`/${pathname}`, site).href;
          await writeFile(fileURLToPath(new URL(`${pathname}index.md`, dir)), toMarkdown(html, url));
          n++;
        }
        logger.info(`${n} markdown twins written`);
      },
    },
  };
}
