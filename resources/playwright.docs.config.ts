import { defineConfig } from '@playwright/test';

import acceptance from './playwright.config';

// Takes the screenshots of docs/tutorial.md (acceptance/docs/tutorial.ts) and
// the preview in the README (acceptance/docs/preview.ts).
// `localhost` instead of 127.0.0.1: Plone serves the latter without a theme.
export default defineConfig({
  ...acceptance,
  testDir: 'acceptance/docs',
  testMatch: ['tutorial.ts', 'preview.ts'],
  retries: 0,
  timeout: 240_000,
  use: {
    ...acceptance.use,
    baseURL: 'http://localhost:55001/plone/',
    locale: 'en-US',
    viewport: { width: 1280, height: 720 },
  },
  projects: [{ name: 'chromium' }],
});
