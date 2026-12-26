import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { addOne } from '../server/tally.ts'
import { botMove, createGame, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { milestone, tallyName } from '../src/tally.ts'

const ana = { name: 'Ana', job: 0, dream: 0 }

test('one whole game counts a start, the first way out and a finish, once each', () => {
  let seed = 31
  const rng = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n }
  const seen: string[] = []
  let before: Game | null = null
  let game = createGame([ana], 1, rng, false, true)
  for (let i = 0; i < 4000; i++) {
    const name = milestone(before, game)
    if (name) seen.push(name)
    if (game.winner !== null) break
    before = game
    game = play(game, botMove(game), rng)
  }
  assert.deepEqual(seen, ['bots-quick-start', 'bots-quick-left', 'bots-quick-finish'])
  assert.ok(seen.every((name) => tallyName.test(name)))
  assert.equal(milestone(null, createGame([ana])), 'solo-full-start')
  assert.equal(milestone(null, createGame([ana, { ...ana, name: 'Ben' }])), 'shared-full-start')
  assert.equal(milestone(null, createGame([ana], 2), true), 'online-full-start')
})

test('the table holds a day, a kind of game and a number, and nothing about a player', () => {
  const db = new DatabaseSync(':memory:')
  for (const file of ['0001_rooms', '0002_live_lobbies', '0003_chat_reports', '0004_quick_games'])
    db.exec(readFileSync(new URL(`../migrations/${file}.sql`, import.meta.url), 'utf8'))
  for (const name of ['solo-quick-start', 'solo-quick-start', 'solo-quick-finish']) db.prepare(addOne).run(name)
  assert.deepEqual(db.prepare('SELECT name, n FROM tallies ORDER BY name').all().map((row) => ({ ...row })),
    [{ name: 'solo-quick-finish', n: 1 }, { name: 'solo-quick-start', n: 2 }])
  assert.deepEqual(db.prepare('PRAGMA table_info(tallies)').all().map((c) => c.name), ['day', 'name', 'n'])
})
