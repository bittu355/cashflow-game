import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4175', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'phone',
      use: {
        browserName: 'webkit',
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        isMobile: true,
      },
    },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1366, height: 810 } } },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4175',
    env: { PORT: '4175', ROOM_DB: ':memory:' },
  },
})
