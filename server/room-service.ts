import type { Random } from '../src/game.ts'
import type { OpenRoom } from '../src/room.ts'
import { commands, fail, newCode, restore, snapshot, transition, ttl } from './room-core.ts'

type Store = {
  read(sql: string, code: string, cutoff: number): Promise<string | null>
  run(sql: string, ...values: (string | number)[]): Promise<number>
  list(sql: string, cutoff: number): Promise<OpenRoom[]>
}

const read = 'SELECT state FROM exchange_rooms WHERE code=? AND updated>?'
const write = 'UPDATE exchange_rooms SET state=?, version=?, updated=? WHERE code=? AND version=?'
const insert = 'INSERT OR IGNORE INTO exchange_rooms(code,state,version,updated) VALUES(?,?,?,?)'
const prune = 'DELETE FROM exchange_rooms WHERE updated<=?'
export const open = `SELECT code, json_array_length(state, '$.profiles') AS players,
    json_extract(state, '$.lab') AS lab, COALESCE(json_extract(state, '$.quick'), 0) AS quick, updated FROM exchange_rooms
    WHERE updated>? AND json_extract(state, '$.listed')=1 AND json_extract(state, '$.game') IS NULL
    AND json_array_length(state, '$.profiles') BETWEEN 1 AND 5 ORDER BY updated DESC LIMIT 15`

export function roomService(db: Store, inviteOrigin?: string, clock = Date.now, rng?: Random) {
  return {
    async list() {
      const rows = await db.list(open, clock() - 10 * 60000)
      return rows.map(({ code, players, lab, quick }) => ({ code, players, lab: !!lab, quick: !!quick }))
    },
    async command(body: unknown, auth = '') {
      const parsed = commands.safeParse(body)
      if (!parsed.success) return fail(400, 'Check the name, room code and move.')
      const cmd = parsed.data
      const now = clock()
      if (cmd.action === 'create') await db.run(prune, now - ttl)
      const code = cmd.action === 'create' ? newCode() : cmd.code
      const state = cmd.action === 'create' ? null : await db.read(read, code, now - ttl)
      const result = transition(cmd, code, state ? restore(JSON.parse(state)) : null, auth, now, rng)
      if ('status' in result) return result
      const { room, seat, token } = result
      const view = snapshot(room, seat, now, inviteOrigin)
      if (cmd.action === 'sync') {
        if (cmd.version === room.version && !view.idle) return { status: 204, body: undefined }
      } else {
        const json = JSON.stringify(room)
        const changed = cmd.action === 'create'
          ? await db.run(insert, code, json, 1, now)
          : await db.run(write, json, room.version, now, code, room.version - 1)
        if (!changed) return fail(409, 'Room changed. Try again.')
      }
      return { status: 200, body: cmd.action === 'leave' ? { left: true } : { snapshot: view, token } }
    },
  }
}
