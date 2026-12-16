import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame, finances, play } from '../src/game.ts'
import { incomeScenario, purchasePreview, salePreview, stories } from '../src/investments.ts'
import { developments, large, small, ventures } from '../src/listings.ts'
import { leads, owners } from '../src/tales.ts'

const game = () => createGame([{ name: 'Ana', job: 0, dream: 0 }])

test('preview includes bank interest and rounds the gap up to a permitted credit amount', () => {
  const rolled = play(game(), { type: 'roll' }, () => 0)
  const estimate = purchasePreview(rolled.players[0], rolled.offers[1])
  assert.equal(estimate.shortfall, 2700)
  assert.equal(estimate.loan, 3000)
  assert.equal(estimate.increase, 360)
  const funded = play(rolled, { type: 'borrow', amount: estimate.loan })
  const bought = play(funded, { type: 'buy', index: 1 })
  assert.deepEqual(estimate.after, finances(bought.players[0]))
  assert.equal(estimate.cash, bought.players[0].cash)
  assert.equal(rolled.players[0].credit, 0)
  assert.equal(incomeScenario(rolled.offers[1], 100).remaining, -320)
  const market = play(bought, { type: 'roll' }, (limit) => 2 % limit)
  const preview = salePreview(market, 0)
  assert.equal(preview.profit, 2625)
  const sold = play(market, { type: 'sell', index: 0 })
  assert.deepEqual(preview.after, finances(sold.players[0]))
  assert.equal(preview.cash, sold.players[0].cash)
})
test('receipt keeps the original payday and one-off bill after borrowing and resets at handoff', () => {
  const g = game()
  g.players[0].position = 19
  g.players[0].bonus = 1
  const rolled = play(g, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  const borrowed = play(rolled, { type: 'borrow', amount: 500 })
  assert.deepEqual(borrowed.receipt, {
    opening: 3700,
    flow: 2070,
    paydays: 1,
    bonus: 500,
    event: { name: 'Repair the roof', delta: -850 },
    childAdded: false,
    closing: 5420,
  })
  assert.equal(borrowed.players[0].cash, 5920)
  assert.equal(play(borrowed, { type: 'pass' }).receipt, undefined)
})
test('the half-rent scenario and the actual disruption round the same way', () => {
  const g = game()
  const flat = small[5]
  Object.assign(g.players[0], { assets: [flat], position: 8 })
  const risk = play(g, { type: 'roll' }, () => 0)
  const payday = play(play(risk, { type: 'pass' }), { type: 'roll' }, () => 0)
  const preview = incomeScenario(flat, 50)
  assert.equal(preview.received, flat.income - payday.receipt!.loss!)
  assert.equal(
    payday.players[0].cash - g.players[0].cash,
    finances(game().players[0]).flow + preview.remaining,
  )
})
test('both boards have a story and downside for every listing, and local buyers for every property', () => {
  for (const asset of [...small, ...large, ...ventures, ...developments]) {
    assert.ok(stories[asset.name]?.every(Boolean), asset.name)
    assert.ok(leads[asset.name]?.text, asset.name)
    if (asset.kind === 'Property') assert.ok(owners[asset.name]?.motive, asset.name)
  }
})
