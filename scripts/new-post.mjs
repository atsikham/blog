// Usage: npm run new -- "My post title" [--adoc]
import { writeFile, access } from 'node:fs/promises';
import { slugify } from '../src/lib/posts.mjs';

const args = process.argv.slice(2);
const adoc = args.includes('--adoc');
const title = args.filter((a) => a !== '--adoc').join(' ').trim();
if (!title) {
  console.error('Usage: npm run new -- "My post title" [--adoc]');
  process.exit(1);
}

const slug = slugify(title);
const file = `src/content/posts/${slug}.${adoc ? 'adoc' : 'md'}`;
if (await access(file).then(() => true, () => false)) {
  console.error(`${file} already exists`);
  process.exit(1);
}

const today = new Date().toLocaleDateString('sv-SE'); // local date, YYYY-MM-DD
const body = adoc
  ? '== First section\n\nWrite here.\n\n[source,bash]\n----\necho hello\n----\n'
  : '## First section\n\nWrite here.\n\n```bash\necho hello\n```\n';

await writeFile(
  file,
  `---
title: ${JSON.stringify(title)}
description: "TODO: one or two sentences for Google results and link previews."
date: ${today}
tags: []
draft: true
---

${body}`,
);
console.log(`
Created ${file}

Next:
  1. Write: fill in description and tags, then the article. Preview with: npm run dev
  2. Publish: delete the "draft: true" line, then
       git add src/content/posts && git commit -m "Add: ${title.replace(/"/g, '')}" && git push

It will be live at https://tikho.me/posts/${slug}/ about a minute after the push.`);
