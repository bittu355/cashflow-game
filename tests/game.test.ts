import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accounts, availableCredit, botMove, createGame, finances, jobs, moveSchema, play, total,
} from '../src/game.ts'
import { small } from '../src/listings.ts'

const me = { name: 'Kit', job: 0, dream: 1 }
const first = () => 0
const duo = () => createGame([me, { ...me, name: 'Lee' }], 0, first)

test('the first payday and one-off savings reconcile for every household', () => {
  for (const [job, career] of jobs.entries()) {
    const p = createGame([{ ...me, job }]).players[0]
    const rows = accounts(p)
    const f = finances(p)
    assert.equal(p.cash, career.savings + career.salary - total(rows.expenses))
    assert.equal(f.income, 0)
    assert.equal(f.worth, p.cash - p.card - p.education - p.store)
    assert.ok(f.flow > 0)
    const stressed = { ...p, children: 3, credit: availableCredit(p) }
    assert.ok(finances(stressed).flow < 0, career.name)
    assert.equal(availableCredit(stressed), 0)
  }
  const g = createGame([{ ...me, name: 'Marina Bot', job: -1 }], 5, first)
  assert.equal(new Set(g.players.map((p) => p.name)).size, 6)
  assert.equal(new Set(g.players.map((p) => p.job)).size, 6)
  assert.equal(g.players.filter((p) => p.bot).length, 5)
  assert.throws(() => createGame([me], 6))
})

test('a ferry pass grants two choices of dice, not a cash bonus, including wraparound', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 15
  assert.throws(() => play(g, { type: 'roll', dice: 2 }))
  const donated = play(play(g, { type: 'roll' }, first), { type: 'give' })
  assert.equal(donated.players[0].cash, p.cash - 450)
  const next = play(donated, { type: 'roll', dice: 2 }, (limit) => limit - 1)
  assert.deepEqual(next.dice, [6, 6])
  assert.equal(next.players[0].cash, p.cash - 450 + 2 * finances(p).flow)
  assert.equal(next.players[0].pass, 1)
  assert.throws(() => play(next, { type: 'roll' }))
  const last = play(play(next, { type: 'pass' }), { type: 'roll', dice: 1 }, first)
  assert.equal(last.players[0].pass, 0)
  assert.throws(() => play(play(last, { type: 'pass' }), { type: 'roll', dice: 2 }))
  assert.equal(p.position, 15)
})

test('bank credit is repayable in steps; personal debts require a full payoff', () => {
  const g = createGame([me])
  const f = finances(g.players[0])
  const loan = play(g, { type: 'borrow', amount: 1500 })
  assert.equal(finances(loan.players[0]).worth, f.worth)
  assert.equal(finances(loan.players[0]).flow, f.flow - 120)
  assert.throws(() => play(loan, { type: 'borrow', amount: 15500 }))
  assert.throws(() => play(loan, { type: 'repay', debt: 'card', amount: 500 }))
  assert.throws(() => play(loan, { type: 'repay', debt: 'credit', amount: 750 }))
  const partial = play(loan, { type: 'repay', debt: 'credit', amount: 500 })
  assert.equal(partial.players[0].credit, 1000)
  assert.equal(partial.players[0].lastChange?.flow, 40)
  const paid = play(partial, { type: 'repay', debt: 'card' })
  assert.equal(finances(paid.players[0]).worth, f.worth)
  assert.equal(finances(paid.players[0]).flow, f.flow + 40)
  assert.equal(paid.active, 0)
  assert.equal(paid.turn, 1)
})

test('a mandatory purchase can be financed once, reversing cash but not the loss', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 11
  g.decks.spending = [3]
  const billed = play(g, { type: 'roll' }, first)
  assert.equal(billed.players[0].cash, p.cash - 5800)
  assert.throws(() => play(billed, { type: 'pass' }))
  const financed = play(billed, { type: 'finance' })
  assert.equal(financed.players[0].cash, p.cash)
  assert.equal(financed.players[0].consumer, 5800)
  assert.equal(finances(financed.players[0]).flow, finances(p).flow - 174)
  assert.equal(finances(financed.players[0]).worth, finances(p).worth - 5800)
  assert.throws(() => play(financed, { type: 'finance' }))
  assert.equal(financed.receipt?.closing, p.cash - 5800)
})

test('a layoff charges the uncovered month, cancels the pass and training saves one turn', () => {
  const g = duo()
  const p = g.players[0]
  p.position = 9
  p.pass = 2
  const paused = play(g, { type: 'roll' }, first)
  assert.equal(paused.players[0].cash, p.cash - 2820)
  assert.deepEqual([paused.players[0].pass, paused.players[0].skip], [0, 2])
  assert.equal(accounts(paused.players[0]).income.Salary, 0)
  assert.equal(accounts(paused.players[0]).expenses.Taxes, 0)
  let next = play(paused, { type: 'train' })
  assert.equal(next.players[0].cash, p.cash - 2820 - 850)
  assert.equal(next.players[0].skip, 1)
  for (let i = 0; i < 2; i++) {
    assert.equal(next.active, 1)
    next = play(play(next, { type: 'roll' }, first), { type: 'pass' })
  }
  assert.equal(next.active, 0)
  assert.equal(next.turn, 5)
  assert.equal(finances(next.players[0]).flow, finances(p).flow)
  assert.equal(next.players[0].lastChange?.title, 'Back at work')
})

test('a shift is temporary relief and a workout requires liquidation and restricts new debt', () => {
  const g = createGame([me])
  const p = g.players[0]
  Object.assign(p, { cash: -2000, credit: 6000, assets: [small[5]] })
  assert.throws(() => play(g, { type: 'roll' }))
  assert.throws(() => play(g, { type: 'restructure' }))
  const shift = play(g, { type: 'shift' })
  assert.equal(shift.players[0].cash, 160)
  assert.equal(finances(shift.players[0]).flow, finances(p).flow)
  assert.throws(() => play(shift, { type: 'shift' }))
  const worked = play(play(shift, { type: 'roll' }, first), { type: 'pass' })
  assert.equal(worked.turn, 3)
  const sold = play(g, { type: 'sell', index: 0 })
  assert.equal(sold.players[0].cash, -380)
  const restored = play(sold, { type: 'restructure' })
  assert.equal(restored.turn, 4)
  const fresh = restored.players[0]
  assert.deepEqual([fresh.cash, fresh.card, fresh.vehicle, fresh.store, fresh.credit], [3600, 1000, 3000, 250, 0])
  assert.equal(fresh.home, p.home)
  assert.equal(fresh.education, p.education)
  assert.equal(availableCredit(fresh), 0)
  assert.throws(() => play(restored, { type: 'borrow', amount: 500 }))
  fresh.position = 6
  const firstPay = play(restored, { type: 'roll' }, first)
  assert.equal(availableCredit(firstPay.players[0]), 0)
  const family = play(play(firstPay, { type: 'pass' }), { type: 'roll' }, (n) => n - 1)
  const secondPay = play(play(family, { type: 'pass' }), { type: 'roll' }, first)
  assert.ok(availableCredit(secondPay.players[0]) > 0)
})

test('an insolvent repeat workout ends solo play or leaves the other player the winner', () => {
  for (const g of [createGame([me]), duo()]) {
    Object.assign(g.players[0], { cash: -3000, workouts: 1, card: 80000 })
    const next = play(g, { type: 'restructure' })
    assert.equal(next.players[0].out, true)
    assert.equal(next.winner, g.players.length === 1 ? -1 : 1)
    assert.throws(() => play(next, { type: 'roll' }))
  }
})

test('seeded automated matches finish with reconciled statements across all jobs and table sizes', () => {
  let seed = 724
  const rng = (limit: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % limit
  }
  for (const job of jobs.keys()) {
    let g = createGame([{ ...me, job }], job % 6, rng, job % 2 === 1)
    for (let i = 0; i < 1400 && g.winner === null; i++) {
      const seat = g.active
      const action = moveSchema.parse(botMove(g))
      g = play(g, action, rng)
      const f = finances(g.players[seat])
      assert.ok(Number.isSafeInteger(f.worth) && Number.isSafeInteger(f.flow))
      assert.equal(f.income - f.expenses, f.passive - f.base)
      if (i % 40 === 0) g = JSON.parse(JSON.stringify(g))
    }
    assert.ok(g.winner !== null && g.winner >= 0, `job ${job}`)
  }
})

test('repeated properties combine and a sale removes only its own loan, income and expense', () => {
  const g = createGame([me])
  g.players[0].assets.push(small[5], small[5])
  g.players[0].position = 5
  const bid = play(g, { type: 'roll' }, first)
  const sold = play(bid, { type: 'sell', index: 0 })
  const p = sold.players[0]
  const rows = accounts(p)
  assert.equal(rows.assets['Garden flat'], 7700)
  assert.equal(rows.liabilities['Garden flat mortgage'], 5000)
  assert.equal(rows.income['Garden flat rent'], 295)
  assert.equal(rows.expenses['Garden flat interest'], 100)
  assert.equal(p.lastChange?.cash, 2999)
  assert.equal(p.lastChange?.worth, 299)
  assert.equal(p.lastChange?.flow, -195)
  assert.equal(total(rows.assets) - total(rows.liabilities), finances(g.players[0]).worth + 299)
})

test('a family expense starts after the crossed payday and belongs to the right player after handoff', () => {
  const g = duo()
  g.players[0].position = 6
  g.players[0].pass = 1
  const dice = [2, 3]
  const rolled = play(g, { type: 'roll', dice: 2 }, () => dice.shift()!)
  const next = play(rolled, { type: 'pass' })
  const change = next.players[0].lastChange
  assert.equal(change?.cash, 1630)
  assert.equal(change?.entries.expenses.Childcare, 270)
  assert.equal(change?.flow, -270)
  assert.equal(next.players[1].lastChange, undefined)
  g.players[0].position = 12
  g.players[0].children = 3
  const full = play(g, { type: 'roll' }, first)
  assert.equal(full.players[0].children, 3)
  assert.equal(full.receipt?.childAdded, false)
})
