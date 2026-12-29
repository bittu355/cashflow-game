import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accounts, availableCredit, botMove, createGame, finances, jobs, moveSchema, play, seatControl, total,
} from '../src/game.ts'
import type { Game, Move } from '../src/game.ts'
import { small } from '../src/listings.ts'
import { coinOf } from '../src/room.ts'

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
    // Only cash and investments are assets. The home and car appear as loans alone.
    assert.deepEqual(rows.assets, { Cash: p.cash })
    assert.equal(rows.liabilities['Home mortgage'], career.home)
    assert.equal(rows.liabilities['Vehicle loan'], career.vehicle)
    assert.equal(f.worth, p.cash - total(rows.liabilities))
    assert.ok(f.flow > 0)
    const stressed = { ...p, children: 3, credit: availableCredit(p) }
    assert.ok(stressed.credit <= career.salary * 3 && stressed.credit + 1000 > career.salary * 3)
    assert.ok(finances(stressed).flow < 0, career.name)
    assert.equal(availableCredit(stressed), 0)
  }
  const g = createGame([{ ...me, name: 'Mona Bot', job: -1 }], 5, first)
  assert.equal(new Set(g.players.map((p) => p.name)).size, 6)
  assert.equal(new Set(g.players.map((p) => p.job)).size, 6)
  assert.equal(g.players.filter((p) => p.bot).length, 5)
  assert.throws(() => createGame([me], 6))
})

test('a tenth of income buys three choices of dice, not a cash bonus, including wraparound', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 3
  assert.throws(() => play(g, { type: 'roll', dice: 2 }))
  const donated = play(play(g, { type: 'roll' }, first), { type: 'give' })
  assert.equal(donated.players[0].cash, p.cash - 540)
  const next = play(donated, { type: 'roll', dice: 2 }, (limit) => limit - 1)
  assert.deepEqual(next.dice, [6, 6])
  assert.equal(next.players[0].cash, p.cash - 540 + 2 * finances(p).flow)
  assert.equal(next.players[0].pass, 2)
  assert.throws(() => play(next, { type: 'roll' }))
  let last = next
  for (const dice of [1, 2]) last = play(play(last, { type: 'pass' }), { type: 'roll', dice }, first)
  assert.equal(last.players[0].pass, 0)
  assert.throws(() => play(play(last, { type: 'pass' }), { type: 'roll', dice: 2 }))
  assert.equal(p.position, 3)
})

test('bank credit is repayable in steps; personal debts require a full payoff', () => {
  const g = createGame([me])
  const f = finances(g.players[0])
  const loan = play(g, { type: 'borrow', amount: 2000 })
  assert.equal(finances(loan.players[0]).worth, f.worth)
  assert.equal(finances(loan.players[0]).flow, f.flow - 200)
  assert.throws(() => play(loan, { type: 'borrow', amount: 1500 }))
  assert.throws(() => play(loan, { type: 'borrow', amount: 16000 }))
  assert.throws(() => play(loan, { type: 'repay', debt: 'card', amount: 1000 }))
  assert.throws(() => play(loan, { type: 'repay', debt: 'credit', amount: 500 }))
  const partial = play(loan, { type: 'repay', debt: 'credit', amount: 1000 })
  assert.equal(partial.players[0].credit, 1000)
  assert.equal(partial.players[0].lastChange?.flow, 100)
  const paid = play(partial, { type: 'repay', debt: 'card' })
  assert.equal(finances(paid.players[0]).worth, f.worth)
  assert.equal(finances(paid.players[0]).flow, f.flow + 20)
  assert.equal(paid.active, 0)
  assert.equal(paid.turn, 1)
})

test('a mandatory purchase can be financed once, reversing cash but not the loss', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 9
  g.decks.spending = [3]
  const billed = play(g, { type: 'roll' }, first)
  assert.equal(billed.players[0].cash, p.cash - 4500)
  assert.throws(() => play(billed, { type: 'pass' }))
  const financed = play(billed, { type: 'finance' })
  assert.equal(financed.players[0].cash, p.cash)
  assert.equal(financed.players[0].consumer, 4500)
  assert.equal(finances(financed.players[0]).flow, finances(p).flow - 135)
  assert.equal(finances(financed.players[0]).worth, finances(p).worth - 4500)
  assert.throws(() => play(financed, { type: 'finance' }))
  assert.equal(financed.receipt?.closing, p.cash - 4500)
})

test('downsizing costs a full month of expenses and two turns, and ends a charity pass', () => {
  const g = duo()
  const p = g.players[0]
  Object.assign(p, { position: 11, pass: 2, cash: 5000 })
  const paused = play(g, { type: 'roll' }, first)
  assert.equal(paused.players[0].cash, 5000 - finances(p).expenses)
  assert.equal(paused.receipt?.event?.delta, -3770)
  assert.deepEqual([paused.players[0].pass, paused.players[0].skip], [0, 2])
  assert.deepEqual(accounts(paused.players[0]).income, accounts(p).income)
  assert.deepEqual(accounts(paused.players[0]).expenses, accounts(p).expenses)
  let next = play(paused, { type: 'pass' })
  for (let i = 0; i < 3; i++) {
    assert.equal(next.active, 1)
    next = play(play(next, { type: 'roll' }, first), { type: 'pass' })
  }
  assert.equal(next.active, 0)
  assert.equal(next.turn, 7)
  assert.equal(next.players[0].skip, 0)
})

test('bankruptcy follows a sale at half the down payment, halves short-term debts and costs three turns', () => {
  const g = createGame([me])
  const p = g.players[0]
  Object.assign(p, { cash: -2000, credit: 7000, assets: [small[5]] })
  assert.throws(() => play(g, { type: 'roll' }))
  assert.throws(() => play(g, { type: 'restructure' }))
  const sold = play(g, { type: 'sell', index: 0 })
  assert.equal(sold.players[0].cash, -650)
  assert.equal(sold.players[0].lastChange?.worth, -1350)
  const restored = play(sold, { type: 'restructure' })
  assert.equal(restored.turn, 5)
  const fresh = restored.players[0]
  assert.deepEqual([fresh.cash, fresh.card, fresh.vehicle, fresh.store, fresh.credit], [0, 1000, 3000, 250, 3000])
  assert.equal(fresh.home, p.home)
  assert.equal(fresh.education, p.education)
  assert.equal(fresh.out, false)
  assert.equal(availableCredit(fresh), 13000)
  assert.equal(finances(fresh).flow, finances(createGame([me]).players[0]).flow + 60 + 60 + 10 - 300)
})

test('a bankruptcy that still leaves no spare income ends solo play or leaves the other player the winner', () => {
  for (const g of [createGame([me]), duo()]) {
    Object.assign(g.players[0], { cash: -3000, card: 80000 })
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
      assert.equal(f.worth, f.assets - f.liabilities)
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
  assert.equal(rows.assets['Two-bed condo'], 7700)
  assert.equal(rows.liabilities['Two-bed condo mortgage'], 5000)
  assert.equal(rows.income['Two-bed condo rent'], 295)
  assert.equal(rows.expenses['Two-bed condo interest'], 100)
  assert.equal(p.lastChange?.cash, 2999)
  assert.equal(p.lastChange?.worth, 299)
  assert.equal(p.lastChange?.flow, -195)
  assert.equal(total(rows.assets) - total(rows.liabilities), finances(g.players[0]).worth + 299)
})

test('a family expense starts after the crossed payday and belongs to the right player after handoff', () => {
  const g = duo()
  g.players[0].position = 14
  g.players[0].pass = 1
  const dice = [2, 2]
  const rolled = play(g, { type: 'roll', dice: 2 }, () => dice.shift()!)
  const next = play(rolled, { type: 'pass' })
  const change = next.players[0].lastChange
  assert.equal(change?.cash, 1630)
  assert.equal(change?.entries.expenses.Childcare, 205)
  assert.equal(change?.flow, -205)
  assert.equal(next.players[1].lastChange, undefined)
  g.players[0].position = 19
  g.players[0].children = 3
  const full = play(g, { type: 'roll' }, first)
  assert.equal(full.players[0].children, 3)
  assert.equal(full.receipt?.childAdded, false)
})

test('a bot can take over any seat at any point and still finish the match', () => {
  for (let run = 0; run < 60; run++) {
    let seed = (run + 1) * 7919
    const rng = (limit: number) => { seed = (seed * 16807) % 2147483647; return seed % limit }
    let game = createGame(Array.from({ length: 4 }, (_, i) => ({ name: `P${i}`, job: -1, dream: i })), 0, rng, run % 2 === 1)
    for (let i = 0; i < 6000 && game.winner === null; i++) {
      // People borrow, ask for a better price and pick deals a bot would not.
      const p = game.players[game.active]
      const odd: Move[] = [{ type: 'borrow', amount: 1000 }, { type: 'counter' }, { type: 'draw', size: 'large' },
        { type: 'draw', size: 'small' }, { type: 'finance' }, { type: 'buy', index: 0 }]
      let next: Game | undefined
      if (!p.bot && rng(3) === 0) try { next = play(game, odd[rng(odd.length)], rng) } catch { /* Not available now. */ }
      game = next ?? play(game, botMove(game), rng)
      if (i === 40 + run * 5 && game.winner === null) game = seatControl(game, game.active, run % 3 ? 'left' : 'away')
      if (i === 700 + run && game.winner === null) {
        const seat = game.players.findIndex((x) => x.absent === 'away')
        if (seat >= 0) game = seatControl(game, seat)
      }
    }
    assert.notEqual(game.winner, null, `run ${run}`)
  }
})

test('two people never share a token, bots take what is left and older games fall back to the seat', () => {
  const g = createGame([{ ...me, token: 2 }, { ...me, name: 'Lee', token: 2 }, { ...me, name: 'Eva' }], 3, first)
  assert.deepEqual(g.players.map((p) => p.token), [2, 1, 0, 3, 4, 5])
  assert.deepEqual(createGame([me, { ...me, name: 'Lee' }]).players.map((p) => p.token), [0, 1])
  assert.equal(coinOf([{}, {}], 1), 1)
})
