import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { createGame, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { large, small } from '../src/listings.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const activate = (target: Locator) =>
  test.info().project.use.hasTouch ? target.tap() : target.click()
const press = (page: Page, name: string) => activate(button(page, name))
const first = () => 0

async function fixedRolls(page: Page, value = 0) {
  await page.evaluate((n) => { Math.random = () => n }, value)
}

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => {
    const areas = document.querySelectorAll('html, .panel-body, .worksheet, dialog[open], .review-body')
    return Array.from(areas).filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName)
  })).toEqual([])
}

async function startSolo(page: Page) {
  await page.goto('/')
  await activate(page.getByText('Play solo'))
  await activate(page.getByText('Game options'))
  await page.getByRole('combobox', { name: 'Profession' }).selectOption('0')
  await press(page, 'Start game')
  await expect(page.getByRole('region', { name: 'Profession card' })).toContainText('Architect')
  await expect(page.locator('.opening-cash')).toContainText('$3,730')
  await press(page, 'Go to board')
}

async function resume(page: Page, state: Game) {
  await page.goto('/')
  await page.evaluate((game) => localStorage.setItem('bay.exchange.local.v1', JSON.stringify(game)), state)
  await page.reload()
  await press(page, 'Resume local game')
}

test('the board guide and Finances show the same four labelled totals without scrolling', async ({
  page,
}) => {
  await startSolo(page)
  await press(page, 'How are these numbers calculated?')
  for (const guide of [true, false]) {
    const sheet = page.locator('.worksheet')
    for (const [heading, value] of Object.entries({
      Income: '$5,400',
      Expenses: '$3,770',
      Assets: '$69,730',
      Liabilities: '$76,500',
    })) {
      const section = sheet.getByRole('region', { name: heading, exact: true })
      await expect(section.getByRole('heading', { name: heading, exact: true })).toBeInViewport()
      await expect(section.locator('.account-total b')).toHaveText(value)
    }
    await expect(page.locator('body')).not.toContainText(/holdings at cost/i)
    await checkWidth(page)
    if (guide) {
      await press(page, 'Done')
      await press(page, 'Finances')
    }
  }
  const details = button(page, 'Show assets and liabilities')
  if (await details.isVisible()) await activate(details)
  await expect(page.getByText('Student loan', { exact: true })).toBeVisible()
  await expect(page.getByText('Vehicle loan', { exact: true })).toBeVisible()
  await expect(page.getByText('Home mortgage', { exact: true })).toBeVisible()
})
test('solo game reconciles bank interest, persists and resumes mid-turn', async ({ page }) => {
  await startSolo(page)
  await fixedRolls(page)
  await press(page, 'Bank')
  await press(page, 'Review loan · $500')
  await press(page, 'Borrow $500')
  await expect(page.locator('.cash b')).toHaveText('$4,230')
  await press(page, 'Finances')
  await expect(page.locator('.book-result').first()).toContainText('$1,590')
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
  await checkWidth(page)
})

test('the installed shell restores the same story and decisions without a connection', async ({ page }) => {
  await startSolo(page)
  await fixedRolls(page)
  await press(page, 'Roll dice')
  await activate(page.getByRole('button', { name: /Small deal/ }))
  const title = await page.locator('.postcard h3').innerText()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.context().setOffline(true)
  await page.reload()
  await press(page, 'Resume local game')
  await expect(page.locator('.postcard h3')).toHaveText(title)
  await expect(page.locator('.offer')).toContainText('Pier lockers')
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $1,200')
  await expect(page.locator('.cash b')).toHaveText('$2,530')
})

test('a sideways phone keeps the whole board, navigation and a three-dice roll in reach', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  const game = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  Object.assign(game.players[0], { freeAt: 35000, pass: 1, cash: 100000 })
  await resume(page, game)
  await expect(page.locator('.circuit')).toBeInViewport({ ratio: 1 })
  await expect(button(page, 'Club')).toBeInViewport()
  await fixedRolls(page, 0.99)
  await press(page, 'Roll with 3 dice')
  await expect(page.locator('.landing-label')).toHaveText('Rolled 18 · Venture')
  await expect(page.locator('.postcard h3')).toHaveText('A line across the strait')
  await checkWidth(page)
  await activate(page.locator('.offer'))
  await expect(button(page, 'Buy · $138,000')).toBeInViewport()
  await checkWidth(page)
})

test('a long landing scrolls the player and cash below the phone cutout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].position = 4
  await resume(page, g)
  await page.addStyleTag({ content: ':root { --top: 54px; --bottom: 34px; }' })
  await fixedRolls(page)
  await press(page, 'Roll on board')
  await expect(page.getByRole('region', { name: 'Exchange' })).toBeVisible()
  const headerTop = () => page.locator('.identity').evaluate((el) => el.getBoundingClientRect().top)
  await expect.poll(headerTop).toBeLessThan(100)
  expect(await headerTop()).toBeGreaterThanOrEqual(54)
})

test('choose before reveal, inspect a reversible preview and sell only to a matching buyer', async ({
  page,
}) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.decks.small = [5]
  const rolled = play(g, { type: 'roll' }, first)
  await resume(page, rolled)
  await fixedRolls(page)
  const preview = page.getByRole('dialog')
  const flat = page.getByRole('button', { name: /Garden flat/ })
  await expect(flat).toHaveCount(0)
  await activate(page.getByRole('button', { name: /Small deal/ }))
  await expect(page.getByText('A spare key under the pot')).toBeVisible()
  await expect(page.getByRole('button', { name: /Big deal/ })).toHaveCount(0)
  await activate(flat)
  await expect(preview.getByText('$7,700', { exact: true })).toBeVisible()
  await activate(preview.getByText('What if income falls?'))
  await press(page, '−100%')
  await expect(preview.getByText('You would pay the difference', { exact: false })).toBeVisible()
  await checkWidth(page)
  await press(page, 'Back')
  await expect(preview).not.toBeVisible()
  await expect(page.locator('.cash b')).toHaveText('$3,730')
  await activate(flat)
  await activate(preview.getByText('What changes on my statements?'))
  await expect(preview.locator('.entry-preview')).toContainText('Garden flat mortgage')
  await press(page, 'Buy · $2,700 down')
  await expect(page.locator('.cash b')).toHaveText('$1,030')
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
  await expect(page.locator('.book-result').first()).toContainText('$1,825')
  await expect(page.locator('.book-result').last()).toContainText('No change')
  await checkWidth(page)
  await activate(page.getByRole('switch', { name: 'Highlights' }))
  await expect(page.locator('.posted')).toHaveCount(0)
  await activate(page.getByRole('switch', { name: 'Highlights' }))
  await expect(button(page, 'Review sale')).toHaveCount(0)
  await press(page, 'Board')
  await fixedRolls(page, 0.69)
  await press(page, 'Roll dice')
  await press(page, 'Review sale')
  await expect(preview.getByText('Closing costs (2%)')).toBeVisible()
  await press(page, 'Sell · receive $3,904')
  await expect(page.locator('.cash b')).toHaveText('$4,934')
  await press(page, 'Finances')
  await expect(page.locator('.posting')).toContainText('Sold Garden flat')
  await expect(page.locator('.liabilities .posted')).toContainText('Was $5,000')
  await expect(page.locator('.income .posted strong')).toHaveText('$0')
  await expect(page.locator('.book-result').first()).toContainText('$1,630')
})

test('a big deal can be financed from its review without changing the offer', async ({ page }) => {
  await startSolo(page)
  await fixedRolls(page)
  await press(page, 'Roll on board')
  await activate(page.getByRole('button', { name: /Big deal/ }))
  await activate(page.locator('.offer'))
  await expect(page.getByRole('dialog')).toContainText('smallest available loan is $3,000')
  await press(page, 'Visit bank')
  await press(page, 'Review loan · $3,000')
  await press(page, 'Borrow $3,000')
  await expect(page.locator('.offer')).toContainText('Market hall')
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $6,400 down')
  await expect(page.locator('.cash b')).toHaveText('$330')
  await expect(page.locator('.progress-report')).toContainText('$1,900')
  await press(page, 'Bank')
  await press(page, 'Bank credit · $3,000')
  await page.getByLabel('Repayment').selectOption('1000')
  await expect(page.getByRole('dialog')).toContainText('You need $670 more')
  await expect(button(page, 'Repay $1,000')).toHaveCount(0)
})

test('a payday and a one-time bill show the roll net separately from regular income', async ({
  page,
}) => {
  const start = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  start.players[0].position = 19
  const rolled = play(start, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  await resume(page, rolled)
  await expect(page.locator('.landing-label')).toHaveText('Rolled 3 · Life')
  await expect(page.locator('.roll-heading')).toContainText('+$780 cash')
  await expect(page.locator('.receipt')).toContainText('Repair the roof')
  await activate(page.getByText('See what changed'))
  await press(page, 'View statements')
  await expect(page.locator('.assets .posted strong')).toHaveText('$4,510')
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
  await fixedRolls(page)
  await press(page, 'Make counteroffer')
  await expect(page.locator('.cash b')).toHaveText('$3,730')
  await page.reload()
  await press(page, 'Resume local game')
  await expect(page.getByText(/Counteroffer accepted/)).toBeVisible()
  await expect(button(page, 'Negotiate')).toHaveCount(0)
  await press(page, 'Review sale')
  await expect(page.getByRole('dialog')).toContainText('$8,778')
  await press(page, 'Sell · receive $3,602')
  await expect(page.locator('.cash b')).toHaveText('$7,332')
  await expect(page.getByText(/basket of tomatoes/)).toBeVisible()
  await press(page, 'End turn')
  await press(page, 'History')
  await expect(page.getByText(/Sold Garden flat to Rae/)).toContainText('Gain $902')
})
test('a premium can still mean a loss and a withdrawn bid closes the sale window', async ({
  page,
}) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.market = 89
  g.players[0].assets.push({ ...small[5], boughtAt: 100 })
  g.players[0].position = 5
  if (test.info().project.use.hasTouch) await page.setViewportSize({ width: 320, height: 640 })
  await resume(
    page,
    play(g, { type: 'roll' }, () => 0),
  )
  const bid = page.locator('.bid-sheet')
  await expect(bid).toContainText('6% above market')
  await expect(bid.locator('.sale-loss')).toHaveText('-$581')
  await press(page, 'Review sale')
  const review = page.getByRole('dialog')
  await expect(review).toContainText('Rae, the tenant')
  await expect(review.getByRole('button', { name: 'Close details' }).locator('svg')).toBeVisible()
  await checkWidth(page)
  await press(page, 'Back')
  await press(page, 'Negotiate')
  await fixedRolls(page, 0.9)
  await press(page, 'Make counteroffer')
  await expect(page.getByText(/buyer walked away/)).toBeVisible()
  await expect(button(page, 'Review sale')).toHaveCount(0)
  await expect(page.locator('.cash b')).toHaveText('$3,730')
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
  await expect(page.getByRole('dialog')).toContainText('$1,677')
  await press(page, 'Pay $74')
  await expect(page.locator('.cash b')).toHaveText('$3,656')
  await expect(page.locator('.progress-report')).toContainText('$1,825')
  await expect(page.locator('.postcard')).toHaveCount(0)
})
test('cross into the Club, play its own route, earn payouts and pay for a dream', async ({
  page,
}) => {
  const g = createGame([{ name: 'Sam', job: 0, dream: 5 }])
  Object.assign(g.players[0], { cash: 45000, position: 9, assets: large })
  await resume(page, g)
  await expect(page.locator('.tile')).toHaveCount(20)
  await press(page, 'Join the Harbor Club')
  await expect(page.getByRole('dialog')).toContainText('$76,920')
  await press(page, 'Enter the Club')
  await expect(page.getByRole('group', { name: 'Harbor Club board' }).locator('.tile')).toHaveCount(
    20,
  )
  await expect(page.locator('.crossing')).toContainText(/first trust payout/i)
  await press(page, 'Club')
  await expect(page.locator('.register')).toContainText('School Hill')
  await press(page, 'Board')
  await activate(page.getByText('View statement changes'))
  if (await button(page, 'Show income and expenses').isVisible())
    await press(page, 'Show income and expenses')
  await expect(page.locator('.income .posted').filter({ hasText: 'Salary' })).toContainText('Salary$0')
  await activate(page.getByText('City accounts at transfer'))
  await expect(page.locator('.archive')).toContainText('Market hall')
  await checkWidth(page)
  await press(page, 'Board')
  await fixedRolls(page, 0.18)
  await press(page, 'Roll on board')
  await expect(page.getByText('Five islands, one ticket')).toBeVisible()
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $75,000')
  await expect(page.locator('.owner-flag')).toHaveCount(1)
  await expect(page.locator('.cash b')).toHaveText('$46,920')
  await fixedRolls(page, 0.34)
  await press(page, 'Roll dice')
  await expect(page.locator('.roll-heading')).toContainText('Port')
  await expect(page.locator('.receipt')).toContainText('2 paydays')
  await checkWidth(page)
  await press(page, 'Fund dream · $180,000')
  await press(page, 'Fund dream')
  await expect(page.getByRole('heading', { name: 'Sam wins!' })).toBeVisible()
  await expect(page.getByText(/Tuition is covered/)).toBeVisible()
})

test('pass and play negotiates a referral on the same turn, then returns to the buyer', async ({ page }) => {
  await page.goto('/')
  await fixedRolls(page)
  await activate(page.getByText('Pass & play'))
  await press(page, 'Next player')
  await press(page, 'Start game')
  await expect(page.locator('.opening-rolls')).toContainText('Player 1 starts')
  await press(page, 'Go to board')
  await press(page, 'Roll dice')
  await activate(page.getByRole('button', { name: /Small deal/ }))
  await press(page, 'Offer to another player')
  await press(page, 'Send offer')
  await expect(page.getByText('Pass to Player 2')).toBeVisible()
  await press(page, 'I’m ready')
  await expect(page.locator('.offer')).toContainText('$1,450')
  await activate(page.locator('.offer'))
  await expect(page.getByRole('dialog')).toContainText('Fee to Player 1')
  await press(page, 'Back')
  await press(page, 'Suggest a lower fee')
  await press(page, 'Send counteroffer')
  await expect(page.getByText('Pass to Player 1')).toBeVisible()
  await press(page, 'I’m ready')
  await activate(page.getByRole('button', { name: /Review Player 2/ }))
  await expect(page.getByRole('dialog')).toContainText('$125')
  await press(page, 'Accept offer')
  await press(page, 'I’m ready')
  await expect(page.locator('.cash b')).toHaveText('$1,383')
  await expect(button(page, 'Roll dice')).toBeEnabled()
  await press(page, 'Finances')
  await expect(page.locator('.holding')).toContainText('Pier lockers')
  await page.getByLabel('View statements').selectOption('0')
  await expect(page.locator('.cash b')).toHaveText('$3,855')
  await checkWidth(page)
})

test('bot moves without player input', async ({ page }) => {
  await page.goto('/')
  await fixedRolls(page)
  await activate(page.getByText('Play solo'))
  await page.getByLabel(/Bot opponents/).selectOption('1')
  await press(page, 'Start game')
  await press(page, 'Go to board')
  await press(page, 'Roll dice')
  await press(page, 'End turn')
  await expect(page.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 10000 })
})

test('a cash shortfall keeps the story and offers a one-time bill on credit', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].position = 11
  g.decks.spending = [3]
  await resume(page, play(g, { type: 'roll' }, first))
  await expect(page.locator('.postcard')).toContainText('A boat with your name on it')
  await expect(page.getByRole('heading', { name: 'Cash shortfall: $2,070' })).toBeVisible()
  await expect(button(page, 'End turn')).toHaveCount(0)
  await press(page, 'Use consumer loan · $174/mo')
  await expect(page.getByRole('dialog')).toContainText('$1,456')
  await press(page, 'Use credit')
  await expect(page.locator('.cash b')).toHaveText('$3,730')
  await expect(button(page, 'Use consumer loan · $174/mo')).toHaveCount(0)
  await press(page, 'End turn')
  await press(page, 'Finances')
  await expect(page.locator('.liabilities .posted')).toContainText('Consumer loan')
  await expect(page.locator('.expenses .posted')).toContainText('Consumer loan interest')
})

test('an exchange ticket previews the order and a partial sale keeps the remaining dividend', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].position = 4
  if (test.info().project.use.hasTouch) await page.setViewportSize({ width: 320, height: 640 })
  await resume(page, play(g, { type: 'roll' }, first))
  await fixedRolls(page)
  const ticket = page.getByRole('region', { name: 'Exchange' }).getByRole('button', { name: /BAY/ })
  await activate(ticket)
  await expect(button(page, 'Contract')).toHaveCount(0)
  await page.getByLabel('Units', { exact: true }).fill('10000')
  await expect(page.getByRole('dialog')).toContainText('between 1 and 109')
  await press(page, '10')
  await expect(page.getByRole('dialog')).toContainText('$1,650')
  await checkWidth(page)
  await press(page, 'Buy 10 BAY · $340')
  await expect(page.locator('.cash b')).toHaveText('$3,390')
  await expect(ticket).toHaveCount(0)
  await press(page, 'Roll dice')
  await activate(ticket)
  await press(page, 'Sell')
  await page.getByLabel('Units', { exact: true }).fill('4')
  await expect(page.getByRole('dialog')).toContainText('Break even')
  await press(page, 'Sell 4 BAY · $136')
  await press(page, 'Finances')
  await expect(page.locator('.holding')).toContainText('6 units')
  await expect(page.locator('.book-result').first()).toContainText('$1,642')
  await press(page, 'History')
  await press(page, 'Monthly cashflow')
  await expect(page.locator('.ledger-trend')).toContainText('Now: $1,642')
  await checkWidth(page)
})

test('Market Lab shows a contract cost before opening and the net result on settlement', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }], 0, first, true)
  g.players[0].position = 4
  await resume(page, play(g, { type: 'roll' }, first))
  await fixedRolls(page)
  await activate(page.getByRole('button', { name: /BAY/ }))
  await press(page, 'Contract')
  await page.getByLabel(/Contract type/).selectOption('Put')
  await expect(page.getByRole('dialog')).toContainText('You could lose $272')
  await checkWidth(page)
  await press(page, 'Open put · $272')
  await press(page, 'Finances')
  await expect(page.locator('.response')).toContainText('BAY Put')
  await press(page, 'Board')
  await press(page, 'Roll dice')
  await expect(page.locator('.trading')).toContainText('BAY Put paid $0')
  await expect(page.locator('.trading')).toContainText('-$272')
})

test('a host can opt into a listed room and a second device can find it without a code', async ({
  page, browser,
}) => {
  const guest = await browser.newPage({ hasTouch: test.info().project.use.hasTouch })
  await page.goto('/')
  await activate(page.getByText('Play online'))
  await activate(page.getByText('Game options'))
  await activate(page.getByRole('switch', { name: 'Market Lab' }))
  await activate(page.getByRole('switch', { name: 'List as an open room' }))
  await activate(page.locator('form .primary'))
  const code = (await page.locator('.code').innerText()).slice(0, 8)
  await guest.goto('/')
  await activate(guest.getByText('Play online'))
  await press(guest, 'Join room')
  await press(guest, 'Find an open room')
  const listed = guest.getByRole('button', { name: new RegExp(code) })
  await expect(listed).toContainText('Market Lab')
  await activate(listed)
  await expect(guest.getByLabel('Room code')).toHaveValue(code)
  await activate(guest.locator('form .primary'))
  await expect(guest.getByText('Waiting for the host to start…')).toBeVisible()
  await expect(button(page, 'Start game')).toBeEnabled({ timeout: 8000 })
  await guest.close()
})

test('private room: two devices, host starts, one refreshes and both take a turn', async ({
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
  await press(page, 'Go to board')
  await press(guest, 'Go to board')
  const [roller, next] = (await button(page, 'Roll dice').isVisible()) ? [page, guest] : [guest, page]
  await press(roller, 'Roll dice')
  const headline = await roller.locator('.postcard h3').innerText()
  await expect(next.locator('.postcard h3')).toHaveText(headline, { timeout: 8000 })
  const exchange = await roller.locator('.trading').isVisible()
  await activate(roller.locator('.actions .finish'))
  await expect(next.locator('.actions .finish, .actions .roll')).toBeVisible({ timeout: 8000 })
  await next.reload()
  await press(next, `Rejoin ${code}`)
  if (exchange) await press(next, 'Pass on trading')
  await press(next, 'Roll dice')
  await expect(next.locator('.postcard')).toBeVisible()
  const shared = await next.locator('.trading').isVisible()
  await activate(next.locator('.actions .finish'))
  if (shared) await press(roller, 'Pass on trading')
  await expect(roller.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 8000 })
  await guest.close()
})
