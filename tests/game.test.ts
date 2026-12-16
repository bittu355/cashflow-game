import assert from 'node:assert/strict'
import test from 'node:test'
import { accounts, botMove, createGame, dreams, finances, goal, play, total } from '../src/game.ts'

const me = { name: 'Kit', job: 0, dream: 1 }
const first = () => 0
test('paydays include wraparound and the sponsorship expires exactly once', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 19
  p.bonus = 1
  const next = play(g, { type: 'roll' }, (limit) => limit - 1)
  assert.equal(next.players[0].cash, p.cash + 2 * finances(p).flow + 500)
  assert.equal(next.players[0].bonus, 0)
  assert.throws(() => play(next, { type: 'roll' }))
  assert.equal(p.position, 19)
})
test('property financing reconciles, sale closes mortgage and handoff is atomic', () => {
  const g = createGame([me, { ...me, name: 'Lee' }])
  const before = finances(g.players[0])
  let next = play(g, { type: 'roll' }, first)
  assert.throws(() => play(next, { type: 'buy', index: 1 }))
  next = play(next, { type: 'borrow', amount: 3000 })
  next = play(next, { type: 'buy', index: 1 })
  assert.equal(next.active, 1)
  assert.equal(finances(next.players[0]).worth, before.worth)
  assert.equal(finances(next.players[0]).flow, before.flow + 830 - 320 - 150)
  next = play(play(next, { type: 'roll' }, first), { type: 'pass' })
  next = play(next, { type: 'sell', index: 0 })
  next = play(next, { type: 'repay', debt: 'credit' })
  const fee = 448
  assert.deepEqual(finances(next.players[0]), {
    ...before,
    assets: before.assets - fee,
    worth: before.worth - fee,
  })
})
test('funding a dream requires a Club venture and leaves the reserve intact', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.cash = 50000
  assert.throws(() => play(g, { type: 'dream' }))
  p.assets.push({
    name: 'Trust',
    price: 10000,
    kind: 'Shares',
    income: finances(p).base,
    mortgage: 0,
  })
  p.position = 4
  const club = play(
    play(g, { type: 'roll' }, (n) => n - 1),
    { type: 'pass' },
  )
  assert.equal(club.players[0].freeAt, 3330)
  assert.throws(() => play(club, { type: 'dream' }))
  const invested = play(play(club, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.throws(() => play(invested, { type: 'dream' }))
  const firstPayout = play(invested, { type: 'roll' }, (n) => n - 1)
  assert.equal(firstPayout.players[0].clubPayouts, 1)
  assert.throws(() => play(firstPayout, { type: 'dream' }))
  const open = play(play(firstPayout, { type: 'pass' }), { type: 'roll' }, first)
  assert.equal(open.players[0].clubPayouts, 2)
  const reserve = finances(open.players[0]).expenses
  open.players[0].cash = dreams[me.dream].price + reserve - 1
  assert.throws(() => play(open, { type: 'dream' }))
  open.players[0].cash++
  const win = play(open, { type: 'dream' })
  assert.equal(win.winner, 0)
  assert.equal(win.players[0].cash, reserve)
  assert.throws(() => play(win, { type: 'pass' }))
})
test('income goal declares the global winner without handing off', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.freeAt = finances(p).base
  p.assets.push({
    name: 'Trust',
    price: 10000,
    kind: 'Shares',
    income: p.freeAt + goal - 1120,
    mortgage: 0,
  })
  p.cash = 11500
  assert.equal(play(play(g, { type: 'roll' }, first), { type: 'buy', index: 0 }).winner, 0)
})
test('seeded automated matches finish with reconciled statements for every profession', () => {
  let seed = 724
  const rng = (limit: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % limit
  }
  for (let job = 0; job < 12; job++) {
    let g = createGame([{ ...me, job }])
    for (let i = 0; i < 500 && g.winner === null; i++) {
      g = play(g, botMove(g), rng)
      const f = finances(g.players[0])
      assert.ok(Number.isSafeInteger(f.worth))
      assert.equal(f.income - f.expenses, f.passive - f.base)
    }
    assert.equal(g.winner, 0, `job ${job}`)
  }
})
test('repeated properties combine and a sale removes only its own loan, income and expense', () => {
  const g = createGame([me])
  const flat = {
    name: 'Duplex',
    kind: 'Property' as const,
    price: 5000,
    mortgage: 10000,
    income: 850,
  }
  g.players[0].assets.push(flat, flat)
  g.market = 115
  const sold = play(g, { type: 'sell', index: 0 })
  const p = sold.players[0]
  const rows = accounts(p)
  assert.equal(rows.assets.Duplex, 15000)
  assert.equal(rows.liabilities['Duplex mortgage'], 10000)
  assert.equal(rows.income['Duplex rent'], 850)
  assert.equal(rows.expenses['Duplex interest'], 200)
  assert.equal(p.lastChange?.cash, 6905)
  assert.equal(p.lastChange?.worth, 1905)
  assert.equal(p.lastChange?.flow, -650)
  assert.equal(total(rows.assets) - total(rows.liabilities), finances(g.players[0]).worth + 1905)
})
test('a family expense starts after the crossed payday and belongs to the right player after handoff', () => {
  const g = createGame([me, { ...me, name: 'Lee' }])
  g.players[0].position = 9
  const rolled = play(g, { type: 'roll' }, () => 3)
  const next = play(rolled, { type: 'pass' })
  const change = next.players[0].lastChange
  assert.equal(change?.cash, 2070)
  assert.equal(change?.entries.expenses.Childcare, 240)
  assert.equal(change?.flow, -240)
  assert.equal(next.players[1].lastChange, undefined)
})
