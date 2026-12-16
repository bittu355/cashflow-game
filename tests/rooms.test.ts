import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { rooms } from '../server/rooms.ts'
import type { Snapshot } from '../src/room.ts'

test('private rooms sync seats, enforce turn order and recover after inactivity', async (t) => {
  let now = Date.now()
  const service = rooms(':memory:', () => now)
  const listener = express().use(service.api).listen(0, '127.0.0.1')
  t.after(() => {
    listener.close()
    service.close()
  })
  await once(listener, 'listening')
  const url = `http://127.0.0.1:${(listener.address() as AddressInfo).port}/room`
  const post = (body: object, token = '') =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  const profile = { name: 'Mae', job: 0, dream: 1 }
  type Joined = { snapshot: Snapshot; token: string }
  const host = (await (await post({ action: 'create', profile })).json()) as Joined
  const code = host.snapshot.code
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
