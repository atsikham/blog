# tikho.me

Personal blog about platform engineering, Kubernetes and AWS. Live at https://tikho.me.

## Add a new article

1. **Create it**

   ```bash
   npm install                       # first time only
   npm run new -- "My article title"
   ```

   This creates `src/content/posts/my-article-title.md`, a draft with today's date.

2. **Write it.** Fill in `description` and `tags` at the top, then write the article
   below in Markdown. To see it live while you write:

   ```bash
   npm run dev                       # open http://localhost:4321
   ```

3. **Publish it.** Delete the `draft: true` line, then commit and push to `main`:

   ```bash
   git add src/content/posts && git commit -m "Add: My article title" && git push
   ```

   About a minute later it is live at `https://tikho.me/posts/my-article-title/`,
   and it is added to the home page, sitemap and RSS feed.

That's the whole process. Everything below is optional.

### No terminal? Use GitHub

On github.com, open `src/content/posts/`, click **Add file → Create new file**, name it
`my-article-title.md` (the name becomes the URL), and paste:

````markdown
---
title: "My article title"
description: "One or two sentences. Shown in Google results and link previews."
date: 2026-12-13
tags: ["Kubernetes", "AWS"]
---

Your article starts here.

## A section

Text, **bold**, `code`, [links](https://example.com).

```bash
kubectl get pods
```
````

Click **Commit changes** to `main` and it goes live.

### Front matter fields

| Field         | Required | What it does                                                         |
| ------------- | -------- | -------------------------------------------------------------------- |
| `title`       | yes      | Page title and headline                                              |
| `description` | yes      | 1–2 sentences for Google results, link previews and the post list    |
| `date`        | yes      | Publish date, `YYYY-MM-DD`                                           |
| `tags`        | no       | List of topics, e.g. `["Kubernetes", "AWS"]`                         |
| `draft`       | no       | `true` hides the post from the live site (it still shows in `npm run dev`) |
| `updated`     | no       | Date of a significant update; shown on the post                      |
| `pinned`      | no       | `true` shows the post under "Featured" on the home page              |
| `authors`     | no       | Defaults to Anatoli; co-authors are listed in `src/site.mjs`         |
| `image`       | no       | Custom 1200×630 social preview image, e.g. `/og/my-post.png`         |

### Images and diagrams

Put files in `public/diagrams/<article-name>/` and reference them from the article:

```markdown
![Architecture overview](/diagrams/my-article-title/architecture.svg)
```

Or write a [Mermaid](https://mermaid.js.org/) diagram in the article. It becomes an SVG when the site is built:

````markdown
```mermaid
flowchart LR
  A["Pod"] --> B["Service"]
```
````

### AsciiDoc instead of Markdown

`npm run new -- "My article title" --adoc` creates an `.adoc` file instead. Images:
`image::diagrams/my-article-title/architecture.svg[Architecture overview]`.

### If the publish fails

Each push runs a build and checks. If something is wrong (a missing `description`,
a broken link or image path), the deploy stops and the site stays as it was. The
error is shown in the repo's **Actions** tab. Run `npm run build && npm run check`
locally to see the same error.

## How the site works

A static site built with [Astro](https://astro.build) and hosted on GitHub Pages.
Articles are rendered to plain HTML at build time, so pages load fast and search
engines see the full content. Comments use [Giscus](https://giscus.app) (GitHub
Discussions). DNS stays in Route 53.

| Command           | What it does                                                         |
| ----------------- | -------------------------------------------------------------------- |
| `npm run new`     | Create a new draft article                                           |
| `npm run dev`     | Local site with live reload, drafts included                         |
| `npm run build`   | Build the site into `dist/`                                          |
| `npm run check`   | Check `dist/`: titles, descriptions, canonicals, JSON-LD, sitemap, links |
| `npm run preview` | Serve `dist/` locally                                                |

```
src/
  content/posts/     articles (.md / .adoc)
  lib/posts.mjs      loads articles, renders Markdown/AsciiDoc, highlights code
  pages/             routes: home, article, about, rss.xml, sitemap.xml, robots.txt, old-URL redirects
  layouts/Base.astro <head> with SEO/social tags, header, footer
  components/        Giscus comments
  styles/global.css  all styles, light + dark
  site.mjs           site name, author, co-authors, Giscus and GoatCounter settings
public/              static files: diagrams, avatar, favicon, og-image.png, CNAME
tests/               post-build checks
```

Every page ships a title, description, canonical URL, Open Graph/Twitter tags and
JSON-LD. `/sitemap.xml`, `/robots.txt` and `/rss.xml` are generated automatically.
Old URLs (`/posts/<n>.html`, `/about.html`, `/#post-<n>`) redirect to the new ones.

## License

MIT, see [LICENSE](LICENSE).
