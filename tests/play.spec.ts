import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createGame, play } from '../src/game.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test('the board guide and Finances show the same four labelled totals without scrolling', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByText('Play solo').click()
  await button(page, 'Start game').click()
  await button(page, 'How are these numbers calculated?').click()
  for (const guide of [true, false]) {
    const sheet = page.locator('.worksheet')
    for (const [heading, value] of Object.entries({
      Income: '$5,400',
      Expenses: '$3,330',
      Assets: '$3,700',
      Liabilities: '$14,000',
    })) {
      const section = sheet.getByRole('region', { name: heading, exact: true })
      await expect(section.getByRole('heading', { name: heading, exact: true })).toBeInViewport()
      await expect(section.locator('.account-total b')).toHaveText(value)
    }
    await expect(page.locator('body')).not.toContainText(/holdings at cost/i)
    if (guide) {
      await button(page, 'Done').click()
      await button(page, 'Finances').click()
    }
  }
  const details = button(page, 'Show assets and liabilities')
  if (await details.isVisible()) await details.click()
  await expect(page.getByText('Student loan', { exact: true })).toBeVisible()
  await expect(page.getByText('Vehicle loan', { exact: true })).toBeVisible()
})
test('solo game reconciles bank interest, persists and resumes mid-turn', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Play solo').click()
  await button(page, 'Start game').click()
  await button(page, 'Bank').click()
  await button(page, 'Review loan · $500').click()
  await button(page, 'Borrow $500').click()
  await expect(page.getByText('$4,200')).toBeVisible()
  await button(page, 'Finances').click()
  await expect(page.getByText('$2,045', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Balance sheet' })).toBeVisible()
  await expect(page.locator('.expenses .posted')).toContainText('Bank credit interest')
  await expect(page.locator('.liabilities .posted')).toContainText('Bank credit')
  await button(page, 'Board').click()
  await button(page, 'Roll dice').click()
  await expect(button(page, 'End turn')).toBeVisible()
  await page.reload()
  await button(page, 'Resume local game').click()
  await button(page, 'End turn').click()
  await expect(page.getByText(/Turn 2 ·/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('a deal preview is reversible, separates debt from price and confirms a sale', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  const draws = [0, 5, 0]
  const rolled = play(g, { type: 'roll' }, () => draws.shift()!)
  await page.goto('/')
  await page.evaluate((game) => localStorage.setItem('bay.local.v1', JSON.stringify(game)), rolled)
  await page.reload()
  await button(page, 'Resume local game').click()
  const preview = page.getByRole('dialog')
  const flat = page.getByRole('button', { name: /Garden flat/ })
  await flat.click()
  await expect(preview.getByText('$7,700', { exact: true })).toBeVisible()
  await preview.getByText('What if income falls?').click()
  await button(page, '−100%').click()
  await expect(preview.getByText('You would pay the difference', { exact: false })).toBeVisible()
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await button(page, 'Back').click()
  await expect(preview).not.toBeVisible()
  await expect(page.locator('.cash b')).toHaveText('$3,700')
  await page.getByRole('button', { name: /Market hall/ }).click()
  await expect(preview.getByText(/smallest available loan is \$3,000/)).toBeVisible()
  await button(page, 'Visit bank').click()
  await expect(button(page, 'Review loan · $3,000')).toBeVisible()
  await button(page, 'Board').click()
  await flat.click()
  await preview.getByText('What changes on my statements?').click()
  await expect(preview.locator('.entry-preview')).toContainText('Garden flat mortgage')
  await button(page, 'Buy for $2,700').click()
  await expect(page.getByText('$1,000')).toBeVisible()
  await page.getByText('View statement changes').click()
  for (const label of ['Show income and expenses', 'Show assets and liabilities']) {
    if (await button(page, label).isVisible()) await button(page, label).click()
  }
  await expect(page.locator('.income .posted')).toBeVisible()
  await expect(page.locator('.liabilities .posted')).toBeVisible()
  await expect(page.locator('.income .posted')).toContainText('Garden flat rent')
  await expect(page.locator('.expenses .posted')).toContainText('Garden flat interest')
  await expect(page.locator('.assets .posted').filter({ hasText: 'Garden flat' })).toContainText(
    '$7,700',
  )
  await expect(page.locator('.liabilities .posted')).toContainText('$5,000')
  await expect(page.locator('.book-result').first()).toContainText('$2,400')
  await expect(page.locator('.book-result').last()).toContainText('No change')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('switch', { name: 'Highlights' }).click()
  await expect(page.locator('.posted')).toHaveCount(0)
  await page.getByRole('switch', { name: 'Highlights' }).click()
  await button(page, 'Review sale').click()
  await button(page, 'Sell for $2,700').click()
  await expect(page.locator('.cash b')).toHaveText('$3,700')
  await expect(page.locator('.posting')).toContainText('Sold Garden flat')
  await expect(page.locator('.liabilities .posted')).toContainText('Was $5,000')
  await expect(page.locator('.income .posted strong')).toHaveText('$0')
  await expect(page.locator('.book-result').first()).toContainText('$2,070')
})
test('a payday and a one-time bill show the roll net separately from regular income', async ({
  page,
}) => {
  const start = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  start.players[0].position = 19
  const rolled = play(start, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  await page.goto('/')
  await page.evaluate((game) => localStorage.setItem('bay.local.v1', JSON.stringify(game)), rolled)
  await page.reload()
  await button(page, 'Resume local game').click()
  await expect(page.locator('.landing-label')).toHaveText('Rolled 3 · Life')
  await expect(page.locator('.roll-heading')).toContainText('+$1,220 cash')
  await expect(page.locator('.receipt')).toContainText('Repair the roof')
  await page.getByText('See what changed').click()
  await button(page, 'View statements').click()
  await expect(page.locator('.assets .posted strong')).toHaveText('$4,920')
  await expect(page.locator('.expenses .posted')).toHaveCount(0)
  await expect(page.locator('.book-result').first()).toContainText('No change')
})
test('local players hand off the device', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Pass & play').click()
  await button(page, 'Next player').click()
  await button(page, 'Start game').click()
  await button(page, 'Roll dice').click()
  await button(page, 'End turn').click()
  await expect(page.getByText('Pass to Player 2')).toBeVisible()
  await button(page, 'I’m ready').click()
  await expect(button(page, 'Roll dice')).toBeEnabled()
})
test('bot moves without player input', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Play solo').click()
  await page.getByRole('switch').click()
  await button(page, 'Start game').click()
  await button(page, 'Roll dice').click()
  await button(page, 'End turn').click()
  await expect(page.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 10000 })
})
test('private room: two devices, host starts, guest refreshes and takes a turn', async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage()
  await page.goto('/')
  await page.getByText('Play online').click()
  await page.getByLabel('Your name').fill('Eva')
  await page.locator('form .primary').click()
  const code = (await page.locator('.code').innerText()).slice(0, 8)
  await guest.goto('/')
  await guest.getByText('Play online').click()
  await button(guest, 'Join room').click()
  await guest.getByLabel('Your name').fill('Lee')
  await guest.getByLabel('Room code').fill(code)
  await guest.locator('form .primary').click()
  await button(page, 'Start game').click()
  await expect(guest.getByText('Eva’s turn')).toBeVisible({ timeout: 8000 })
  await button(page, 'Roll dice').click()
  await button(page, 'End turn').click()
  await guest.reload()
  await button(guest, `Rejoin ${code}`).click()
  await button(guest, 'Roll dice').click()
  await button(guest, 'End turn').click()
  await expect(page.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 8000 })
  await guest.close()
})
