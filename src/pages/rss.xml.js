import rss from '@astrojs/rss';
import { getPosts } from '../lib/posts.mjs';
import { SITE, AUTHOR } from '../site.mjs';

// Feed readers don't resolve site-relative URLs, so make them absolute.
const absolutize = (html, postUrl) =>
  html.replace(/(src|href)="\//g, `$1="${SITE.url}/`).replace(/href="#/g, `href="${SITE.url}${postUrl}#`);

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site,
    trailingSlash: true,
    items: posts.map((p) => ({
      title: p.title,
      description: p.description,
      link: p.url,
      pubDate: p.date,
      categories: p.tags,
      author: `${AUTHOR.email} (${p.authors.join(', ')})`,
      content: absolutize(p.html, p.url),
    })),
    customData: '<language>en-us</language>',
  });
}
