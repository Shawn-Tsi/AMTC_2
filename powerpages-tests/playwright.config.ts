
import { defineConfig } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  testDir: './tests',

  fullyParallel: false,
  workers: 1,

  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],

  use: {
    baseURL: process.env.M365_PAGE_URL,
    headless: false,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },

  projects: [
    {
      // First, authenticate with Microsoft 365
      name: 'setup',
      testMatch: '**/auth.setup.ts',
      use: {
        browserName: 'chromium',
        channel: 'msedge',
        storageState: '.auth-state.json'
      }
    },
    {
      // Other tests reuse the saved authentication state
      name: 'msedge',
      dependencies: ['setup'],
      use: {
        browserName: 'chromium',
        channel: 'msedge',
        storageState: '.auth-state.json'
      }
    }
  ]
});
