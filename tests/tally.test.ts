import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { commands, transition } from '../server/room-core.ts'
import type { Room } from '../server/room-core.ts'
import { addOne } from '../server/tally.ts'
import { botMove, createGame, play } from '../src/game.ts'
import type { Game } from '../src/game.ts'
import { milestone, tallyName } from '../src/tally.ts'

const ana = { name: 'Ana', job: 0, dream: 0 }

test('a return to work and a second exit do not count as another game leaving the Loop', () => {
  const g = createGame([ana])
  g.players[0].assets = [{ name: 'Rental', kind: 'Property', price: 20000, mortgage: 0, income: 5000 }]
  const first = play(g, { type: 'quit' })
  assert.equal(milestone(g, first), 'solo-full-left')
  first.players[0].cash = -100
  const back = play(first, { type: 'return' })
  back.players[0].cash = 100
  assert.equal(milestone(back, play(back, { type: 'quit' })), undefined)
})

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

test('an online table reports each milestone from the server, once', () => {
  let seed = 77
  const rng = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n }
  const now = Date.now()
  let room: Room | null = null
  let token = ''
  const seen: string[] = []
  const send = (body: object) => {
    const result = transition(commands.parse(body), '1TESTBAY', structuredClone(room), `Bearer ${token}`, now, rng)
    assert.ok('room' in result, JSON.stringify(result))
    if (result.reached) seen.push(result.reached)
    if (result.token) token = result.token
    room = result.room
  }
  send({ action: 'create', profile: ana, quick: true })
  send({ action: 'start', code: '1TESTBAY', version: room!.version, bots: 1 })
  for (let i = 0; i < 4000 && room!.game!.winner === null; i++)
    send({ action: 'move', code: '1TESTBAY', version: room!.version, move: botMove(room!.game!) })
  assert.deepEqual(seen, ['online-quick-start', 'online-quick-left', 'online-quick-finish'])
})
