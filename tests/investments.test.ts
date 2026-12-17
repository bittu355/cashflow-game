import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame, finances, play } from '../src/game.ts'
import { incomeScenario, purchasePreview, salePreview, stories } from '../src/investments.ts'
import { developments, large, small, ventures } from '../src/listings.ts'
import { leads, owners } from '../src/tales.ts'

const game = () => createGame([{ name: 'Ana', job: 0, dream: 0 }])
const first = () => 0

test('the size must be chosen before the reveal and both decks cycle without replacement', () => {
  for (const size of ['small', 'large'] as const) {
    let g = game()
    const cards = size === 'small' ? small : large
    const seen = new Set<string>()
    let openings = 0
    for (let i = 0; i < cards.length + (size === 'small' ? 3 : 0); i++) {
      g.players[0].position = 0
      const rolled = play(g, { type: 'roll' }, first)
      assert.deepEqual(rolled.offers, [])
      assert.throws(() => play(rolled, { type: 'buy', index: 0 }))
      const reveal = play(rolled, { type: 'draw', size }, first)
      assert.ok(reveal.story?.text && reveal.story?.title)
      assert.throws(() => play(reveal, { type: 'draw', size: 'large' }))
      if (reveal.exchange) openings++
      else {
        assert.equal(reveal.offers.length, 1)
        seen.add(reveal.offers[0].name)
      }
      g = play(reveal, { type: 'pass' }, first)
    }
    assert.deepEqual(seen, new Set(cards.map((a) => a.name)))
    assert.equal(openings, size === 'small' ? 3 : 0)
  }
})

test('preview includes bank interest and rounds the gap up to a permitted credit amount', () => {
  const rolled = play(play(game(), { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
  const estimate = purchasePreview(rolled.players[0], rolled.offers[0])
  assert.equal(estimate.shortfall, 2670)
  assert.equal(estimate.loan, 3000)
  assert.equal(estimate.increase, 270)
  assert.throws(() => play(rolled, { type: 'buy', index: 0 }))
  const funded = play(rolled, { type: 'borrow', amount: estimate.loan })
  const bought = play(funded, { type: 'buy', index: 0 })
  assert.deepEqual(estimate.after, finances(bought.players[0]))
  assert.equal(estimate.cash, bought.players[0].cash)
  assert.equal(rolled.players[0].credit, 0)
  assert.equal(incomeScenario(rolled.offers[0], 100).remaining, -320)
  assert.throws(() => play(bought, { type: 'sell', index: 0 }))
  const market = play(bought, { type: 'roll' }, (limit) => limit === 6 ? 4 : 0)
  const preview = salePreview(market, 0)
  assert.equal(preview.profit, 869)
  const sold = play(market, { type: 'sell', index: 0 })
  assert.deepEqual(preview.after, finances(sold.players[0]))
  assert.equal(preview.cash, sold.players[0].cash)
  assert.equal(sold.players[0].credit, 3000)
})

test('receipt keeps the original payday and one-off bill after borrowing and resets at handoff', () => {
  const g = game()
  g.players[0].position = 19
  const rolled = play(g, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  const borrowed = play(rolled, { type: 'borrow', amount: 500 })
  assert.deepEqual(borrowed.receipt, {
    opening: 3730,
    flow: 1630,
    paydays: 1,
    extra: 0,
    updates: [],
    event: { name: 'Repair the roof', delta: -850 },
    childAdded: false,
    closing: 4510,
  })
  assert.equal(borrowed.players[0].cash, 5010)
  assert.equal(play(borrowed, { type: 'pass' }).receipt, undefined)
})

test('the half-rent scenario and the actual disruption round the same way', () => {
  const g = game()
  const flat = small[5]
  Object.assign(g.players[0], { assets: [flat], position: 8 })
  const risk = play(g, { type: 'roll' }, () => 0)
  const payday = play(play(risk, { type: 'pass' }), { type: 'roll' }, (n) => n === 6 ? 4 : 0)
  const preview = incomeScenario(flat, 50)
  assert.equal(preview.received, flat.income - payday.receipt!.loss!)
  assert.equal(
    payday.players[0].cash - g.players[0].cash,
    finances(game().players[0]).flow + preview.remaining,
  )
})

test('interest runs during restoration; a startup can close and never pay a dividend', () => {
  const g = game()
  const p = g.players[0]
  const base = finances(p)
  Object.assign(p, { position: 6, pass: 1, assets: [small[12], small[2]] })
  assert.equal(finances(p).flow, base.flow - 96)
  const missed = play(g, { type: 'roll', dice: 2 }, (n) => n === 6 ? 3 : 0)
  const opened = play(g, { type: 'roll', dice: 2 }, (n) => n === 6 ? 3 : 1)
  assert.equal(missed.receipt?.paydays, 2)
  assert.equal(missed.players[0].cash, p.cash + 2 * (base.flow - 96))
  assert.equal(opened.players[0].cash, missed.players[0].cash)
  assert.equal(missed.players[0].assets.length, 1)
  assert.equal(finances(missed.players[0]).flow, base.flow + 219)
  assert.equal(finances(opened.players[0]).flow, base.flow + 219 + 225)
  assert.equal(finances(opened.players[0]).worth - finances(missed.players[0]).worth, 900)
  assert.equal(p.assets[0].remaining, 2)
})

test('a deposit is redeemable at face value and a partnership buyout settles for all owners', () => {
  const g = createGame([{ name: 'A', job: 0, dream: 1 }, { name: 'B', job: 1, dream: 2 }], 0, first)
  g.market = 122
  g.players[0].position = 3
  g.players[0].assets = [small[1], small[13]]
  g.players[1].assets = [small[13]]
  g.decks.market = [5]
  const redeemed = play(g, { type: 'sell', index: 0 })
  assert.equal(redeemed.players[0].lastChange?.cash, 1500)
  assert.equal(redeemed.players[0].lastChange?.worth, 0)
  const buyout = play(redeemed, { type: 'roll' }, first)
  for (const p of buyout.players) {
    assert.deepEqual(p.assets, [])
    assert.equal(p.lastChange?.cash, 1690)
    assert.equal(p.lastChange?.worth, -910)
    assert.equal(p.lastChange?.flow, -215)
  }
})

test('both boards have a story and downside for every listing, and local buyers for every property', () => {
  for (const asset of [...small, ...large, ...ventures, ...developments]) {
    assert.ok(stories[asset.name]?.every(Boolean), asset.name)
    assert.ok(leads[asset.name]?.text, asset.name)
    if (asset.kind === 'Property') assert.ok(owners[asset.name]?.motive, asset.name)
  }
})
