import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium, webkit } from '@playwright/test'

// Only an explicit remote target may create a real (private, expiring) test table.
const target = process.argv[2] ?? 'local'
assert.ok(['local', 'staging', 'prepare', 'live'].includes(target), 'Expected local, staging, prepare or live')
const host = target === 'staging' ? 'capital-bay-staging' : 'capital-bay'
const site = target === 'local' ? 'http://127.0.0.1:14175' : `https://${host}.azhrr-khan-3557440.workers.dev`
const health = await fetch(`${site}/health`, { redirect: 'error', signal: AbortSignal.timeout(15000) })
assert.equal(health.status, 200)
assert.equal((await health.json()).status, 'ok')
assert.equal(health.headers.get('cache-control'), 'no-store')
if (target !== 'local') {
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).slice(0, 12)
  assert.equal(health.headers.get('x-capital-bay-release'), `${sha}-${target}`, 'Check the published version')
}

const browsers = []
const button = (page, name) => page.getByRole('button', { name, exact: true })
let step = 'opening the web app'
try {
  browsers.push(await chromium.launch())
  browsers.push(await webkit.launch())
  const ana = await browsers[0].newPage()
  const ben = await browsers[1].newPage({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })
  const pages = [ana, ben]
  const errors = []
  for (const page of pages) {
    page.setDefaultTimeout(15000)
    page.on('pageerror', () => errors.push('runtime'))
    await page.exposeFunction('reportPolicyViolation', () => errors.push('CSP'))
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', () => window.reportPolicyViolation())
    })
    const response = await page.goto(site)
    assert.equal(response.status(), 200)
    assert.ok(response.headers()['content-security-policy'])
    await page.getByRole('button', { name: /^Play online/ }).click()
  }
  step = 'creating and joining a private table'
  await ana.getByLabel('Your name').fill('Ana')
  await ana.locator('form .primary').click()
  const code = (await ana.locator('.code').innerText()).trim()
  const live = target !== 'prepare'
  assert.equal(code.startsWith('1'), live)
  await button(ben, 'Join room').click()
  await ben.getByLabel('Your name').fill('Ben')
  await ben.getByLabel('Room code').fill(code)
  await ben.locator('form .primary').click()
  await ana.locator('.lobby-player').nth(1).waitFor()
  const listing = await ana.request.get(`${site}/api/open`)
  assert.equal(listing.status(), 200)
  assert.ok(!(await listing.json()).some(row => row.code === code))
  if (live) {
    step = 'confirming live delivery and quick replies'
    for (const page of pages) {
      await button(page, 'Table chat').click()
      await page.locator('.chat-head').getByText(/^Live/).waitFor()
      await button(page, 'Ready to play!').waitFor()
      assert.equal(await page.locator('.chat-compose input, .chat-compose details').count(), 0)
    }
    await button(ana, 'One moment').click()
    await ben.getByRole('log').getByText('One moment').waitFor()
    await button(ben, 'Thanks!').click()
    await ana.getByRole('log').getByText('Thanks!').waitFor()
    for (const page of pages) await button(page, 'Close chat').click()
  }
  step = 'synchronising a turn and restoring the other seat'
  await button(ana, 'Start game').click()
  for (const page of pages) await button(page, 'Go to board').click()
  const [roller, peer] = await button(ana, 'Roll dice').isVisible() ? [ana, ben] : [ben, ana]
  await button(roller, 'Roll dice').click()
  const title = await roller.locator('.postcard h3').innerText()
  assert.equal(await peer.locator('.postcard h3').innerText(), title)
  await peer.reload()
  await button(peer, `Rejoin ${code}`).click()
  assert.equal(await peer.locator('.postcard h3').innerText(), title)
  if (live) {
    await peer.getByRole('button', { name: /^Table chat/ }).click()
    await peer.getByRole('log').getByText('Thanks!').waitFor()
  }
  assert.deepEqual(errors, [])
  console.log(`${target}: ${live ? 'live chat' : 'standard table'}, shared roll and rejoin passed on Chromium and WebKit.`)
} catch (error) {
  if (target === 'local') throw error
  // Browser traces and locator errors can contain a private invitation.
  throw Error(`Web check failed while ${step}. Stop the rollout and inspect the table locally.`)
} finally {
  await Promise.all(browsers.map(browser => browser.close()))
}
