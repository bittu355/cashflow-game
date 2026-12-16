import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accounts,
  createGame,
  disruptionCost,
  finances,
  milestones,
  play,
  saleQuote,
} from '../src/game.ts'
import { purchasePreview, salePreview } from '../src/investments.ts'
import { currentSpace, harbor, track } from '../src/landing.ts'
import { developments, large, quote, small, ventures } from '../src/listings.ts'

const kit = { name: 'Kit', job: 0, dream: 0 }
const first = () => 0
const rent = {
  name: 'Garden flat',
  kind: 'Property' as const,
  price: 2700,
  mortgage: 5000,
  income: 3600,
}
function covered() {
  const g = createGame([kit])
  g.players[0].assets = [rent]
  g.players[0].position = 4
  return g
}

test('income alone cannot promote; follow two real paydays with enough unborrowed cash', () => {
  let g = play(covered(), { type: 'roll' }, first)
  assert.equal(g.players[0].coveredPaydays, 1)
  assert.equal(g.players[0].freeAt, null)
  g = play(g, { type: 'borrow', amount: 500 })
  assert.equal(g.players[0].coveredPaydays, 1)
  g = play(g, { type: 'pass' })
  assert.equal(g.players[0].freeAt, null)
  g = play(g, { type: 'roll' }, (limit) => 4 % limit)
  assert.equal(g.players[0].coveredPaydays, 2)
  assert.equal(g.players[0].freeAt, null)
  const f = finances(g.players[0])
  g.players[0].cash = f.expenses + 499
  assert.equal(play(g, { type: 'pass' }).players[0].freeAt, null)
  g.players[0].cash++
  const next = play(g, { type: 'pass' })
  const p = next.players[0]
  assert.equal(p.freeAt, 3500)
  assert.equal(p.position, 0)
  assert.equal(p.lastChange?.transition, 'entered')
  assert.equal(track(p), harbor)
  assert.equal(accounts(p).income.Salary, 0)
  assert.equal(accounts(p).expenses.Taxes, 0)
  assert.throws(() => play(next, { type: 'borrow', amount: 500 }))
  const sale = salePreview(next, 0)
  const sold = play(next, { type: 'sell', index: 0 })
  assert.equal(sold.players[0].freeAt, null)
  assert.equal(sold.players[0].coveredPaydays, 0)
  assert.equal(sold.players[0].position, 0)
  assert.equal(sold.players[0].lastChange?.transition, 'returned')
  assert.deepEqual(finances(sold.players[0]), sale.after)
  assert.equal(finances(sold.players[0]).flow, 2045)
})

test('crossing two paydays handles a disruption only once and resets coverage before counting again', () => {
  const g = covered()
  const p = g.players[0]
  p.position = 8
  p.coveredPaydays = 1
  const risk = play(g, { type: 'roll' }, first)
  assert.equal(risk.players[0].disruption, 'Property')
  assert.equal(risk.players[0].coveredPaydays, 1)
  assert.deepEqual(disruptionCost(risk.players[0]), { loss: 1800, protection: 900 })
  const protectedGame = play(risk, { type: 'protect' })
  assert.equal(protectedGame.players[0].cash, p.cash - 900)
  assert.equal(protectedGame.players[0].disruption, undefined)
  assert.throws(() => play(protectedGame, { type: 'protect' }))
  const wait = play(risk, { type: 'pass' })
  const lucky = play(wait, { type: 'roll' }, (n) => n - 1)
  assert.equal(lucky.receipt?.loss, 0)
  assert.equal(lucky.players[0].coveredPaydays, 2)
  const next = play(wait, { type: 'roll' }, (n) => (n === 2 ? 0 : n - 1))
  assert.equal(next.receipt?.loss, 1800)
  assert.equal(next.receipt?.paydays, 2)
  assert.equal(next.players[0].cash, p.cash + 2 * finances(p).flow - 1800)
  assert.equal(next.players[0].disruption, undefined)
  assert.equal(next.players[0].coveredPaydays, 1)
  assert.equal(play(protectedGame, { type: 'roll' }, (n) => n - 1).players[0].coveredPaydays, 2)
})

test('a property bid follows one lot through other sales; negotiating once changes the actual net price', () => {
  const g = createGame([kit])
  g.players[0].assets = [small[1], small[5], small[5]]
  const market = play(g, { type: 'roll' }, (n) => n - 1)
  assert.equal(currentSpace(market.players[0]), 'Buyer')
  assert.equal(market.bid?.index, 2)
  assert.equal(saleQuote(market, 1).premium, 0)
  const adjusted = play(market, { type: 'sell', index: 0 })
  assert.equal(adjusted.bid?.index, 1)
  const refused = play(adjusted, { type: 'counter' }, () => 1)
  assert.equal(refused.bid?.status, 'withdrawn')
  assert.equal(saleQuote(refused, 1).offer, 7700)
  assert.throws(() => play(refused, { type: 'counter' }))
  const raised = play(adjusted, { type: 'counter' }, first)
  assert.equal(raised.bid?.status, 'raised')
  assert.throws(() => play(raised, { type: 'counter' }))
  const preview = salePreview(raised, 1)
  assert.equal(preview.offer, 9702)
  assert.equal(preview.fee, 194)
  assert.equal(preview.proceeds, 4508)
  assert.equal(preview.profit, 1808)
  const sold = play(raised, { type: 'sell', index: 1 })
  assert.deepEqual(finances(sold.players[0]), preview.after)
  assert.equal(sold.bid?.status, 'sold')
  assert.equal(saleQuote(sold, 0).offer, 7700)
  assert.equal(play(market, { type: 'pass' }).bid, undefined)
  assert.equal(play(market, { type: 'timeout' }).story, undefined)
})

test('buyers tour different properties and a second sale cannot rewrite the first ending', () => {
  const g = createGame([kit])
  g.players[0].assets = [small[5], small[7]]
  g.players[0].position = 5
  const firstBid = play(g, { type: 'roll' }, first)
  const next = play(play(firstBid, { type: 'pass' }), { type: 'roll' }, (n) => (n === 6 ? 4 : 0))
  assert.equal(firstBid.bid?.index, 0)
  assert.equal(next.bid?.index, 1)
  const sold = play(next, { type: 'sell', index: 1 })
  const both = play(sold, { type: 'sell', index: 0 })
  assert.match(both.bid?.closing ?? '', /yellow cab/)
  assert.match(both.players[0].lastChange?.closing ?? '', /tomatoes/)
})

test('sale prices reflect changes since the actual purchase, not a free profit in a high market', () => {
  const g = createGame([kit])
  g.market = 114
  const bought = play(play(g, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.equal(saleQuote(bought, 0).profit, 0)
  for (const a of [...small, ...large, ...ventures, ...developments]) {
    const low = quote({ ...a, boughtAt: 114 }, 86)
    assert.ok(low.proceeds > 0, `even a forced sale must release cash: ${a.name}`)
    assert.ok(low.profit < 0)
  }
})

test('both circuits have a repeatable story for every landing and pay on the correct spaces', () => {
  for (const club of [false, true]) {
    const g = covered()
    const p = g.players[0]
    if (club) p.freeAt = 3500
    const board = track(p)
    for (let i = 0; i < board.spaces.length; i++) {
      p.position = i
      const rolled = play(g, { type: 'roll' }, first)
      const index = (i + 1) % board.spaces.length
      const space = board.spaces[index]
      assert.equal(rolled.players[0].position, index)
      assert.ok(rolled.story?.title && rolled.story?.text, space)
      assert.deepEqual(rolled.story, play(g, { type: 'roll' }, first).story)
      assert.equal(rolled.receipt?.paydays, Number(space === 'Payday' || space === 'Payout'))
      if (space === 'Venture' || space === 'Payout') {
        assert.ok(rolled.offers.every((a) => a.price >= 8500))
        assert.equal(rolled.offers[0].kind, 'Business')
      }
    }
  }
})

test('different player tracks stay independent across a purchase and a room handoff', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }])
  const p = g.players[0]
  p.assets = [rent]
  p.coveredPaydays = 2
  p.cash = 30000
  const rolled = play(g, { type: 'roll' }, first)
  const preview = purchasePreview(rolled.players[0], rolled.offers[0])
  assert.ok(preview.entering)
  const bought = play(rolled, { type: 'buy', index: 0 })
  assert.deepEqual(finances(bought.players[0]), preview.after)
  assert.equal(bought.active, 1)
  assert.equal(bought.players[1].freeAt, null)
  assert.equal(milestones(bought.players[0]).canFund, false)
  const other = play(bought, { type: 'roll' }, first)
  assert.equal(currentSpace(other.players[1]), 'Deal')
  const club = play(play(other, { type: 'pass' }), { type: 'roll' }, first)
  assert.equal(currentSpace(club.players[0]), 'Venture')
  assert.equal(club.players[1].position, 1)
})
