import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://tikho.me',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
