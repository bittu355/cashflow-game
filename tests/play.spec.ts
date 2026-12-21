import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { stockLot } from '../src/exchange.ts'
import { createGame, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import type { Snapshot } from '../src/room.ts'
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

// A first-roll bill can exceed a small starting balance. Every bill that large can go on credit.
async function endTurn(page: Page) {
  if (await page.getByRole('heading', { name: /Cash shortfall/ }).isVisible()) {
    await activate(page.getByRole('button', { name: /^Use .+\/mo$/ }))
    await press(page, 'Use credit')
  }
  await activate(page.locator('.actions .finish'))
}

async function resume(page: Page, state: Game) {
  await page.goto('/')
  await page.evaluate((game) => localStorage.setItem('bay.exchange.local.v2', JSON.stringify(game)), state)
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
      Assets: '$3,730',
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
  await press(page, 'Review loan · $1,000')
  await press(page, 'Borrow $1,000')
  await expect(page.locator('.cash b')).toHaveText('$4,730')
  await press(page, 'Finances')
  await expect(page.locator('.book-result').first()).toContainText('$1,530')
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
  await expect(page.locator('.postcard img')).toHaveAttribute('src', '/vending.webp')
  await expect.poll(() => page.locator('.postcard img').evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.offer')).toContainText('Vending machines')
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $1,200')
  await expect(page.locator('.cash b')).toHaveText('$2,530')
})

test('a sideways phone keeps the whole board, navigation and a three-dice roll in reach', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  const game = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  Object.assign(game.players[0], { freeAt: 350000, pass: 1, cash: 1000000 })
  await resume(page, game)
  await expect(page.locator('.circuit')).toBeInViewport({ ratio: 1 })
  await expect(button(page, 'Club')).toBeInViewport()
  await fixedRolls(page, 0.99)
  await press(page, 'Roll with 3 dice')
  await expect(page.locator('.landing-label')).toHaveText('Rolled 18 · Venture')
  await expect(page.locator('.postcard h3')).toHaveText('A line across the strait')
  await checkWidth(page)
  await activate(page.locator('.offer'))
  await expect(button(page, 'Buy · $1,380,000')).toBeInViewport()
  await checkWidth(page)
})

test('a long landing scrolls the player and cash below the phone cutout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.decks.small = [small.length]
  await resume(page, g)
  await page.addStyleTag({ content: ':root { --top: 54px; --bottom: 34px; }' })
  await fixedRolls(page)
  await press(page, 'Roll on board')
  await activate(page.getByRole('button', { name: /Small deal/ }))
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
  // The next Market card is a buyer who pays 18% over market for anything.
  g.decks.market = [6]
  const rolled = play(g, { type: 'roll' }, first)
  await resume(page, rolled)
  await fixedRolls(page)
  const preview = page.getByRole('dialog')
  const flat = page.getByRole('button', { name: /Two-bed condo/ })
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
  await expect(preview.locator('.entry-preview')).toContainText('Two-bed condo mortgage')
  await press(page, 'Buy · $2,700 down')
  await expect(page.locator('.cash b')).toHaveText('$1,030')
  await activate(page.getByText('View statement changes'))
  for (const label of ['Show income and expenses', 'Show assets and liabilities']) {
    if (await button(page, label).isVisible()) await press(page, label)
  }
  await expect(page.locator('.income .posted')).toBeVisible()
  await expect(page.locator('.liabilities .posted')).toBeVisible()
  await expect(page.locator('.income .posted')).toContainText('Two-bed condo rent')
  await expect(page.locator('.expenses .posted')).toContainText('Two-bed condo interest')
  await expect(page.locator('.assets .posted').filter({ hasText: 'Two-bed condo' })).toContainText(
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
  await expect(page.locator('.posting')).toContainText('Sold Two-bed condo')
  await expect(page.locator('.liabilities .posted')).toContainText('Was $5,000')
  await expect(page.locator('.income .posted strong')).toHaveText('$0')
  await expect(page.locator('.book-result').first()).toContainText('$1,630')
})

test('sounds follow the game, stop when muted and stay muted after a reload', async ({ page }) => {
  // Count every oscillator and noise burst the page starts.
  await page.addInitScript(() => {
    const count = window as unknown as { started: number }
    count.started = 0
    for (const node of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
      const start = node.prototype.start
      node.prototype.start = function (this: AudioBufferSourceNode, ...args: [number?, number?, number?]) {
        count.started++
        return start.apply(this, args)
      }
    }
  })
  const started = () => page.evaluate(() => (window as unknown as { started: number }).started)
  const lastMove = () => page.evaluate(() => JSON.parse(localStorage.getItem('bay.exchange.local.v2')!).last.events)
  const speaker = page.getByRole('button', { name: 'Sound effects' })
  await startSolo(page)
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  // Menu taps made while the speaker is still waking are skipped, so only the roll is counted.
  const taps = await started()
  await fixedRolls(page)
  await press(page, 'Roll dice')
  expect(await lastMove()).toEqual(['rolled', 'deal'])
  // Six rattles and two thuds for the die, one step, the landing and the deal.
  await expect.poll(started).toBeGreaterThanOrEqual(taps + 16)
  await activate(speaker)
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  const muted = await started()
  await activate(page.getByRole('button', { name: /Small deal/ }))
  expect(await lastMove()).toEqual(['drew', 'business'])
  await activate(page.locator('.offer'))
  await press(page, 'Back')
  await page.waitForTimeout(300)
  expect(await started()).toBe(muted)
  await page.reload()
  await expect(speaker).toHaveAttribute('aria-pressed', 'false')
  await press(page, 'Resume local game')
  await activate(speaker)
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  // Two notes confirm the switch. The roll from before the reload is not replayed.
  await expect.poll(started).toBe(2)
  await press(page, 'Pass on this deal')
  expect(await lastMove()).toEqual(['passed'])
  // The move is always heard. The button's own click is skipped if the speaker is still waking.
  await expect.poll(started).toBeGreaterThanOrEqual(3)
})

test('each landing shows a picture of what the card is about', async ({ page }) => {
  const landings: [string, string, (g: Game) => Game][] = [
    ['deals', 'Before the office opens', (g) => play(g, { type: 'roll' }, first)],
    ['carwash', 'A queue on a sunny Saturday', (g) => {
      g.decks.large = [7]
      return play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
    }],
    ['gold', 'A price in the coin shop window', (g) => {
      g.decks.small = [small.length]
      g.decks.shares = [3]
      return play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
    }],
    ['boat', 'A boat with your name on it', (g) => {
      g.players[0].position = 9
      g.decks.spending = [3]
      return play(g, { type: 'roll' }, first)
    }],
    ['downsized', 'The last shift', (g) => {
      g.players[0].position = 11
      return play(g, { type: 'roll' }, first)
    }],
    ['showroom', 'A newer car', (g) => {
      g.players[0].position = 9
      g.decks.spending = [39]
      return play(g, { type: 'roll' }, first)
    }],
    ['pet', 'An evening at the vet', (g) => {
      g.players[0].position = 9
      g.decks.spending = [19]
      return play(g, { type: 'roll' }, first)
    }],
    ['baby', 'A room for one more', (g) => {
      g.players[0].position = 19
      return play(g, { type: 'roll' }, first)
    }],
  ]
  for (const [scene, title, land] of landings) {
    await resume(page, land(createGame([{ name: 'Ana', job: 0, dream: 0 }])))
    const card = page.getByRole('article', { name: 'Landing story' })
    await expect(card.getByRole('heading')).toHaveText(title)
    await expect(card.locator('img')).toHaveAttribute('src', `/${scene}.webp`)
    await expect.poll(() => card.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBe(1440)
  }
})

test('cards of one kind show their own rent, with the loss explained before purchase', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  // The fourth two-bed condo in the small deck: $500 down with rent below the mortgage interest.
  g.decks.small = [19]
  await resume(page, play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first))
  await expect(page.getByRole('article', { name: 'Landing story' }).getByRole('heading')).toHaveText('A repossession')
  await expect(page.locator('.offer')).toContainText('Two-bed condo')
  await expect(page.locator('.offer')).toContainText('Rent $120/mo')
  await activate(page.locator('.offer'))
  const review = page.getByRole('dialog')
  await expect(review).toContainText('This costs you $28 each month after interest.')
  await expect(review).toContainText('pays up to 34% above its market value')
  await checkWidth(page)
  await press(page, 'Buy · $500 down')
  await expect(page.locator('.progress-report')).toContainText('$1,602')
})

test('a big deal can be financed from its review without changing the offer', async ({ page }) => {
  await startSolo(page)
  await fixedRolls(page)
  await press(page, 'Roll on board')
  await activate(page.getByRole('button', { name: /Big deal/ }))
  await activate(page.locator('.offer'))
  await expect(page.getByRole('dialog')).toContainText('smallest available loan is $5,000')
  await press(page, 'Visit bank')
  await press(page, 'Review loan · $5,000')
  await press(page, 'Borrow $5,000')
  await expect(page.locator('.offer')).toContainText('Fourplex')
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $8,400 down')
  await expect(page.locator('.cash b')).toHaveText('$330')
  await expect(page.locator('.progress-report')).toContainText('$1,680')
  await press(page, 'Bank')
  await press(page, 'Bank credit · $5,000')
  await page.getByLabel('Repayment').selectOption('1000')
  await expect(page.getByRole('dialog')).toContainText('You need $670 more')
  await expect(button(page, 'Repay $1,000')).toHaveCount(0)
})

test('the house and the bank loan stay together after a refresh and in History', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].cash = 3000
  g.decks.large = [4]
  await resume(page, play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first))
  await activate(page.locator('.offer'))
  await press(page, 'Visit bank')
  await press(page, 'Review loan · $5,000')
  await press(page, 'Borrow $5,000')
  await page.reload()
  await press(page, 'Resume local game')
  await activate(page.locator('.offer'))
  const review = page.getByRole('dialog')
  await expect(review).toContainText('-$15/mo')
  await expect(review).toContainText('+$485')
  await expect(review).toContainText('$1,615')
  await activate(review.getByText('What if income falls?'))
  await expect(review.locator('.risk')).toContainText('-$383')
  await press(page, '−100%')
  await expect(review.locator('.risk')).toContainText('-$750')
  await press(page, 'Buy · $8,000 down')
  await expect(page.locator('.progress-report')).toContainText('$3,785')
  await expect(page.locator('.decision-slip')).toContainText('-$15/mo')
  await press(page, 'Finances')
  await expect(page.locator('.book-result').first()).toContainText('$1,615')
  await expect(page.locator('.book-result').first()).toContainText('-$15 change')
  await expect(page.locator('.book-result').last()).toContainText('No change')
  await expect(page.locator('.liabilities .posted')).toHaveCount(2)
  await press(page, 'Last move only')
  await expect(page.locator('.book-result').first()).toContainText('+$485 change')
  await expect(page.locator('.liabilities .posted')).toHaveCount(1)
  await press(page, 'Whole decision')
  await activate(page.getByText('Check the books'))
  const practice = page.locator('.book-practice')
  await expect(practice.locator('.practice-entry')).toContainText('Bank credit+$5,000')
  const posted = await page.evaluate(() => localStorage.getItem('bay.exchange.local.v2'))
  await press(page, 'Income')
  await expect(practice).toContainText('Posted to Liabilities')
  await press(page, 'Liabilities')
  await expect(practice).toContainText('That matches')
  await press(page, 'Next entry')
  await expect(practice.locator('.practice-entry')).toContainText('mortgage+$12,500')
  await press(page, 'Liabilities')
  await press(page, 'Next entry')
  await expect(practice.locator('.practice-entry')).toContainText('Bank credit interest+$500')
  await press(page, 'Expenses')
  await expect(practice).toContainText('That matches')
  expect(await page.evaluate(() => localStorage.getItem('bay.exchange.local.v2'))).toBe(posted)
  await checkWidth(page)
  await press(page, 'History')
  await activate(page.getByRole('button', { name: /Decision receipt.*Three-bed house/ }))
  await expect(review).toContainText('-$15/mo')
  await expect(review).toContainText('$1,630')
  await expect(review).toContainText('$1,615')
  await checkWidth(page)
})

test('Work it out keeps the answer out of the markup, checks guesses privately and skips without a move', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].cash = 3000
  g.decks.large = [4]
  const opened = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
  await resume(page, opened)
  await press(page, 'Game settings')
  await activate(page.getByRole('switch', { name: 'Work it out' }))
  await press(page, 'Done')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('bay.exchange.local.v2')!))
  const dialog = page.getByRole('dialog')
  const hiddenAnswer = /\$5,000|\$485|\$500|\$250|\$1,615|-\$15|\$3,785|\$94,000/
  expect(await page.locator('.actions').innerHTML()).not.toMatch(hiddenAnswer)
  await activate(page.locator('.offer'))
  expect(await dialog.innerHTML()).not.toMatch(hiddenAnswer)
  await expect(dialog.getByText('$735')).toBeVisible()
  await expect(button(page, 'Check my numbers')).toBeDisabled()
  await page.getByLabel('Smallest bank loan').fill('4567')
  await press(page, 'Up')
  await page.getByLabel('By how much?').fill('485')
  await checkWidth(page)
  await press(page, 'Back')
  await press(page, 'Bank')
  await expect(page.getByRole('combobox', { name: 'Borrow', exact: true })).toHaveValue('0')
  await expect(page.getByRole('button', { name: /Review loan/ })).toHaveCount(0)
  await press(page, 'Return to your decision')
  await activate(page.locator('.offer'))
  await expect(page.getByLabel('Smallest bank loan')).toHaveValue('4567')
  await activate(dialog.getByText('Try the breakdown & downside'))
  await page.getByLabel('Attached loan interest').fill('250')
  await page.getByLabel('Bank interest per month').fill('50')
  await page.getByLabel('Half payout direction').selectOption('down')
  await page.getByLabel('Change with half the payout').fill('383')
  await press(page, 'Check my numbers')
  await expect(dialog).toContainText('$4,567 vs $5,000')
  await expect(dialog).toContainText('+$485 vs -$15')
  await expect(dialog).toContainText('$50 vs $500')
  await expect(dialog).toContainText('-$383 matches')
  await expect(dialog).toContainText('Bank credit also costs $500')
  await expect(page.getByLabel('Calculation')).toBeFocused()
  await checkWidth(page)
  await press(page, 'Try again')
  expect(await dialog.innerHTML()).not.toMatch(hiddenAnswer)
  await press(page, 'Show me how')
  await expect(dialog).toContainText('-$15/mo')
  await activate(dialog.getByText('What could I get if I sell later?'))
  await page.getByLabel('Market index').selectOption('89')
  await page.getByLabel('Buyer premium').selectOption('6')
  await expect(dialog).toContainText('$6,453')
  await expect(dialog).toContainText('-$1,547')
  await checkWidth(page)
  await press(page, 'Visit bank')
  await press(page, 'Review loan · $5,000')
  await expect(dialog).toContainText('Loan only')
  await expect(dialog).toContainText('$1,130')
  await expect(dialog).toContainText('-$15/mo')
  await press(page, 'Back')
  expect(await saved()).toEqual(JSON.parse(JSON.stringify(opened)))
  await page.reload()
  await press(page, 'Resume local game')
  await activate(page.locator('.offer'))
  await expect(page.getByLabel('Smallest bank loan')).toHaveValue('')
  await press(page, 'Back')
  await press(page, 'Pass on this deal')
  await expect(page.locator('.cash b')).toHaveText('$3,000')
})

test('a cash purchase lets you compare a repayment and the cost of holding a reserve', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  Object.assign(g.players[0], { cash: 1500, credit: 1000 })
  await resume(page, play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first))
  await activate(page.locator('.offer'))
  await activate(page.getByText('What else could I do?'))
  const table = page.locator('.choices-grid')
  await expect(table).toContainText('Buy$300+$75')
  await expect(table).toContainText('Repay bank credit$1,000$500+$100')
  await page.getByLabel('Cash to keep in reserve').fill('500')
  await expect(page.getByRole('dialog')).toContainText('Monthly change from now: -$25')
  await checkWidth(page)
  await press(page, 'Back')
  await expect(page.locator('.cash b')).toHaveText('$1,500')
})

test('a payday and a one-time bill show the roll net separately from regular income', async ({
  page,
}) => {
  const start = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  start.players[0].position = 23
  start.decks.spending = [12]
  const rolled = play(start, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  await resume(page, rolled)
  await expect(page.locator('.landing-label')).toHaveText('Rolled 3 · Spending')
  await expect(page.locator('.roll-heading')).toContainText('+$1,030 cash')
  await expect(page.locator('.receipt')).toContainText('Repair the roof')
  await activate(page.getByText('See what changed'))
  await press(page, 'View statements')
  await expect(page.locator('.assets .posted strong')).toHaveText('$4,760')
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
  await expect(page.getByText(/Sold Two-bed condo to Rae/)).toContainText('Gain $902')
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
  g.players[0].position = 5
  g.decks.market = [1]
  await resume(
    page,
    play(g, { type: 'roll' }, () => 0),
  )
  await expect(page.locator('.landing-label')).toHaveText('Rolled 1 · Market')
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
  Object.assign(g.players[0], { cash: 45000, position: 9, assets: large.slice(0, 19) })
  await resume(page, g)
  await expect(page.locator('.tile')).toHaveCount(24)
  await expect(page.locator('.tile.Deal')).toHaveCount(12)
  await press(page, 'Join the Harbor Club')
  await expect(page.getByRole('dialog')).toContainText('100 times that income$1,732,300')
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
  await expect(page.locator('.archive')).toContainText('Fourplex')
  await checkWidth(page)
  await press(page, 'Board')
  await fixedRolls(page, 0.18)
  await press(page, 'Roll on board')
  await expect(page.getByText('Five islands, one ticket')).toBeVisible()
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $750,000')
  await expect(page.locator('.owner-flag')).toHaveCount(1)
  await expect(page.locator('.cash b')).toHaveText('$1,027,300')
  await fixedRolls(page, 0.34)
  await press(page, 'Roll dice')
  await expect(page.locator('.roll-heading')).toContainText('Port')
  await expect(page.locator('.receipt')).toContainText('2 paydays')
  await checkWidth(page)
  await press(page, 'Fund dream · $1,800,000')
  await press(page, 'Fund dream')
  await expect(page.getByRole('heading', { name: 'Sam wins!' })).toBeVisible()
  await expect(page.getByText(/Tuition is covered/)).toBeVisible()
})

test('compare both boards, then reopen the other player’s full statement after the game', async ({ page }) => {
  const game = createGame([{ name: 'Arun', job: 1, dream: 5 }, { name: 'Lee', job: 0, dream: 4 }], 0, first)
  Object.assign(game.players[0], { cash: 250000, assets: large.slice(0, 19) })
  game.players[1].assets.push(small[5])
  const club = play(game, { type: 'enter' })
  club.players[0].position = 6
  await resume(page, play(club, { type: 'roll' }, () => 1))
  await expect(page.locator('.postcard')).toContainText('Your marker adds $2,600,000 to the price Lee must pay')
  await activate(page.getByRole('button', { name: /^Players \(2\)/ }))
  const roster = page.getByRole('dialog')
  await expect(roster).toContainText('Harbor Club')
  await expect(roster).toContainText('New income / goal$0 / $50,000')
  await expect(roster).toContainText('Rat Race')
  await expect(roster).toContainText('Passive income / expenses$295 / $3,870')
  await checkWidth(page)
  await activate(roster.getByRole('button', { name: /Lee/ }))
  await expect(page.getByLabel('View statements')).toHaveValue('1')
  await expect(page.locator('.income .account-total b')).toHaveText('$5,695')
  await press(page, 'Return to your decision')
  await press(page, 'Club')
  await expect(page.locator('.register')).toContainText('Marked by Arun')
  await expect(page.locator('.register')).toContainText('$5,200,000')
  await press(page, 'Board')
  await press(page, 'Fund dream · $1,800,000')
  await press(page, 'Fund dream')
  await expect(page.getByRole('heading', { name: 'Arun wins!' })).toBeVisible()
  await page.reload()
  await press(page, 'Last local result')
  await activate(page.getByRole('button', { name: /Lee/ }))
  await expect(roster).toHaveAccessibleName('Lee: final statements')
  await expect(roster.locator('.income .account-total b')).toHaveText('$5,695')
  await expect(roster.locator('.expenses .account-total b')).toHaveText('$3,870')
  await press(page, 'Show assets and liabilities')
  await expect(roster).toContainText('Two-bed condo')
  await checkWidth(page)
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
  await expect(page.locator('.player-strip')).toContainText('Your decision')
  await press(page, 'History')
  await press(page, 'Return to your decision')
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
  await expect(page.locator('.holding')).toContainText('Vending machines')
  await page.getByLabel('View statements').selectOption('0')
  await expect(page.locator('.cash b')).toHaveText('$3,855')
  await checkWidth(page)
})

test('a lower fee can be modelled before borrowing, then both seats get their own receipt', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }, { name: 'Ben', job: 1, dream: 1 }], 0, first)
  g.players[0].cash = 3000
  g.players[1].cash = 4200
  g.decks.large = [4]
  await resume(page, play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first))
  await press(page, 'Game settings')
  await activate(page.getByRole('switch', { name: /Work it out.*Ana/ }))
  await press(page, 'Done')
  await activate(page.locator('.offer'))
  await page.getByLabel('Smallest bank loan').fill('4321')
  await press(page, 'Up')
  await page.getByLabel('By how much?').fill('777')
  await press(page, 'Check my numbers')
  await press(page, 'Back')
  await press(page, 'Offer to another player')
  const review = page.getByRole('dialog')
  await expect(review).toContainText('-$15/mo')
  await press(page, 'Send offer')
  await press(page, 'I’m ready')
  await press(page, 'Game settings')
  const practice = page.getByRole('switch', { name: /Work it out.*Ben/ })
  await expect(practice).toHaveAttribute('aria-checked', 'false')
  await activate(practice)
  await press(page, 'Done')
  await press(page, 'Suggest a lower fee')
  await page.getByLabel('Referral fee').fill('200')
  await expect(review).not.toContainText('+$85')
  await press(page, 'Show financing')
  await expect(review).toContainText('+$85/mo')
  await expect(review).toContainText('No cash reserve')
  await expect(button(page, 'Send counteroffer')).toHaveCount(0)
  await press(page, 'Visit bank')
  await press(page, 'Review loan · $4,000')
  await expect(review).toContainText('+$85/mo')
  await expect(review).toContainText('current fee is $250')
  await press(page, 'Borrow $4,000')
  await press(page, 'Suggest a lower fee')
  await expect(page.getByLabel('Referral fee')).toHaveValue('200')
  await press(page, 'Send counteroffer')
  await press(page, 'I’m ready')
  await activate(page.getByRole('button', { name: /Review Ben/ }))
  await expect(review).toContainText('+$85/mo')
  await press(page, 'Accept offer')
  await press(page, 'I’m ready')
  await activate(page.locator('.decision-slip'))
  await expect(review).toContainText('Ana received $200 once')
  await expect(review).toContainText('+$85/mo')
  await expect(review).not.toContainText('$777')
  await press(page, 'Ana')
  await expect(review).toContainText('$3,200')
  await expect(review).not.toContainText('estimated')
  await checkWidth(page)
  expect(await page.evaluate(() => localStorage.getItem('bay.exchange.local.v2'))).not.toMatch(/4321|777|draft|estimate/)
})

test('a declined offer never unwinds the buyer’s already confirmed loan', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }, { name: 'Ben', job: 1, dream: 1 }], 0, first)
  g.players[1].cash = 4200
  g.decks.large = [4]
  const offered = play(play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first), { type: 'refer', to: 1, fee: 250 })
  const revised = play(play(offered, { type: 'borrow', amount: 4000 }), { type: 'revise', fee: 200 })
  await resume(page, revised)
  await press(page, 'Decline deal')
  await press(page, 'I’m ready')
  await expect(page.locator('.cash b')).toHaveText('$8,200')
  await activate(page.locator('.decision-slip'))
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('No purchase or fee')
  await expect(dialog).toContainText('-$400/mo')
  await activate(dialog.getByText('What if the buyer had gone ahead?'))
  await expect(dialog).toContainText('Hypothetical only')
  await expect(dialog).toContainText('+$85')
  await press(page, 'Done')
  await press(page, 'Bank')
  await expect(button(page, 'Bank credit · $4,000')).toBeVisible()
})

test('first turn teaches a real purchase, then history separates cash from ongoing income', async ({ page }) => {
  await startSolo(page)
  await fixedRolls(page)
  const guide = page.getByRole('region', { name: 'First turn guide' })
  await expect(guide).toContainText('$1,630')
  await expect(button(page, 'Roll dice')).toBeInViewport({ ratio: 1 })
  await press(page, 'Roll dice')
  await expect(guide).toContainText('Pick a deck')
  await activate(page.getByRole('button', { name: /Small deal/ }))
  await expect(guide).toContainText('Review before buying')
  await activate(page.locator('.offer'))
  await press(page, 'Buy · $1,200')
  await expect(guide).toContainText('First turn complete')
  await expect(guide).toContainText('+$75')
  await press(page, 'See my finances')
  await expect(page.locator('.income')).toContainText('Vending machines')
  await press(page, 'History')
  await press(page, 'Money changes')
  await expect(page.locator('.timeline li')).toHaveCount(1)
  await expect(page.locator('.timeline')).toContainText('-$1,200 cash')
  await expect(page.locator('.timeline')).toContainText('+$75/mo')
  await page.reload()
  await press(page, 'Resume local game')
  await expect(guide).toHaveCount(0)
})

test('settings survive reload and small screens keep the space names and different pieces', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await press(page, 'Game settings')
  await page.getByRole('slider', { name: 'Volume' }).press('ArrowLeft')
  await page.getByLabel('Local bot pace').selectOption('Relaxed')
  await activate(page.getByRole('switch', { name: 'Harbour music' }))
  await press(page, 'Done')
  const game = createGame([{ name: 'Ana', job: 0, dream: 0 }], 5, first)
  await resume(page, game)
  await checkWidth(page)
  expect(await page.locator('.tile.Deal span').first().evaluate(el => getComputedStyle(el, '::after').content)).toContain('Deal')
  const icons = await page.locator('.pawns svg').evaluateAll(nodes => nodes.map(el => el.innerHTML))
  expect(new Set(icons).size).toBe(6)
  await press(page, 'Game settings')
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('95')
  await expect(page.getByLabel('Local bot pace')).toHaveValue('Relaxed')
  await expect(page.getByRole('switch', { name: 'Harbour music' })).toHaveAttribute('aria-checked', 'true')
})

test('a single room update includes missed moves without replaying them on rejoin', async ({ page }) => {
  const post = async (data: object, token?: string): Promise<{ snapshot: Snapshot; token?: string }> => {
    const response = await page.request.post('/api/room', {
      data, headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    expect(response.ok()).toBeTruthy()
    return response.json()
  }
  const profile = { name: 'Ana', job: -1, dream: 0 }
  const host = await post({ action: 'create', profile })
  const code = host.snapshot.code
  const guest = await post({ action: 'join', code, profile: { ...profile, name: 'Lee' } })
  const { snapshot } = await post({ action: 'start', code, version: guest.snapshot.version }, host.token)
  const active = snapshot.game!.active
  const seats = [host.token, guest.token]
  await page.addInitScript(ticket => {
    localStorage.setItem('bay.exchange.seat.v2', JSON.stringify(ticket))
  }, { code, token: seats[1 - active] })
  await page.goto('/')
  await press(page, `Rejoin ${code}`)
  await expect(page.locator('.player-strip')).toContainText(snapshot.profiles[active].name)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }) })
  let version = snapshot.version
  for (const move of [{ type: 'borrow', amount: 1000 }, { type: 'repay', debt: 'credit', amount: 1000 }, { type: 'roll' }]) {
    await post({ action: 'move', code, version: version++, move }, seats[active])
  }
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.locator('.catch-up')).toContainText('3 moves', { timeout: 8000 })
  await expect(page.locator('.catch-up')).toContainText(/Borrowed.*Repaid.*Rolled/)
  await activate(page.locator('.catch-up'))
  await expect(page.locator('.timeline li')).toHaveCount(3)
  await page.reload()
  await press(page, `Rejoin ${code}`)
  await expect(page.locator('.postcard')).toBeVisible()
  await expect(page.locator('.catch-up')).toHaveCount(0)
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
  g.players[0].position = 9
  g.decks.spending = [3]
  await resume(page, play(g, { type: 'roll' }, first))
  await expect(page.locator('.postcard')).toContainText('A boat with your name on it')
  await expect(page.getByRole('heading', { name: 'Cash shortfall: $770' })).toBeVisible()
  await expect(button(page, 'End turn')).toHaveCount(0)
  await press(page, 'Use consumer loan · $135/mo')
  await expect(page.getByRole('dialog')).toContainText('$1,495')
  await press(page, 'Use credit')
  await expect(page.locator('.cash b')).toHaveText('$3,730')
  await expect(button(page, 'Use consumer loan · $135/mo')).toHaveCount(0)
  await press(page, 'End turn')
  await press(page, 'Finances')
  await expect(page.locator('.liabilities .posted')).toContainText('Consumer loan')
  await expect(page.locator('.expenses .posted')).toContainText('Consumer loan interest')
})

test('downsizing charges a month of expenses and bankruptcy writes off half the short-term debts', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  Object.assign(g.players[0], { position: 11, cash: 1000, credit: 17000 })
  await resume(page, play(g, { type: 'roll' }, first))
  await expect(page.locator('.landing-label')).toHaveText('Rolled 1 · Downsized')
  await expect(page.locator('.receipt')).toContainText('One month of expenses-$5,470')
  await expect(page.getByRole('heading', { name: 'Cash shortfall: $4,470' })).toBeVisible()
  await expect(button(page, 'Review bank credit')).toHaveCount(0)
  await press(page, 'Review bankruptcy')
  const plan = page.getByRole('dialog')
  await expect(plan).toContainText('miss three turns')
  await expect(plan).toContainText('$93,500')
  await expect(plan).toContainText('$80,250')
  await checkWidth(page)
  await press(page, 'Declare bankruptcy')
  await expect(page.locator('.cash b')).toHaveText('$0')
  await expect(page.getByText(/Turn 5 ·/)).toBeVisible()
  await press(page, 'Bank')
  await expect(page.locator('.row').filter({ hasText: 'You owe' })).toContainText('$8,000')
})

test('on a share card only the drawer can buy, while another owner sells at the same price', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }, { name: 'Ben', job: 1, dream: 2 }], 0, first)
  g.decks.small = [small.length]
  g.decks.shares = [2]
  g.players[1].assets = [stockLot(2, g.quotes[2], 20)]
  await resume(page, play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first))
  const exchange = page.getByRole('region', { name: 'Exchange' })
  await expect(exchange).toContainText('Only you can buy at this price')
  await press(page, 'Pass on trading')
  await expect(page.getByText('Pass to Ben')).toBeVisible()
  await press(page, 'I’m ready')
  await expect(exchange).toContainText('Sell at this price or keep your units')
  await expect(exchange).toContainText('Ana drew this card, so only they can buy')
  await activate(exchange.getByRole('button', { name: /SUN/ }))
  await expect(button(page, 'Buy')).toBeDisabled()
  await press(page, 'All')
  await expect(page.getByRole('dialog')).toContainText('Loss on sale')
  await checkWidth(page)
  await press(page, 'Sell 20 SUN · $440')
  await expect(page.locator('.cash b')).toHaveText('$3,148')
  await expect(button(page, 'Roll dice')).toBeEnabled()
})

test('a share card previews the order and a partial sale keeps the remaining dividend', async ({ page }) => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  g.players[0].position = 4
  // One share card for the index fund, then a Market card with no property for sale reopens it.
  g.decks.small = [small.length]
  g.decks.shares = [1, 1]
  if (test.info().project.use.hasTouch) await page.setViewportSize({ width: 320, height: 640 })
  await resume(page, play(g, { type: 'roll' }, first))
  await fixedRolls(page)
  await activate(page.getByRole('button', { name: /Small deal/ }))
  const exchange = page.getByRole('region', { name: 'Exchange' })
  await expect(exchange).toContainText('Only you can buy at this price')
  await expect(exchange).toContainText('usually trades between $34 and $76')
  await expect(exchange.getByRole('button')).toHaveCount(1)
  const ticket = exchange.getByRole('button', { name: /BAY/ })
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
  g.decks.small = [small.length]
  g.decks.shares = [1, 1]
  await resume(page, play(g, { type: 'roll' }, first))
  await fixedRolls(page)
  await activate(page.getByRole('button', { name: /Small deal/ }))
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

test('an invite prefills an explicit join, keeps a saved seat safe and reopens the same room', async ({
  page, browser,
}) => {
  const guest = await browser.newPage({ hasTouch: test.info().project.use.hasTouch })
  await page.goto('/?source=menu#join=bad')
  await activate(page.getByText('Play online'))
  await page.getByLabel('Your name').fill('Eva')
  await activate(page.locator('form .primary'))
  const code = (await page.locator('.code').innerText()).trim()
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await press(page, 'Copy link')
  const link = await page.getByRole('textbox').inputValue()
  expect(link).toBe(`${new URL(page.url()).origin}/#join=${code}`)
  await guest.goto(link)
  await expect(guest.getByLabel('Room code')).toHaveValue(code)
  await guest.getByLabel('Your name').fill('Lee')
  await activate(guest.locator('form .primary'))
  await expect(guest.getByText('Waiting for the host to start…')).toBeVisible()
  await expect(guest).toHaveURL(new URL('/', link).href)
  await expect(page.locator('.lobby-players')).toContainText('Players (2/6)', { timeout: 8000 })
  await press(guest, 'Back to menu')
  await guest.goto(`/#join=${code === 'AAAAAAAA' ? 'BBBBBBBB' : 'AAAAAAAA'}`)
  await activate(guest.locator('form .primary'))
  await expect(guest.getByRole('alert')).toContainText(`saved seat in ${code}`)
  await press(guest, 'Back')
  await guest.goto(link)
  await press(guest, `Rejoin ${code}`)
  await expect(guest.locator('.lobby-players')).toContainText('Lee (you)')
  await expect(guest.locator('.lobby-players')).toContainText('Players (2/6)')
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
  await press(next, 'Finances')
  await expect(next.locator('.turn-due')).toHaveCount(0)
  await endTurn(roller)
  await expect(next.locator('nav .turn-due')).toHaveAccessibleDescription('Your turn', { timeout: 8000 })
  await expect(next).toHaveTitle('Your turn | Capital Bay')
  await expect(button(next, 'Finances')).toHaveAttribute('aria-pressed', 'true')
  await press(next, 'Board')
  await expect(next.locator('.actions .roll')).toBeVisible({ timeout: 8000 })
  await next.reload()
  await press(next, `Rejoin ${code}`)
  await press(next, 'Roll dice')
  await expect(next.locator('.postcard')).toBeVisible()
  await endTurn(next)
  await expect(roller.getByText(/Turn 3 ·/)).toBeVisible({ timeout: 8000 })
  await guest.close()
})
