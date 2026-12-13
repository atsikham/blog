import { getPosts, isoDate } from '../lib/posts.mjs';
import { SITE } from '../site.mjs';

export async function GET() {
  const posts = await getPosts();
  const newest = posts[0] ? isoDate(posts[0].updated ?? posts[0].date) : undefined;
  const urls = [
    { loc: '/', lastmod: newest },
    { loc: '/about/' },
    ...posts.map((p) => ({ loc: p.url, lastmod: isoDate(p.updated ?? p.date) })),
  ];
  const body = urls
    .map((u) => `  <url><loc>${SITE.url}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
