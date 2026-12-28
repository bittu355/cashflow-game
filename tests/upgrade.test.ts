import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { botMove, createGame, dreams, finances, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { upgrade } from '../src/upgrade.ts'

test('a game saved as Capital Bay carries on under the new rules, at the same distance from the dream', () => {
  // Ana is in the Harbor Club with a site and another on offer. Ben is still in the city and owns shares.
  const saved = JSON.parse(readFileSync(new URL('./fixtures/capital-bay-save.json', import.meta.url), 'utf8'))
  const [was] = saved.players
  const g = upgrade(structuredClone(saved))!
  const [ana, ben] = g.players
  const site = was.assets.reduce((sum: number, a: { price: number }) => sum + a.price, 0)
  assert.equal(ana.cash, Math.round((was.cash + site) * dreams[3].price / 3200000))
  assert.deepEqual(ana.assets.map((a) => [a.name, a.income]), [['Your first portfolio', 3506]])
  assert.equal(finances(ana).flow, 675)
  assert.equal(ana.lastChange, undefined)
  assert.equal(g.receipt, undefined)
  assert.match(g.news, /Cash now: \$84,653/)
  assert.deepEqual(upgrade(g), g)
  assert.equal(finances(ben).flow, finances({ ...saved.players[1], funded: 0 }).flow)
  assert.deepEqual(g.offers, [])
  assert.equal(JSON.stringify(g).includes('"marks"'), false)
  let seed = 11
  const rng = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n }
  let next: Game = g
  for (let i = 0; i < 4000 && next.winner === null; i++) next = play(next, botMove(next), rng)
  assert.notEqual(next.winner, null)
})

test('a new game and an empty slot pass through untouched', () => {
  const g = createGame([{ name: 'Ana', job: 0, dream: 0 }])
  assert.equal(upgrade(g), g)
  assert.equal(upgrade(null), null)
})
