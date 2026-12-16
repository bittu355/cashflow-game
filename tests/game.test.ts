import assert from 'node:assert/strict'
import test from 'node:test'
import { botMove, createGame, dreams, finances, goal, play } from '../src/game.ts'

const me = { name: 'Kit', job: 0, dream: 1 }
const first = () => 0
test('paydays include wraparound and the sponsorship expires exactly once', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.position = 19
  p.bonus = 1
  const next = play(g, { type: 'roll' }, () => 5)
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
  assert.equal(finances(next.players[0]).flow, before.flow + 1200 - 320 - 150)
  next = play(play(next, { type: 'roll' }, first), { type: 'pass' })
  next = play(next, { type: 'sell', index: 0 })
  next = play(next, { type: 'repay', debt: 'credit' })
  assert.deepEqual(finances(next.players[0]), before)
})
test('dream requires independence and enough cash, charges the selected price, ends game', () => {
  const g = createGame([me])
  const p = g.players[0]
  p.cash = 50000
  assert.throws(() => play(g, { type: 'dream' }))
  p.assets.push({ name: 'Trust', price: 10000, kind: 'Shares', income: finances(p).base, mortgage: 0 })
  p.cash = dreams[me.dream].price - 1
  const open = play(g, { type: 'roll' }, first)
  assert.throws(() => play(open, { type: 'dream' }))
  open.players[0].cash++
  const win = play(open, { type: 'dream' })
  assert.equal(win.winner, 0)
  assert.equal(win.players[0].cash, 0)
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
    income: p.freeAt + goal - 120,
    mortgage: 0,
  })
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
