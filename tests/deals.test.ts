import assert from 'node:assert/strict'
import test from 'node:test'
import { accounts, changes, createGame, finances, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { purchasePreview } from '../src/investments.ts'
import { small } from '../src/listings.ts'

const first = () => 0
const ana = { name: 'Ana', job: 0, dream: 0 }
const ben = { name: 'Ben', job: 1, dream: 1 }
function house(cash = 3000, shared = false) {
  const g = createGame(shared ? [ana, ben] : [ana], 0, first)
  g.players[0].cash = cash
  if (shared) g.players[1].cash = 4200
  g.decks.large = [4]
  return play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
}

const result = (g: Game) => g.moments!.at(-1)!.decision!
const buy = { type: 'buy', index: 0 } as const

test('a financed house reconciles both moves without overwriting the purchase posting', () => {
  for (const [cash, monthly, reserve] of [[3000, -15, 0], [3999, -15, 999], [4000, 85, 0], [15000, 485, 7000]]) {
    const offer = house(cash)
    const before = offer.players[0]
    const preview = purchasePreview(before, offer.offers[0])
    const financed = preview.loan ? play(offer, { type: 'borrow', amount: preview.loan }) : offer
    const closed = play(JSON.parse(JSON.stringify(financed)), buy)
    const p = closed.players[0]
    const side = result(closed).sides[0]
    assert.equal(side.after.flow - side.before.flow, monthly)
    assert.equal(side.after.cash, reserve)
    assert.equal(side.after.worth, side.before.worth)
    assert.deepEqual(side.entries, changes(accounts(before), accounts(p)))
    assert.deepEqual(finances(p), preview.after)
    assert.equal(p.lastChange?.flow, 485)
    assert.equal(closed.deal, undefined)
    assert.equal(result(closed).id, offer.last!.n)
    assert.equal(closed.reports![0].bought, 1)
  }
})

test('credit stays on a pass, timing out is not a pass, and a legacy offer has no invented baseline', () => {
  const offer = house()
  const funded = play(offer, { type: 'borrow', amount: 5000 })
  const passed = play(funded, { type: 'pass' })
  const side = result(passed).sides[0]
  assert.deepEqual([side.after.cash, side.after.credit, side.after.flow], [8000, 5000, 1130])
  assert.equal(result(passed).outcome, 'passed')
  const skipped = play(funded, { type: 'timeout' })
  assert.equal(result(skipped).outcome, 'timeout')
  assert.equal(skipped.reports![0].passed, 0)
  delete funded.deal
  delete funded.reports
  const legacy = play(funded, buy)
  assert.equal(result(legacy), undefined)
  assert.equal(finances(legacy.players[0]).flow, 1615)
})

test('a binding counter reports the buyer and referrer separately, including a rejected loan', () => {
  const offered = play(house(3000, true), { type: 'refer', to: 1, fee: 250 })
  const funded = play(offered, { type: 'borrow', amount: 4000 })
  const revised = play(funded, { type: 'revise', fee: 200 })
  const accepted = play(revised, { type: 'accept' })
  const receipt = result(accepted)
  assert.equal(accepted.last?.seat, 0)
  assert.equal(receipt.buyer, 1)
  assert.equal(receipt.fee, 200)
  assert.deepEqual(receipt.sides.map(({ seat, before, after }) =>
    [seat, after.cash, after.flow - before.flow, after.worth - before.worth]),
  [[0, 3200, 0, 200], [1, 0, 85, -200]])
  assert.deepEqual(receipt.sides[1].entries, changes(accounts(offered.players[1]), accounts(accepted.players[1])))
  assert.equal(accepted.reports![0].fees, 200)
  assert.equal(accepted.reports![1].bought, 1)
  const declined = result(play(revised, { type: 'pass' }))
  assert.equal(declined.fee, 0)
  assert.equal(declined.sides[1].after.cash, 8200)
  assert.equal(declined.sides[1].after.credit, 4000)
  assert.equal(declined.outcome, 'declined')
})

test('unrelated repayments and redemptions count once, even when earlier moves fall out of History', () => {
  const g = createGame([ana])
  Object.assign(g.players[0], { credit: 1000, cash: 3000, assets: [small[1]] })
  g.decks.large = [4]
  const offer = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
  let current = play(offer, { type: 'sell', index: 0 })
  for (let i = 0; i < 13; i++) {
    current = play(current, { type: 'borrow', amount: 1000 })
    current = play(current, { type: 'repay', debt: 'credit', amount: 1000 })
  }
  const closed = play(play(current, { type: 'borrow', amount: 4000 }), buy)
  const side = result(closed).sides[0]
  assert.deepEqual(side.entries, changes(accounts(offer.players[0]), accounts(closed.players[0])))
  assert.equal(side.after.flow - side.before.flow, 45)
  assert.equal(closed.moments?.length, 24)
})
