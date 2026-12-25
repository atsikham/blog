// Checks the built site in dist/ (run `npm run build` first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { highlightCodeBlocks } from '../src/lib/posts.mjs';

const DIST = path.resolve('dist');
const SITE = 'https://tikho.me';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const exists = (p) => stat(p).then(() => true, () => false);
const files = await walk(DIST);
const pages = files.filter((f) => f.endsWith('index.html'));
const read = (f) => readFile(f, 'utf8');
const urlOf = (f) => '/' + path.relative(DIST, path.dirname(f)).replaceAll(path.sep, '/') + (f.endsWith(`${path.sep}dist${path.sep}index.html`) ? '' : '/');

test('every page has title, description, canonical and og tags', async () => {
  assert.ok(pages.length > 3, 'expected built pages in dist/');
  for (const f of pages) {
    const html = await read(f);
    const url = urlOf(f).replace(/^\/\/$/, '/');
    assert.match(html, /<title>[^<]{5,}<\/title>/, `${url}: missing <title>`);
    assert.match(html, /<meta name="description" content="[^"]{20,}"/, `${url}: missing description`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${url}"`), `${url}: canonical should be ${SITE}${url}`);
    assert.match(html, /<meta property="og:image" content="https:\/\/tikho\.me\/[^"]+\.(png|jpg)"/, `${url}: og:image must be an absolute PNG/JPG`);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${url}: expected exactly one <h1>`);
  }
});

test('posts have BlogPosting structured data', async () => {
  const posts = pages.filter((f) => f.includes(`${path.sep}posts${path.sep}`));
  assert.ok(posts.length > 0);
  for (const f of posts) {
    const html = await read(f);
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, `${f}: missing JSON-LD`);
    const data = [].concat(JSON.parse(m[1]));
    const post = data.find((d) => d['@type'] === 'BlogPosting');
    assert.ok(post?.headline && post?.datePublished && post?.author?.length, `${f}: incomplete BlogPosting`);
  }
});

test('sitemap lists every indexable page and nothing else', async () => {
  const xml = await read(path.join(DIST, 'sitemap.xml'));
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const expected = [];
  for (const f of pages) {
    if ((await read(f)).includes('name="robots" content="noindex"')) continue;
    expected.push(SITE + urlOf(f).replace(/^\/\/$/, '/'));
  }
  assert.deepEqual(locs, expected.sort());
  assert.match(await read(path.join(DIST, 'robots.txt')), /Sitemap: https:\/\/tikho\.me\/sitemap\.xml/);
});

test('internal links and images resolve', async () => {
  const broken = [];
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const html = await read(f);
    for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      if (ref.startsWith('//')) continue;
      const target = path.join(DIST, decodeURIComponent(ref));
      const ok = ref.endsWith('/') ? await exists(path.join(target, 'index.html')) : await exists(target);
      if (!ok) broken.push(`${path.relative(DIST, f)} -> ${ref}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('old URLs redirect to the new ones', async () => {
  const html = await read(path.join(DIST, 'posts/7.html'));
  assert.match(html, /http-equiv="refresh" content="0; url=https:\/\/tikho\.me\/posts\/kubernetes-tips\/"/);
  assert.match(await read(path.join(DIST, 'about.html')), /url=https:\/\/tikho\.me\/about\//);
  assert.equal((await read(path.join(DIST, 'CNAME'))).trim(), 'tikho.me');
});

test('mermaid blocks become self-contained SVG', async () => {
  const html = await highlightCodeBlocks('<pre><code class="language-mermaid">flowchart LR\n  A["One"] --&gt; B["Two"]</code></pre>');
  assert.match(html, /<svg[\s\S]*One[\s\S]*Two[\s\S]*<\/svg>/);
  assert.doesNotMatch(html, /<style|@import|fonts\.googleapis/);
});
