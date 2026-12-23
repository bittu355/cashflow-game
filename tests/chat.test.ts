import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'
import type { DurableObjectStorage } from '@cloudflare/workers-types'
import { Chat, joinChat, leaveChat } from '../server/chat.ts'
import { hash, snapshot, transition, type Room } from '../server/room-core.ts'
import { finances } from '../src/game.ts'
import { practiceDeal } from '../src/practice.ts'

// Run the object's actual SQL with a controllable clock and a fresh copy on each KV read.
function table(t: TestContext) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const values = new Map<string, unknown>()
  const storage = {
    kv: {
      get: (key: string) => structuredClone(values.get(key)),
      put: (key: string, data: unknown) => values.set(key, structuredClone(data)),
    },
    sql: {
      exec(query: string, ...args: (string | number | null)[]) {
        if (!args.length) return db.exec(query)
        const rows = db.prepare(query).all(...args)
        return { toArray: () => rows }
      },
    },
  } as unknown as DurableObjectStorage
  const game = practiceDeal('referral')
  const room: Room = {
    game, code: '1TESTBAY', profiles: game.players, updated: 0,
    seats: [hash('Ana'), hash('Ben')], listed: false, lab: false, version: 1,
  }
  room.seats.forEach(() => joinChat(storage))
  return { room, storage, chat: (pilot = false) => new Chat(storage, pilot) }
}

const reply = (phrase: number) => ({ action: 'send' as const, id: randomUUID(), content: { phrase } })

test('a downgrade invalidates visible text and restoring pilot mode does not restore consent', t => {
  const { chat, room } = table(t)
  const pilot = chat(true)
  pilot.review(0, 'invite')
  pilot.command(room, 0, { action: 'rules', accept: true }, 0)
  pilot.command(room, 0, { action: 'send', id: randomUUID(), content: { text: 'Would a lower fee work?' } }, 1)
  const earlier = pilot.page(0)
  assert.equal(earlier.messages.length, 1)
  const safe = chat().page(0)
  assert.deepEqual(safe.messages, [])
  assert.ok(safe.revision > earlier.revision)
  assert.equal(chat(true).mode(0), 'preset')
})

test('history survives a fresh reader, pages in both directions and honours blocks and removals', t => {
  const { chat, room } = table(t)
  const writer = chat()
  for (let i = 0; i < 105; i++) writer.command(room, i % 2, reply(i % 8), i * 2000)
  const reader = chat()
  const latest = reader.page(0)
  assert.equal(latest.messages.length, 50)
  const older = reader.page(0, latest.messages[0].seq)
  const first = reader.page(0, older.messages[0].seq)
  assert.equal(first.more, false)
  assert.deepEqual([...first.messages, ...older.messages, ...latest.messages].map(m => m.seq),
    Array.from({ length: 105 }, (_, i) => i + 1))
  assert.deepEqual(reader.page(0, undefined, 5).messages, older.messages)
  reader.command(room, 0, { action: 'block', target: 1, enabled: true }, 210000)
  assert.ok(chat().page(0).messages.every(m => m.seat === 0))
  assert.ok(chat().page(1).messages.some(m => m.seat === 0))
  reader.review(1, 'remove', 104)
  reader.command(room, 0, { action: 'block', target: 1, enabled: false }, 211000)
  assert.ok(!chat().page(0).messages.some(m => m.seq === 104))
})

test('retries and message bursts never double-post or extend the idle clock', t => {
  const { chat, room } = table(t)
  const first = reply(0)
  const author = chat()
  author.command(room, 0, first, 179000)
  assert.equal(chat().command(room, 0, first, 179001).duplicate, 1)
  assert.ok(author.command(room, 0, reply(0), 179002).error)
  for (let i = 1; i < 5; i++) author.command(room, 0, reply(i), 179003 + i)
  assert.ok(author.command(room, 0, reply(5), 179010).error)
  assert.equal(chat().page(1).cursor, 5)
  assert.equal(snapshot(room, 1, 180000).idle, true)
  const result = transition({ action: 'skip', code: room.code, version: 1, bots: 0 }, room.code, room, 'Bearer Ana', 180000)
  assert.ok('room' in result && result.room.game?.moments?.at(-1)?.decision?.outcome === 'timeout')
})

test('a table discussion leaves the $200 counteroffer and both financing outcomes unchanged', t => {
  const { chat, room } = table(t)
  const { code } = room
  const before = finances(room.game!.players[1]).flow
  const loan = transition({ action: 'move', move: { type: 'borrow', amount: 4000 }, code, version: 1 },
    code, room, 'Bearer Ben', 100)
  assert.ok('room' in loan)
  const revised = transition({ action: 'move', move: { type: 'revise', fee: 200 }, code, version: 2 },
    code, loan.room, 'Bearer Ben', 200)
  assert.ok('room' in revised)
  const waiting = revised.room
  const initial = structuredClone(waiting)
  const deal = waiting.game!.deal!.id
  const sent = chat().command(waiting, 1, { ...reply(4), deal }, 300)
  assert.equal(sent.message?.card, 'Three-bed house')
  assert.deepEqual(waiting, initial)
  for (const type of ['accept', 'pass'] as const) {
    const result = transition({ action: 'move', move: { type }, code, version: 3 },
      code, structuredClone(waiting), 'Bearer Ana', 400)
    assert.ok('room' in result)
    const ben = result.room.game!.players[1]
    assert.deepEqual([ben.cash, ben.credit, finances(ben).flow - before],
      type === 'accept' ? [0, 4000, 85] : [8200, 4000, -400])
    assert.ok(chat().command(result.room, 1, { ...reply(5), deal }, 500).error)
  }
})

test('leaving the lobby moves later seats, their messages and blocks up one place', t => {
  const { chat, room, storage } = table(t)
  joinChat(storage)
  const before = chat()
  const { instance } = before.state
  for (const seat of [0, 1, 2]) before.command(room, seat, reply(seat), seat * 4000)
  before.command(room, 1, { action: 'block', target: 2, enabled: true }, 20000)
  before.command(room, 2, { action: 'block', target: 0, enabled: true }, 20000)
  leaveChat(storage, 0)
  const after = chat()
  assert.notEqual(after.state.instance, instance)
  // Ben is now seat 0 and still blocks Lee, who is seat 1 and blocks nobody left.
  assert.deepEqual(after.page(0).blocked, [1])
  assert.deepEqual(after.page(1).blocked, [])
  assert.deepEqual(after.page(1).messages.map(m => [m.seat, m.text]), [[0, 'One moment'], [1, 'Nice move!']])
  joinChat(storage)
  assert.deepEqual(chat().page(2).messages, [])
})

test('players can still thank each other after the game ends', t => {
  const { chat, room } = table(t)
  room.game!.winner = 0
  assert.equal(chat().command(room, 1, reply(8), 0).message?.text, 'Good game!')
})
