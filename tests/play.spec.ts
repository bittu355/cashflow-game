import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createGame, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { large, small } from '../src/listings.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const activate = (target: Locator) =>
  test.info().project.use.hasTouch ? target.tap() : target.click()
const press = (page: Page, name: string) => activate(button(page, name))

async function resume(page: Page, state: Game) {
  await page.goto('/')
  await page.evaluate((game) => localStorage.setItem('bay.local.v1', JSON.stringify(game)), state)
  await page.reload()
  await press(page, 'Resume local game')
}
test('the board guide and Finances show the same four labelled totals without scrolling', async ({
  page,
}) => {
  await page.goto('/')
  await activate(page.getByText('Play solo'))
  await press(page, 'Start game')
  await press(page, 'How are these numbers calculated?')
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
      await press(page, 'Done')
      await press(page, 'Finances')
    }
  }
  const details = button(page, 'Show assets and liabilities')
  if (await details.isVisible()) await activate(details)
  await expect(page.getByText('Student loan', { exact: true })).toBeVisible()
  await expect(page.getByText('Vehicle loan', { exact: true })).toBeVisible()
})
test('solo game reconciles bank interest, persists and resumes mid-turn', async ({ page }) => {
  await page.goto('/')
  await activate(page.getByText('Play solo'))
  await press(page, 'Start game')
  await press(page, 'Bank')
  await press(page, 'Review loan · $500')
  await press(page, 'Borrow $500')
  await expect(page.getByText('$4,200')).toBeVisible()
  await press(page, 'Finances')
  await expect(page.getByText('$2,045', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Balance sheet' })).toBeVisible()
  await expect(page.locator('.expenses .posted')).toContainText('Bank credit interest')
  await expect(page.locator('.liabilities .posted')).toContainText('Bank credit')
  await press(page, 'Board')
  await press(page, 'Roll dice')
  await expect(button(page, 'End turn')).toBeVisible()
  await page.reload()
  await press(page, 'Resume local game')
  await press(page, 'End turn')
  await expect(page.getByText(/Turn 2 ·/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('a deal preview is reversible, separates debt from price and confirms a sale', async ({
  page,
}) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  const draws = [0, 5, 0, 0]
  const rolled = play(g, { type: 'roll' }, () => draws.shift()!)
  await resume(page, rolled)
  const preview = page.getByRole('dialog')
  const flat = page.getByRole('button', { name: /Garden flat/ })
  await activate(flat)
  await expect(preview.getByText('$7,700', { exact: true })).toBeVisible()
  await activate(preview.getByText('What if income falls?'))
  await press(page, '−100%')
  await expect(preview.getByText('You would pay the difference', { exact: false })).toBeVisible()
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await press(page, 'Back')
  await expect(preview).not.toBeVisible()
  await expect(page.locator('.cash b')).toHaveText('$3,700')
  await activate(page.getByRole('button', { name: /Market hall/ }))
  await expect(preview.getByText(/smallest available loan is \$3,000/)).toBeVisible()
  await press(page, 'Visit bank')
  await expect(button(page, 'Review loan · $3,000')).toBeVisible()
  await press(page, 'Board')
  await activate(flat)
  await activate(preview.getByText('What changes on my statements?'))
  await expect(preview.locator('.entry-preview')).toContainText('Garden flat mortgage')
  await press(page, 'Buy · $2,700 down')
  await expect(page.getByText('$1,000')).toBeVisible()
  await activate(page.getByText('View statement changes'))
  for (const label of ['Show income and expenses', 'Show assets and liabilities']) {
    if (await button(page, label).isVisible()) await press(page, label)
  }
  await expect(page.locator('.income .posted')).toBeVisible()
  await expect(page.locator('.liabilities .posted')).toBeVisible()
  await expect(page.locator('.income .posted')).toContainText('Garden flat rent')
  await expect(page.locator('.expenses .posted')).toContainText('Garden flat interest')
  await expect(page.locator('.assets .posted').filter({ hasText: 'Garden flat' })).toContainText(
    '$7,700',
  )
  await expect(page.locator('.liabilities .posted')).toContainText('$5,000')
  await expect(page.locator('.book-result').first()).toContainText('$2,265')
  await expect(page.locator('.book-result').last()).toContainText('No change')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await activate(page.getByRole('switch', { name: 'Highlights' }))
  await expect(page.locator('.posted')).toHaveCount(0)
  await activate(page.getByRole('switch', { name: 'Highlights' }))
  await press(page, 'Review sale')
  await expect(preview.getByText('Closing costs (2%)')).toBeVisible()
  await press(page, 'Sell · receive $2,546')
  await expect(page.locator('.cash b')).toHaveText('$3,546')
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
  await resume(page, rolled)
  await expect(page.locator('.landing-label')).toHaveText('Rolled 3 · Life')
  await expect(page.locator('.roll-heading')).toContainText('+$1,220 cash')
  await expect(page.locator('.receipt')).toContainText('Repair the roof')
  await activate(page.getByText('See what changed'))
  await press(page, 'View statements')
  await expect(page.locator('.assets .posted strong')).toHaveText('$4,920')
  await expect(page.locator('.expenses .posted')).toHaveCount(0)
  await expect(page.locator('.book-result').first()).toContainText('No change')
})
test('an illustrated buyer story survives a refresh and a counteroffer does not sell automatically', async ({
  page,
}) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].assets.push(small[5])
  g.players[0].position = 5
  await resume(
    page,
    play(g, { type: 'roll' }, () => 0),
  )
  const card = page.getByRole('article', { name: 'Landing story' })
  await expect(card).toContainText('Rae, the tenant')
  await expect(card).toContainText('tomatoes')
  await expect(page.locator('.bid-sheet .sale-gain')).toHaveText('$299')
  await expect
    .poll(() => card.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await press(page, 'Negotiate')
  await expect(page.getByRole('dialog')).toContainText('50% · They leave')
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await press(page, 'Make counteroffer')
  await expect(page.locator('.cash b')).toHaveText('$3,700')
  await page.reload()
  await press(page, 'Resume local game')
  await expect(page.getByText(/Counteroffer accepted/)).toBeVisible()
  await expect(button(page, 'Negotiate')).toHaveCount(0)
  await press(page, 'Review sale')
  await expect(page.getByRole('dialog')).toContainText('$8,778')
  await press(page, 'Sell · receive $3,602')
  await expect(page.locator('.cash b')).toHaveText('$7,302')
  await expect(page.getByText(/basket of tomatoes/)).toBeVisible()
  await press(page, 'End turn')
  await press(page, 'History')
  await expect(page.getByText(/Sold Garden flat to Rae/)).toContainText('Gain $902')
})
test('a premium can still mean a loss and a withdrawn bid restores the market price', async ({
  page,
}) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.market = 86
  g.players[0].assets.push({ ...small[5], boughtAt: 100 })
  g.players[0].position = 5
  if (test.info().project.use.hasTouch) await page.setViewportSize({ width: 320, height: 640 })
  await resume(
    page,
    play(g, { type: 'roll' }, () => 0),
  )
  const bid = page.locator('.bid-sheet')
  await expect(bid).toContainText('6% above market')
  await expect(bid.locator('.sale-loss')).toHaveText('-$821')
  await press(page, 'Negotiate')
  await page.evaluate(() => {
    Math.random = () => 0.9
  })
  await press(page, 'Make counteroffer')
  await expect(page.getByText(/buyer walked away/)).toBeVisible()
  await expect(bid.locator('.sale-loss')).toHaveText('-$1,210')
  await press(page, 'Review sale')
  const review = page.getByRole('dialog')
  await expect(review).not.toContainText('Rae, the tenant')
  await expect(review.getByRole('button', { name: 'Close details' }).locator('svg')).toBeVisible()
  expect(await review.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await press(page, 'Sell · receive $1,490')
  await expect(page.locator('.cash b')).toHaveText('$5,190')
  await expect(page.getByText(/sold at the regular market price/)).toBeVisible()
})
test('a risk explains the exposure and protecting it only spends cash once', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].assets.push(small[5])
  g.players[0].position = 8
  await resume(
    page,
    play(g, { type: 'roll' }, () => 0),
  )
  await expect(page.getByText('Water in the basements')).toBeVisible()
  await expect(page.locator('.risk-choice')).toContainText('50% chance of losing $148')
  await press(page, 'Protect income · $74')
  await expect(page.getByRole('dialog')).toContainText('$2,117')
  await press(page, 'Pay $74')
  await expect(page.locator('.cash b')).toHaveText('$3,626')
  await expect(page.locator('.progress-report')).toContainText('$2,265')
  await expect(page.locator('.postcard')).toHaveCount(0)
})
test('cross into the Club, play its own route, earn payouts and pay for a dream', async ({
  page,
}) => {
  const g = createGame([{ name: 'Sam', job: 0, dream: 0 }])
  Object.assign(g.players[0], { cash: 45000, position: 9, assets: large, coveredPaydays: 1 })
  await resume(page, g)
  await expect(page.locator('.tile')).toHaveCount(20)
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await press(page, 'Roll on board')
  await expect(page.getByText(/End your turn now to enter/)).toBeVisible()
  await press(page, 'End turn')
  await expect(page.getByRole('group', { name: 'Harbor Club board' }).locator('.tile')).toHaveCount(
    16,
  )
  await expect(page.locator('.crossing')).toContainText(/salary and its tax stop/i)
  await activate(page.getByText('View statement changes'))
  if (await button(page, 'Show income and expenses').isVisible())
    await press(page, 'Show income and expenses')
  await expect(page.locator('.income .posted')).toContainText('Salary$0')
  await press(page, 'Board')
  await press(page, 'Roll on board')
  await expect(page.getByText('A wind farm changes hands')).toBeVisible()
  await activate(page.getByRole('button', { name: /Offshore wind farm/ }))
  await press(page, 'Buy for $11,500')
  await press(page, 'Review dream · $24,000')
  await expect(button(page, 'Fund dream')).toHaveCount(0)
  await press(page, 'Done')
  // Six spaces from the first venture reach the last stop before the second payout.
  await page.evaluate(() => {
    Math.random = () => 0.999
  })
  await press(page, 'Roll dice')
  await press(page, 'End turn')
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await press(page, 'Roll dice')
  await expect(page.locator('.roll-heading')).toContainText('Payout')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await press(page, 'Fund dream · $24,000')
  await press(page, 'Fund dream')
  await expect(page.getByRole('heading', { name: 'Sam wins!' })).toBeVisible()
  await expect(page.getByText(/ropes come off/)).toBeVisible()
})
test('local players hand off the device', async ({ page }) => {
  await page.goto('/')
  await activate(page.getByText('Pass & play'))
  await press(page, 'Next player')
  await press(page, 'Start game')
  await press(page, 'Roll dice')
  await press(page, 'End turn')
  await expect(page.getByText('Pass to Player 2')).toBeVisible()
  await press(page, 'I’m ready')
  await expect(button(page, 'Roll dice')).toBeEnabled()
})
test('bot moves without player input', async ({ page }) => {
  await page.goto('/')
  await activate(page.getByText('Play solo'))
  await activate(page.getByRole('switch'))
  await press(page, 'Start game')
  await press(page, 'Roll dice')
  await press(page, 'End turn')
  await expect(page.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 10000 })
})
test('private room: two devices, host starts, guest refreshes and takes a turn', async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage({ hasTouch: test.info().project.use.hasTouch })
  await page.goto('/')
  await activate(page.getByText('Play online'))
  await page.getByLabel('Your name').fill('Eva')
  await activate(page.locator('form .primary'))
  const code = (await page.locator('.code').innerText()).slice(0, 8)
  await guest.goto('/')
  await activate(guest.getByText('Play online'))
  await press(guest, 'Join room')
  await guest.getByLabel('Your name').fill('Lee')
  await guest.getByLabel('Room code').fill(code)
  await activate(guest.locator('form .primary'))
  await press(page, 'Start game')
  await expect(guest.getByText('Eva’s turn')).toBeVisible({ timeout: 8000 })
  await press(page, 'Roll dice')
  const headline = await page.locator('.postcard h3').innerText()
  await expect(guest.locator('.postcard h3')).toHaveText(headline, { timeout: 8000 })
  await press(page, 'End turn')
  await guest.reload()
  await press(guest, `Rejoin ${code}`)
  await press(guest, 'Roll dice')
  await press(guest, 'End turn')
  await expect(page.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 8000 })
  await guest.close()
})
