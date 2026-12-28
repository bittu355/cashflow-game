import assert from 'node:assert/strict'
import test from 'node:test'
import { accounts, botMove, createGame, finances, play } from '../src/game.ts'
import { marketContract, position, redemption, stockLot, trade } from '../src/exchange.ts'
import { salePreview } from '../src/investments.ts'
import { small } from '../src/listings.ts'

const first = () => 0
const sam = { name: 'Sam', job: 0, dream: 0 }
const pair = () => createGame([sam, { ...sam, name: 'Lou' }], 0, first)

test('only the player who draws a share card may buy; anyone who holds it may sell, even while missing turns or after quitting', () => {
  const g = createGame([sam, ...['B', 'C', 'D'].map((name) => ({ ...sam, name }))], 0, first)
  const lot = stockLot(1, g.quotes[1], 5)
  Object.assign(g.players[1], { skip: 2, assets: [lot] })
  Object.assign(g.players[2], { freeAt: 40000, assets: [lot] })
  g.decks.small = [small.length]
  g.decks.shares = [1]
  const bell = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
  assert.equal(bell.featured, 1)
  assert.deepEqual(bell.queue, [1, 2])
  assert.throws(() => play(bell, { type: 'trade', security: 0, quantity: 3 }))
  const next = play(bell, { type: 'trade', security: 1, quantity: 3 })
  assert.equal(next.players[0].journey[0].title, 'First investment: Whole market fund')
  assert.deepEqual([next.turn, next.active, next.roller], [1, 1, 0])
  assert.equal(finances(next.players[0]).flow, finances(g.players[0]).flow + 6)
  assert.equal(next.players[0].cash, g.players[0].cash - 3 * bell.quotes[1].price)
  assert.throws(() => play(next, { type: 'draw', size: 'small' }))
  assert.throws(() => play(next, { type: 'trade', security: 1, quantity: 1 }), /drew this card/)
  assert.throws(() => play(next, { type: 'trade', security: 1, quantity: -6 }))
  const sold = play(next, { type: 'trade', security: 1, quantity: -5 })
  assert.deepEqual([sold.turn, sold.active, sold.roller], [1, 2, 0])
  const end = play(sold, { type: 'pass' })
  assert.deepEqual([end.turn, end.active, end.roller, end.players[1].skip], [3, 2, 2, 1])
  assert.equal(end.players[1].cash, g.players[1].cash + 5 * bell.quotes[1].price)
  assert.deepEqual(end.players[1].assets, [])
  assert.equal(end.featured, undefined)
  assert.throws(() => play(end, { type: 'trade', security: 1, quantity: 1 }))
})

test('partial sales use the oldest units first and book the realised gain, not the proceeds', () => {
  const g = pair()
  const p = g.players[0]
  const q = g.quotes[1]
  const one = trade(p, 1, { ...q, price: 42 }, 10).after
  const two = trade(one, 1, { ...q, price: 58 }, 5).after
  const ticket = trade(two, 1, q, -11)
  assert.deepEqual(position(ticket.after, 1), { units: 4, cost: 232 })
  assert.equal(ticket.profit, 72)
  assert.equal(finances(ticket.after).worth, finances(p).worth + 72)
  assert.equal(ticket.after.cash, two.cash + 550)
  assert.equal(accounts(ticket.after).income['Whole market fund dividend'], 8)
  assert.throws(() => trade(two, 1, q, -16))
})

test('a shared split and consolidation preserve price, dividends and basis, paying out odd units', () => {
  const g = pair()
  g.players[1].assets = [stockLot(1, { ...g.quotes[1], price: 34 }, 3)]
  // The last small-deal card is the split. The same card comes up for each player in turn.
  g.decks.small = [small.length + 22, small.length + 22]
  const split = (n: number) => n === 5 ? 1 : 0
  const bell = play(play(g, { type: 'roll' }, split), { type: 'draw', size: 'small' }, split)
  const lot = bell.players[1].assets[0]
  assert.deepEqual([lot.units, lot.price, lot.income, bell.quotes[1].price], [6, 102, 6, 17])
  assert.equal(g.players[1].assets[0].units, 3)
  assert.deepEqual([bell.featured, bell.queue], [1, [1]])
  const tradeIn = play(play(bell, { type: 'pass' }), { type: 'trade', security: 1, quantity: -1 })
  assert.deepEqual(position(tradeIn.players[1], 1), { units: 5, cost: 85 })
  const reverse = play(play(tradeIn, { type: 'roll' }, split), { type: 'draw', size: 'small' }, split)
  assert.equal(reverse.quotes[1].split, false)
  assert.deepEqual(position(reverse.players[1], 1), { units: 2, cost: 68 })
  assert.equal(reverse.players[1].cash - tradeIn.players[1].cash, 17)
  assert.equal(finances(reverse.players[1]).worth, finances(tradeIn.players[1]).worth)
})

test('a referral counter binds both players to one transfer, never a free fee or extra turn', () => {
  const g = play(play(pair(), { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
  const pending = play(g, { type: 'refer', fee: 500, to: 1 })
  assert.equal(pending.active, 1)
  assert.equal(pending.players[0].cash, g.players[0].cash)
  assert.throws(() => play(pending, { type: 'refer', fee: 100, to: 0 }))
  const counter = play(pending, { type: 'revise', fee: 225 })
  assert.equal(counter.active, 0)
  assert.throws(() => play(counter, { type: 'buy', index: 0 }))
  const declined = play(counter, { type: 'pass' })
  assert.deepEqual(declined.players, g.players)
  const bought = play(counter, { type: 'accept' })
  assert.deepEqual([bought.active, bought.turn, bought.roller], [1, 2, 1])
  assert.equal(bought.players[0].cash, g.players[0].cash + 225)
  assert.equal(bought.players[1].cash, g.players[1].cash - small[0].price - 225)
  assert.equal(bought.players[0].lastChange?.worth, 225)
  assert.equal(bought.players[1].lastChange?.worth, -225)
  assert.equal(bought.players[1].assets[0].name, small[0].name)
  assert.throws(() => play(bought, { type: 'accept' }))
  assert.equal(play(pending, { type: 'buy', index: 0 }).players[0].cash, g.players[0].cash + 500)
})

test('an idle responder only forfeits their own trading window', () => {
  const g = createGame([sam, { ...sam, name: 'Jo' }], 1, first)
  g.decks.small = [small.length]
  for (const p of g.players.slice(1)) p.assets = [stockLot(0, g.quotes[0], 2)]
  const firstOrder = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
  assert.deepEqual(firstOrder.queue, [1, 2])
  const pending = play(firstOrder, { type: 'pass' })
  const skipped = play(pending, { type: 'timeout' })
  assert.deepEqual([skipped.roller, skipped.active, skipped.turn], [0, 2, 1])
  const bot = play(skipped, botMove(skipped))
  assert.deepEqual([bot.roller, bot.active, bot.turn], [1, 1, 2])
})

test('optional contracts have bounded outcomes and settle before a new order or split', () => {
  const g = pair()
  g.decks.small = [small.length, small.length]
  const bell = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
  const move = { type: 'contract', security: 0, kind: 'Call' } as const
  assert.throws(() => play(bell, move))
  bell.lab = true
  assert.throws(() => play(bell, { ...move, security: 1 }))
  const investor = bell.players[0]
  const opened = play(bell, move)
  const c = opened.players[0].contract!
  assert.equal(finances(opened.players[0]).worth, finances(investor).worth)
  const rng = (n: number) => n === 6 ? 0 : n - 1
  const next = play(play(opened, { type: 'roll' }, rng), { type: 'draw', size: 'small' }, rng)
  assert.notEqual(next.featured, 0)
  assert.equal(next.players[0].contract, undefined)
  assert.equal(next.players[0].cash, investor.cash - c.cost + redemption(c, next.quotes[0].price))
  assert.match(next.settlements?.[0] ?? '', /WAKE Call paid/)
  const q = g.quotes[0]
  for (const kind of ['Call', 'Put', 'Straddle', 'Short'] as const) {
    const contract = marketContract(0, q, kind)
    const low = redemption(contract, 6)
    const high = redemption(contract, 68)
    assert.equal(low > contract.cost, kind !== 'Call')
    assert.equal(high > contract.cost, kind === 'Call' || kind === 'Straddle')
    assert.ok(Math.min(low, high) >= 0)
  }
})

test('a property swap pays off the old loan and books the new one, or changes nothing', () => {
  const g = pair()
  g.players[0].position = 5
  g.players[0].assets = [small[5]]
  const offer = play(g, { type: 'roll' }, first)
  const swap = { type: 'swap', index: 0 } as const
  assert.throws(() => play(offer, swap))
  g.lab = true
  const lab = play(g, { type: 'roll' }, first)
  const estimate = salePreview(lab, 0, true)
  assert.equal(estimate.proceeds, 2999)
  assert.equal(estimate.cash, g.players[0].cash + 2999 - 2400)
  const completed = play(lab, swap)
  assert.equal(completed.active, 1)
  assert.deepEqual(finances(completed.players[0]), estimate.after)
  assert.deepEqual(completed.players[0].lastChange?.entries, estimate.entries)
  assert.equal(completed.players[0].assets[0].name, 'Parking spaces')
  assert.equal(completed.players[0].assets[0].mortgage, 3000)
  lab.market = 89
  lab.players[0].cash = 0
  assert.throws(() => play(lab, swap))
  assert.equal(lab.players[0].assets[0].name, 'Two-bed condo')
  assert.equal(lab.players[0].cash, 0)
})
