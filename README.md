# tikho.me

Personal blog: platform engineering, Kubernetes, AWS. Live at https://tikho.me.

A static site built with [Astro](https://astro.build) and hosted on GitHub Pages.
Posts are AsciiDoc or Markdown files, rendered to plain HTML at build time, so
pages load fast and search engines see the full content. Comments use
[Giscus](https://giscus.app) (GitHub Discussions). DNS stays in Route 53.

## Write a post

```bash
npm run new -- "My post title"          # Markdown
npm run new -- "My post title" --adoc   # AsciiDoc
```

This creates `src/content/posts/<slug>.md` with `draft: true`. The file name is the
URL: `https://tikho.me/posts/<slug>/`. Front matter:

```yaml
---
title: "Post title"                 # required
description: "One or two sentences." # required: search results, link previews, post list
date: 2026-12-13                    # required
updated: 2027-01-05                 # optional, shows "Updated …" and feeds the sitemap
tags: ["Kubernetes", "AWS"]
authors: ["Anatoli Tsikhamirau"]    # optional, defaults to Anatoli; co-authors are listed in src/site.mjs
pinned: true                        # optional, shows under "Featured" on the home page
image: /og/my-post.png              # optional, 1200×630 social preview image
draft: true                         # visible in `npm run dev` only; remove to publish
---
```

Images and diagrams go in `public/diagrams/<slug>/` and are referenced as
`image::diagrams/<slug>/file.svg[Alt text]` (AsciiDoc) or
`![Alt text](/diagrams/<slug>/file.svg)` (Markdown).

Preview while writing:

```bash
npm install
npm run dev        # http://localhost:4321, drafts included
```

Publish: remove `draft: true`, commit, push to `main`. GitHub Actions builds, checks
and deploys in about a minute.

## Commands

| Command          | What it does                                                     |
| ---------------- | ---------------------------------------------------------------- |
| `npm run dev`    | Local dev server with live reload, drafts shown                  |
| `npm run build`  | Build the site into `dist/`                                      |
| `npm run check`  | Check `dist/`: titles, descriptions, canonicals, JSON-LD, sitemap, links |
| `npm run preview`| Serve `dist/` locally                                            |
| `npm run new`    | Create a new draft post                                          |

## Structure

```
src/
  content/posts/     posts (.adoc / .md) with YAML front matter
  lib/posts.mjs      loads posts, renders AsciiDoc/Markdown, highlights code (Shiki)
  pages/             routes: home, post, about, rss.xml, sitemap.xml, robots.txt, old-URL redirects
  layouts/Base.astro <head> with all SEO/social tags, header, footer
  components/        Giscus comments
  styles/global.css  all styles, light + dark
  site.mjs           site name, author, co-authors, Giscus settings
public/              static files: diagrams, avatar, favicon, og-image.png, CNAME
tests/               post-build checks
```

## SEO

Every page ships complete HTML with a title, description, canonical URL, Open Graph and
Twitter tags, and JSON-LD (`BlogPosting`, `BreadcrumbList`, `ProfilePage`).
`/sitemap.xml`, `/robots.txt` and `/rss.xml` are generated from the posts. Old URLs
(`/posts/<n>.html`, `/about.html`, `/#post-<n>`) redirect to the new ones.

## License

MIT, see [LICENSE](LICENSE).
