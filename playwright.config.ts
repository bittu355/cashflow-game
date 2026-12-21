import { defineConfig } from '@playwright/test'

const cloud = process.env.CLOUD_TEST === '1'
const baseURL = `http://127.0.0.1:${cloud ? 14175 : 4175}`

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL, screenshot: 'only-on-failure' },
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
    command: cloud ? 'npm run preview:cloud' : 'npm start',
    url: `${baseURL}/health`,
    env: { PORT: '4175', ROOM_DB: ':memory:' },
  },
})
