import { defineConfig, defineWorker } from '@cloudflare/config';

export default defineConfig({
  worker: defineWorker({
    name: 'mockstage',
    compatibilityDate: '2026-12-14',
    assets: {
      notFoundHandling: 'single-page-application',
    },
    observability: {
      enabled: true,
    },
  }),
});
