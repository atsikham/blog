import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());
const MANIFEST = path.join(ROOT, 'src/posts/manifest.json');
const OUT = path.join(ROOT, 'sitemap.xml');

const siteOrigin = process.env.SITE_ORIGIN || 'https://tikho.me';

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Build date acts as the lastmod for non-post pages (home, about) and a
// lower bound for post pages — telling Google that the page itself was
// touched at deploy time, even if the underlying post.date is older.
// This nudges Googlebot to re-crawl after a deploy.
const buildIso = new Date().toISOString().slice(0, 10);

// Parse "Mar 31, 2026" as a UTC date so the sitemap doesn't shift by a day
// in negative-offset timezones.
function postLastmod(post) {
  const d = new Date(`${post.date} UTC`);
  if (isNaN(d.getTime())) return buildIso;
  const postIso = d.toISOString().slice(0, 10);
  return postIso > buildIso ? buildIso : postIso;
}

const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'));
const posts = Array.isArray(manifest) ? manifest : (manifest.posts || []);

const entries = [
  { loc: `${siteOrigin}/`,           lastmod: buildIso, changefreq: 'weekly',  priority: '1.0' },
  { loc: `${siteOrigin}/about.html`, lastmod: buildIso, changefreq: 'monthly', priority: '0.5' },
  ...posts.map((p) => ({
    loc: `${siteOrigin}/posts/${encodeURIComponent(p.id)}.html`,
    lastmod: postLastmod(p),
    changefreq: 'monthly',
    priority: '0.8',
  })),
];

const body = entries
  .map((e) =>
    `  <url>\n` +
    `    <loc>${xmlEscape(e.loc)}</loc>\n` +
    `    <lastmod>${e.lastmod}</lastmod>\n` +
    `    <changefreq>${e.changefreq}</changefreq>\n` +
    `    <priority>${e.priority}</priority>\n` +
    `  </url>`
  )
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  `${body}\n` +
  `</urlset>\n`;

await writeFile(OUT, xml, 'utf8');
console.log(`wrote ${OUT} with ${entries.length} urls`);
