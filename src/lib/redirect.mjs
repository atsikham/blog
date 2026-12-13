// GitHub Pages can't send 301s; canonical + instant meta refresh is the closest equivalent.
import { SITE } from '../site.mjs';

export function redirectPage(to) {
  const href = SITE.url + to;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title>` +
      `<link rel="canonical" href="${href}">` +
      `<meta http-equiv="refresh" content="0; url=${href}"></head>` +
      `<body><a href="${href}">This page moved to ${href}</a></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}
