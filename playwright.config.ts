import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const cloud = process.env.CLOUD_TEST === '1'
const baseURL = `http://127.0.0.1:${cloud ? 14176 : 4175}`
// An isolated local pilot only. Neither the Vite build nor the preview gets reviewer access.
if (cloud && !process.env.TEST_WORKER_INDEX) process.env.TEST_REVIEWER = randomUUID()

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  testIgnore: cloud ? [] : ['**/live.spec.ts'],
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
    command: cloud ? 'npm run integration:cloud' : 'npm start',
    url: `${baseURL}/health`,
    env: { PORT: '4175', ROOM_DB: ':memory:' },
  },
})
