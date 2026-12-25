// The file name is the URL slug: src/content/posts/my-post.md -> /posts/my-post/

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import Asciidoctor from 'asciidoctor';
import { Marked } from 'marked';
import { createHighlighter } from 'shiki';
import { renderMermaidSVG } from 'beautiful-mermaid';

export const POSTS_DIR = path.resolve('src/content/posts');

const WORDS_PER_MINUTE = 220;

const asciidoctor = Asciidoctor();
const marked = new Marked({ gfm: true });

let headingIds = new Map();
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      let id = slugify(decodeEntities(text.replace(/<[^>]+>/g, '')).replace(/['’]/g, ''));
      const n = headingIds.get(id) ?? 0;
      headingIds.set(id, n + 1);
      if (n) id += `-${n}`;
      return `<h${depth} id="${id}">${text}</h${depth}>\n`;
    },
  },
});

let highlighterPromise;
function highlighter() {
  highlighterPromise ??= createHighlighter({
    themes: ['github-light-default', 'github-dark-default'],
    langs: [],
  });
  return highlighterPromise;
}

const LANG_ALIASES = { tf: 'hcl', terraform: 'hcl', sh: 'bash', shell: 'bash', yml: 'yaml', console: 'bash' };

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const NAMED_ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&', nbsp: '\u00a0' };

function decodeEntities(s) {
  return s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
    if (e[0] !== '#') return NAMED_ENTITIES[e] ?? m;
    return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  });
}

// Code blocks may contain markup from AsciiDoc subs (e.g. callouts <b class="conum">(1)</b>); keep only the text.
const codeText = (html) => decodeEntities(html.replace(/<[^>]+>/g, ''));

// The generated <style> loads a Google font and applies to the whole page, so global.css styles diagrams instead.
let diagramCount = 0;
function renderDiagram(code) {
  const id = `arrow-${++diagramCount}`;
  const svg = renderMermaidSVG(code, { transparent: true, padding: 16, layerSpacing: 24 })
    .replace(/<style>[\s\S]*?<\/style>/, '')
    // Shrinks on small screens, but not below readable text; then it scrolls.
    .replace(/(<svg[^>]*? width="([\d.]+)"[^>]*?) style="[^"]*"/, (m, tag, w) => `${tag} style="min-width:${Math.round(w * 0.65)}px"`)
    .replaceAll('id="arrowhead', `id="${id}`)
    .replaceAll('url(#arrowhead', `url(#${id}`);
  return `<div class="diagram">${svg}</div>`;
}

// Shiki emits both themes as CSS variables; global.css picks one per color scheme.
export async function highlightCodeBlocks(html) {
  const hl = await highlighter();
  const re = /<pre[^>]*>\s*<code(?:\s+class="language-([\w+#-]+)")?[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/g;
  const jobs = [];
  html.replace(re, (match, lang, code) => {
    jobs.push({ match, lang, code });
    return match;
  });
  for (const job of jobs) {
    let lang = (job.lang || 'text').toLowerCase();
    if (lang === 'mermaid') {
      html = html.replace(job.match, () => renderDiagram(codeText(job.code)));
      continue;
    }
    lang = LANG_ALIASES[lang] || lang;
    try {
      if (lang !== 'text' && !hl.getLoadedLanguages().includes(lang)) await hl.loadLanguage(lang);
    } catch {
      lang = 'text';
    }
    const out = hl.codeToHtml(codeText(job.code), {
      lang,
      themes: { light: 'github-light-default', dark: 'github-dark-default' },
      colorReplacements: { 'github-light-default': { '#6e7781': '#59636e' } }, // comment grey fails AA on --code-bg
      defaultColor: false,
    });
    const labelled = out.replace('<pre ', `<pre data-lang="${lang === 'text' ? '' : lang}" `);
    html = html.replace(job.match, () => labelled);
  }
  return html;
}

// Explicit width/height from the SVG viewBox stops diagrams shifting the layout as they load.
async function enhanceImages(html) {
  const imgs = [...html.matchAll(/<img src="(\/[^"]+)"([^>]*)>/g)];
  for (const [tag, src, rest] of imgs) {
    let size = '';
    if (src.endsWith('.svg') && !/\swidth=/.test(rest)) {
      const svg = await readFile(path.join('public', src), 'utf8').catch(() => '');
      const vb = svg.match(/viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
      if (vb) size = ` width="${Math.round(vb[1])}" height="${Math.round(vb[2])}"`;
    }
    html = html.replace(tag, `<img src="${src}"${rest}${size} loading="lazy" decoding="async">`);
  }
  return html.replaceAll('<a class="anchor" href=', '<a class="anchor" aria-label="Link to this section" href=');
}

function renderAsciidoc(body) {
  return asciidoctor.convert(body, {
    safe: 'safe',
    attributes: {
      showtitle: false,
      idprefix: '',
      idseparator: '-',
      sectanchors: '',
      imagesdir: '/',
      'source-highlighter': '', // Shiki highlights afterwards
    },
  });
}

function wordCount(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^----$[\s\S]*?^----$/gm, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

function toDate(v, field, file) {
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) throw new Error(`${file}: "${field}" is not a valid date (use YYYY-MM-DD)`);
  return d;
}

export async function parsePost(file, raw) {
  const ext = path.extname(file);
  const slug = path.basename(file, ext);
  const { data, content } = matter(raw);

  for (const field of ['title', 'description', 'date']) {
    if (!data[field]) throw new Error(`${file}: front matter is missing "${field}"`);
  }

  if (!data.draft && /^TODO\b/.test(String(data.description))) {
    throw new Error(`${file}: replace the TODO description before publishing`);
  }

  const rendered = ext === '.adoc' ? renderAsciidoc(content) : ((headingIds = new Map()), marked.parse(content));
  const html = await enhanceImages(await highlightCodeBlocks(rendered));

  return {
    slug,
    url: `/posts/${slug}/`,
    title: String(data.title),
    description: String(data.description),
    date: toDate(data.date, 'date', file),
    updated: data.updated ? toDate(data.updated, 'updated', file) : null,
    authors: data.authors?.length ? data.authors.map(String) : ['Anatoli Tsikhamirau'],
    tags: (data.tags || []).map(String),
    pinned: Boolean(data.pinned),
    draft: Boolean(data.draft),
    legacyId: data.legacyId ? String(data.legacyId) : null,
    image: data.image ? String(data.image) : null,
    readingMinutes: Math.max(1, Math.round(wordCount(content) / WORDS_PER_MINUTE)),
    html,
  };
}

let cache;

// Drafts are only included in `npm run dev`.
export async function getPosts({ includeDrafts = import.meta.env?.DEV ?? false } = {}) {
  cache ??= (async () => {
    const files = (await readdir(POSTS_DIR)).filter((f) => /\.(adoc|md)$/.test(f));
    const posts = await Promise.all(
      files.map(async (f) => parsePost(f, await readFile(path.join(POSTS_DIR, f), 'utf8'))),
    );
    const slugs = new Set();
    for (const p of posts) {
      if (slugs.has(p.slug)) throw new Error(`Two posts share the slug "${p.slug}"`);
      slugs.add(p.slug);
      if (p.legacyId && slugs.has(`legacy:${p.legacyId}`)) throw new Error(`Two posts share legacyId "${p.legacyId}"`);
      if (p.legacyId) slugs.add(`legacy:${p.legacyId}`);
    }
    return posts.sort((a, b) => b.date - a.date);
  })();
  const all = await cache;
  return includeDrafts ? all : all.filter((p) => !p.draft);
}

export function formatDate(d) {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
