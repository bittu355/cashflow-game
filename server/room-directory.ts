import type { D1Database } from '@cloudflare/workers-types'
import type { OpenRoom } from '../src/room.ts'
import type { Room } from './room-core.ts'
import { open } from './room-service.ts'

export async function listRooms(db: D1Database) {
  const query = `SELECT code, players, lab, quick, updated FROM (
    SELECT * FROM (${open})
    UNION ALL
    SELECT code, players, lab, quick, updated FROM live_lobbies WHERE updated>? AND players BETWEEN 1 AND 5
  ) ORDER BY updated DESC LIMIT 15`
  const cutoff = Date.now() - 600000
  const { results } = await db.prepare(query).bind(cutoff, cutoff).all<OpenRoom>()
  return results.map(({ code, players, lab, quick }) => ({ code, players, lab: !!lab, quick: !!quick }))
}

export async function projectLobby(db: D1Database, room: Room) {
  // A zero count is a tombstone: a slow join must not re-list a started game.
  const count = room.game || room.seats.length === 6 ? 0 : room.seats.length
  await db.prepare(`INSERT INTO live_lobbies(code,version,updated,players,lab,quick) VALUES(?,?,?,?,?,?)
    ON CONFLICT(code) DO UPDATE SET version=excluded.version, updated=excluded.updated,
    players=excluded.players, lab=excluded.lab, quick=excluded.quick WHERE excluded.version>live_lobbies.version`)
    .bind(room.code, room.version, room.updated, count, Number(room.lab), Number(!!room.quick)).run()
}
