import { small } from '../src/listings.ts'
import test from 'node:test'
import type { TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { rooms } from '../server/rooms.ts'
import type { Random } from '../src/game.ts'
import type { Snapshot } from '../src/room.ts'

async function startServer(t: TestContext, clock = Date.now, rng: Random = () => 0) {
  const service = rooms(':memory:', clock, rng)
  const listener = express().use(service.api).listen(0, '127.0.0.1')
  t.after(() => {
    listener.close()
    service.close()
  })
  await once(listener, 'listening')
  const url = `http://127.0.0.1:${(listener.address() as AddressInfo).port}`
  const post = (body: object, token = '') =>
    fetch(`${url}/room`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  return { post, open: async () => (await fetch(`${url}/open`)).json() }
}

test('private rooms sync seats, enforce turn order and recover after inactivity', async (t) => {
  let now = Date.now()
  const { post, open } = await startServer(t, () => now)
  const profile = { name: 'Mae', job: 0, dream: 1 }
  type Joined = { snapshot: Snapshot; token: string }
  const host = (await (await post({ action: 'create', profile })).json()) as Joined
  const code = host.snapshot.code
  assert.deepEqual(await open(), [])
  const guest = (await (
    await post({ action: 'join', code, profile: { ...profile, name: 'Arun' } })
  ).json()) as Joined
  const sync = { action: 'sync', code, version: -1 }
  assert.equal((await post(sync)).status, 403)
  const start = { action: 'start', code, version: 2 }
  assert.equal((await post(start, guest.token)).status, 403)
  assert.equal((await post(start, host.token)).status, 200)
  const roll = { action: 'move', code, version: 3, move: { type: 'roll' } }
  assert.equal((await post(roll, guest.token)).status, 403)
  const rolled = (await (await post(roll, host.token)).json()) as { snapshot: Snapshot }
  const synced = (await (await post(sync, guest.token)).json()) as { snapshot: Snapshot }
  assert.ok(rolled.snapshot.game?.story?.title)
  assert.deepEqual(synced.snapshot.game?.story, rolled.snapshot.game?.story)
  assert.deepEqual(synced.snapshot.game?.receipt, rolled.snapshot.game?.receipt)
  assert.equal(
    (await post({ ...roll, version: 4, move: { type: 'counter' } }, host.token)).status,
    422,
  )
  assert.equal((await post(roll, host.token)).status, 409)
  const skip = { action: 'skip', code, version: 4 }
  assert.equal((await post(skip, guest.token)).status, 403)
  now += 181000
  assert.equal((await post(skip, guest.token)).status, 200)
  const board = (await (await post(sync, host.token)).json()) as { snapshot: Snapshot }
  assert.equal(board.snapshot.game?.active, 1)
  assert.equal(board.snapshot.version, 5)
  assert.equal(board.snapshot.seat, 0)
  now += 8 * 86400000
  assert.equal((await post(sync, host.token)).status, 404)
})

test('a financed offer survives room sync and an expired decision never cancels the loan', async (t) => {
  let now = Date.now()
  const { post } = await startServer(t, () => now)
  const profile = { name: 'Ana', job: -1, dream: 0 }
  const host = await (await post({ action: 'create', profile })).json()
  const code = host.snapshot.code
  const guest = await (await post({ action: 'join', code, profile: { ...profile, name: 'Ben' } })).json()
  await post({ action: 'start', version: 2, code }, host.token)
  const act = (version: number, move: object) => post({ action: 'move', code, version, move }, host.token)
  await act(3, { type: 'roll' })
  await act(4, { type: 'draw', size: 'large' })
  const loan = await act(5, { type: 'borrow', amount: 5000 })
  assert.equal(loan.status, 200)
  const restored: Snapshot = (await (await post({ action: 'sync', code, version: -1 }, host.token)).json()).snapshot
  const before = restored.game!.deal!.sides[0].before
  assert.deepEqual([before.cash, before.flow, restored.game!.players[0].cash], [3730, 1630, 8730])
  now += 181000
  const skipped: Snapshot = (await (await post({ action: 'skip', version: 6, code }, guest.token)).json()).snapshot
  assert.equal((await act(6, { type: 'buy', index: 0 })).status, 409)
  const receipt = skipped.game!.moments!.at(-1)!.decision!
  assert.equal(receipt.outcome, 'timeout')
  assert.equal(receipt.sides[0].after.flow, 1130)
  assert.equal(receipt.sides[0].after.credit, 5000)
  assert.equal(skipped.game!.reports![0].passed, 0)
})

test('listed six-seat rooms let every holder answer a share card before advancing the roller', async (t) => {
  // Six jobs and starter lots, six opening dice, a tie-break, the roll and its story, then a share card.
  let calls = 0
  const { post, open } = await startServer(t, Date.now, () => calls++ === 21 ? small.length : 0)
  const tokens: string[] = []
  let room: Snapshot
  const send = async (seat: number, action: string, body = {}, status = 200) => {
    const response = await post({ action, code: room?.code, version: room?.version, ...body }, tokens[seat])
    assert.equal(response.status, status, `${action} by seat ${seat}`)
    if (!response.ok) return
    const data = await response.json()
    if (data.token) tokens.push(data.token)
    room = data.snapshot
    return room
  }
  const profile = (i: number) => ({ name: `Player ${i}`, job: 2, dream: 0 })
  const created = await send(0, 'create', { profile: profile(0), listed: true, lab: true })
  assert.deepEqual(await open(), [{ code: created!.code, players: 1, lab: true }])
  for (let i = 1; i < 6; i++) await send(i, 'join', { profile: profile(i) })
  await send(6, 'join', { profile: profile(6) }, 409)
  assert.deepEqual(await open(), [])
  await send(0, 'start', { bots: 1 }, 403)
  const started = await send(0, 'start')
  assert.equal(new Set(started!.game!.players.map((p) => p.job)).size, 6)
  await send(0, 'move', { move: { type: 'roll' } })
  const dealt = await send(0, 'move', { move: { type: 'draw', size: 'small' } })
  assert.ok(dealt!.game!.exchange)
  assert.deepEqual(dealt!.game!.queue, [1, 2, 3, 4, 5])
  const pass = { move: { type: 'pass' } }
  await send(0, 'move', pass)
  await send(0, 'move', pass, 403)
  await send(1, 'move', { move: { type: 'roll' } }, 422)
  await send(1, 'move', { move: { type: 'trade', security: 0, quantity: 3 } }, 422)
  const order = await send(1, 'move', { move: { type: 'trade', security: 0, quantity: -3 } })
  assert.equal(order!.game!.players[1].assets[0].units, 57)
  assert.equal(order!.game!.roller, 0)
  for (let i = 2; i < 5; i++) await send(i, 'move', pass)
  const next = await send(5, 'move', pass)
  assert.deepEqual([next!.game!.turn, next!.game!.active, next!.game!.exchange], [2, 1, false])
})

test('the server resolves bot moves in one version but waits for the human to accept a revised fee', async (t) => {
  const { post } = await startServer(t)
  let token = ''
  let room: Snapshot
  const send = async (body: object) => {
    const res = await post({ code: room?.code, version: room?.version, ...body }, token)
    assert.equal(res.status, 200)
    const data = await res.json()
    if (data.token) token = data.token
    room = data.snapshot
    return room
  }
  await send({ action: 'create', lab: true, profile: { name: 'Ada', job: -1, dream: 1 } })
  const start = await send({ action: 'start', bots: 2 })
  assert.equal(start.profiles.length, 1)
  assert.deepEqual(start.game?.players.map((x) => x.bot), [false, true, true])
  assert.ok(start.game?.players.every((p) => p.starter))
  await send({ action: 'move', move: { type: 'roll' } })
  await send({ action: 'move', move: { type: 'draw', size: 'small' } })
  const proposed = await send({ action: 'move', move: { type: 'refer', to: 1, fee: 300 } })
  assert.equal(proposed.game?.active, 0)
  assert.deepEqual(proposed.game?.referral, { to: 1, fee: 150, counter: true })
  assert.equal(proposed.game?.players[0].cash, start.game?.players[0].cash)
  const closed = await send({ action: 'move', move: { type: 'accept' } })
  assert.equal(closed.version, proposed.version + 1)
  assert.equal(closed.game?.turn, 4)
  assert.equal(closed.game?.active, 0)
  assert.equal(closed.game?.players[0].cash, 3880)
  assert.equal(closed.game?.players[1].assets[1].name, 'Vending machines')
  const batch = closed.game!.moments!.filter(m => m.n > proposed.game!.last!.n)
  assert.equal(batch[0].cash, 150)
  const receipt = batch[0].decision!
  assert.equal(receipt.buyer, 1)
  assert.deepEqual(receipt.sides.map(s => s.after.cash - s.before.cash), [150, -1350])
  assert.deepEqual(receipt.sides.map(s => s.after.flow - s.before.flow), [0, 75])
  const synced = await send({ action: 'sync', version: -1 })
  assert.deepEqual(synced.game!.moments!.find(m => m.n === batch[0].n)?.decision, receipt)
  assert.match(batch[0].title, /referral fee/)
  assert.ok(batch.some(m => m.seat === 1 && m.steps === 1))
  assert.ok(batch.some(m => m.seat === 2 && m.steps === 1))
  assert.deepEqual(batch.map(m => m.n), batch.map((_, i) => proposed.game!.last!.n + i + 1))
  assert.equal(batch.at(-1)?.n, closed.game!.last!.n)
})
