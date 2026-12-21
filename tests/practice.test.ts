import assert from 'node:assert/strict'
import test from 'node:test'
import { finances, milestones, play } from '../src/game.ts'
import { dealPreview } from '../src/investments.ts'
import { dreamPort } from '../src/landing.ts'
import { clubCase, firstTrain, partnership, practiceDeal } from '../src/practice.ts'

test('each practice deal starts on the actual card with a matching opening statement', () => {
  for (const [start, expected] of [[3000, -15], [4000, 85], [15000, 485]]) {
    const g = practiceDeal(start)
    const offer = dealPreview(g)
    assert.equal(offer.asset.price + offer.asset.mortgage, 20500)
    assert.equal(offer.combined, expected)
    assert.equal(g.players[0].history[0].worth, offer.before.worth)
    assert.equal(g.receipt?.closing, start)
  }
  const offer = practiceDeal('referral')
  assert.equal(offer.players[offer.active].name, 'Ben')
  assert.equal(dealPreview(offer).loan, 5000)
  const funded = play(offer, { type: 'borrow', amount: 4000 })
  const accepted = play(play(funded, { type: 'revise', fee: 200 }), { type: 'accept' })
  assert.deepEqual(accepted.players.map(p => p.cash), [3200, 0])
  const debt = practiceDeal('debt')
  assert.equal(dealPreview(debt).increase, 75)
  const repaid = play(debt, { type: 'repay', debt: 'credit', amount: 1000 })
  assert.equal(finances(repaid.players[0]).flow - finances(debt.players[0]).flow, 100)
})

test('the rush only changes temporary margins; a locked gate or a shortfall blocks the permit', () => {
  const run = (days: number) => firstTrain('permit', 2000, true, days, 6)
  assert.equal(run(10).extra, 40)
  assert.equal(run(4).extra, -32)
  assert.equal(run(4).cash, 120)
  assert.equal(run(4).closing, 168)
  assert.equal(run(4).monthly, 105)
  assert.equal(firstTrain('permit', 2000, true, 10, 4).extra, 0)
  assert.equal(firstTrain('permit', 1820, true, 10, 4).possible, false)
  for (const plan of ['permit', 'split'] as const)
    assert.equal(firstTrain(plan, 2000, false, 10, 6).possible, false)
  const split = firstTrain('split', 1820, true, 4, 6)
  assert.deepEqual([split.cash, split.closing, split.extra, split.operator], [20, 44, 24, -56])
  const restock = firstTrain('restock', 1820, false, 10, 6)
  assert.deepEqual([restock.cash, restock.extra, restock.monthly], [1780, 20, 0])
  const sports = firstTrain('sports', 2000, true, 10, 6)
  assert.deepEqual([sports.cash, sports.extra, sports.monthly], [0, 0, 140])
})

test('partners split a fixed payout and sale without creating money in rounding', () => {
  const [a, b] = partnership(33)
  assert.equal(a.monthly + b.monthly, 250)
  assert.equal(a.proceeds + b.proceeds, 1500)
  assert.equal(a.result + b.result, 450)
})

test('the Club exercise reaches the same port with two different cash and income outcomes', () => {
  const { city, offer } = clubCase()
  assert.ok(milestones(city.players[0]).ready)
  const sail = (buy: boolean) => play(play(offer, buy ? { type: 'buy', index: 0 } : { type: 'pass' }),
    { type: 'roll' }, () => 2)
  const keep = sail(false)
  const expand = sail(true)
  const dream = keep.players[0].dream
  assert.equal(keep.players[0].position, dreamPort(dream))
  assert.equal(expand.receipt?.paydays, 2)
  assert.equal(play(keep, { type: 'dream', index: dream }).winner, 0)
  assert.throws(() => play(expand, { type: 'dream', index: dream }), /Not enough cash/)
  assert.equal(finances(expand.players[0]).flow - finances(keep.players[0]).flow, 12000)
})
