import { createHash, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod'
import { botMove, createGame, moveSchema, play, profileSchema } from '../src/game.ts'
import type { Random } from '../src/game.ts'
import { roomCode, type OpenRoom, type Snapshot } from '../src/room.ts'

const member = { code: z.string().regex(roomCode), version: z.int() }
const commands = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), profile: profileSchema, listed: z.boolean().default(false), lab: z.boolean().default(false) }),
  z.object({ action: z.literal('join'), code: member.code, profile: profileSchema }),
  z.object({ action: z.enum(['sync', 'start', 'skip']), ...member, bots: z.int().min(0).max(5).default(0) }),
  z.object({ action: z.literal('move'), ...member, move: moveSchema }),
])
type Room = Omit<Snapshot, 'seat' | 'idle'> & { seats: string[]; updated: number }
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const ttl = 7 * 86400000
const idleAfter = 180000

type Store = {
  read(sql: string, code: string, cutoff: number): Promise<string | null>
  run(sql: string, ...values: (string | number)[]): Promise<number>
  list(sql: string, cutoff: number): Promise<OpenRoom[]>
}

const read = 'SELECT state FROM exchange_rooms WHERE code=? AND updated>?'
const write = 'UPDATE exchange_rooms SET state=?, version=?, updated=? WHERE code=? AND version=?'
const insert = 'INSERT OR IGNORE INTO exchange_rooms(code,state,version,updated) VALUES(?,?,?,?)'
const prune = 'DELETE FROM exchange_rooms WHERE updated<=?'
const open = `SELECT code, json_array_length(state, '$.profiles') AS players,
    json_extract(state, '$.lab') AS lab FROM exchange_rooms
    WHERE updated>? AND json_extract(state, '$.listed')=1 AND json_extract(state, '$.game') IS NULL
    AND json_array_length(state, '$.profiles')<6 ORDER BY updated DESC LIMIT 15`

export function roomService(db: Store, inviteOrigin?: string, clock = Date.now, rng: Random = randomInt) {
  return {
    async list() {
      const rows = await db.list(open, clock() - 10 * 60000)
      return rows.map((row) => ({ ...row, lab: !!row.lab }))
    },
    async command(body: unknown, auth = '') {
      const fail = (status: number, error: string) => ({ status, body: { error } })
      const parsed = commands.safeParse(body)
      if (!parsed.success) return fail(400, 'Check the name, room code and move.')
      const cmd = parsed.data
      const now = clock()
      let token: string | undefined
      let seat = 0
      let room: Room
      if (cmd.action === 'create') {
        await db.run(prune, now - ttl)
        token = randomBytes(32).toString('hex')
        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('')
        room = {
          code,
          version: 1,
          updated: now,
          listed: cmd.listed,
          lab: cmd.lab,
          profiles: [cmd.profile],
          seats: [hash(token)],
          game: null,
        }
        if (!await db.run(insert, code, JSON.stringify(room), 1, now))
          return fail(409, 'Please create a room again.')
      } else {
        const state = await db.read(read, cmd.code, now - ttl)
        if (!state) return fail(404, 'Room missing or expired.')
        room = JSON.parse(state)
        if (cmd.action === 'join') {
          if (room.game || room.seats.length >= 6) return fail(409, 'Room full or already playing.')
          if (room.profiles.some((p) => p.name.toLowerCase() === cmd.profile.name.toLowerCase()))
            return fail(409, 'Choose a different player name.')
          token = randomBytes(32).toString('hex')
          seat = room.seats.push(hash(token)) - 1
          room.profiles.push(cmd.profile)
        } else {
          seat = room.seats.indexOf(hash(auth.startsWith('Bearer ') ? auth.slice(7) : ''))
          if (seat < 0) return fail(403, 'This device has no seat in the room.')
          if (cmd.action !== 'sync' && cmd.version !== room.version)
            return fail(409, 'Board updated. Check the new turn.')
          if (cmd.action === 'start') {
            const count = room.seats.length + cmd.bots
            if (seat !== 0 || room.game || count < 2 || count > 6)
              return fail(403, 'Only the host can start with 2-6 players.')
            room.game = createGame(room.profiles.map((p) => ({ ...p, job: -1 })), cmd.bots, rng, room.lab)
          }
          if (cmd.action === 'move' || cmd.action === 'skip') {
            const game = room.game
            if (!game || game.winner !== null) return fail(409, 'Game is not active.')
            if (cmd.action === 'skip') {
              if (now - room.updated < idleAfter || game.active === seat)
                return fail(403, 'Turn is still active.')
              room.game = play(game, { type: 'timeout' }, rng)
            } else if (cmd.action === 'move') {
              if (game.active !== seat) return fail(403, 'Wait for your turn.')
              try {
                room.game = play(game, cmd.move, rng)
              } catch (err) {
                return fail(422, err instanceof Error ? err.message : 'Invalid move.')
              }
            }
          }
        }
        if (cmd.action !== 'sync') {
          // Resolve bot seats in the same versioned write. A human response stops the loop.
          while (room.game && room.game.winner === null && room.game.players[room.game.active].bot) {
            room.game = play(room.game, botMove(room.game), rng)
          }
          const previous = room.version++
          room.updated = now
          if (!await db.run(write, JSON.stringify(room), room.version, now, room.code, previous))
            return fail(409, 'Room changed. Try again.')
        } else if (cmd.version === room.version && now - room.updated < idleAfter) {
          return { status: 204, body: undefined }
        }
      }
      const { code, version, profiles, game } = room
      const snapshot: Snapshot = {
        code,
        inviteOrigin: game ? undefined : inviteOrigin,
        version,
        profiles,
        game,
        lab: room.lab,
        listed: room.listed,
        seat,
        idle: now - room.updated >= idleAfter,
      }
      return { status: 200, body: { snapshot, token } }
    },
  }
}
