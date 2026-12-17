import { createHash, randomBytes, randomInt } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { botMove, createGame, moveSchema, play, profileSchema } from '../src/game.ts'
import type { Random } from '../src/game.ts'
import type { Snapshot } from '../src/room.ts'

const member = { code: z.string().regex(/^[A-Z0-9]{8}$/), version: z.int() }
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

export function rooms(path: string, clock = Date.now, rng: Random = (limit) => randomInt(limit)) {
  const db = new DatabaseSync(path)
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS exchange_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, version INTEGER, updated INTEGER);
    CREATE INDEX IF NOT EXISTS exchange_freshness ON exchange_rooms(updated)`)
  const read = db.prepare('SELECT state FROM exchange_rooms WHERE code=? AND updated>?')
  const write = db.prepare('UPDATE exchange_rooms SET state=?, version=?, updated=? WHERE code=? AND version=?')
  const insert = db.prepare('INSERT OR IGNORE INTO exchange_rooms VALUES(?,?,?,?)')
  const prune = db.prepare('DELETE FROM exchange_rooms WHERE updated<=?')
  const open = db.prepare(`SELECT code, json_array_length(state, '$.profiles') AS players,
    json_extract(state, '$.lab') AS lab FROM exchange_rooms
    WHERE updated>? AND json_extract(state, '$.listed')=1 AND json_extract(state, '$.game') IS NULL
    AND json_array_length(state, '$.profiles')<6 ORDER BY updated DESC LIMIT 15`)
  const api = express.Router()
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const origin = req.get('origin')
    if (
      origin &&
      ['capacitor://localhost', 'https://localhost', process.env.APP_ORIGIN].includes(origin)
    ) {
      res.set('Access-Control-Allow-Origin', origin)
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      res.set('Access-Control-Allow-Methods', 'GET, POST')
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
  })
  api.use(
    rateLimit({ limit: 300, windowMs: 60000, message: { error: 'Slow down and try again shortly.' } }),
  )
  api.use(express.json({ limit: '4kb' }))
  api.get('/open', (_req, res) => {
    res.json(open.all(clock() - 10 * 60000).map((row) => ({ ...row, lab: !!row.lab })))
  })
  api.post(
    '/room',
    rateLimit({
      limit: 20,
      windowMs: 60000,
      skip: (req) => !['create', 'join'].includes(req.body?.action),
      message: { error: 'Too many room requests. Please wait a minute.' },
    }),
    (req, res) => {
      const fail = (status: number, error: string) => res.status(status).json({ error })
      const parsed = commands.safeParse(req.body)
      if (!parsed.success) return fail(400, 'Check the name, room code and move.')
      const cmd = parsed.data
      const now = clock()
      let token: string | undefined
      let seat = 0
      let room: Room
      if (cmd.action === 'create') {
        prune.run(now - ttl)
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
        if (!insert.run(code, JSON.stringify(room), 1, now).changes)
          return fail(409, 'Please create a room again.')
      } else {
        const row = read.get(cmd.code, now - ttl)
        if (!row) return fail(404, 'Room missing or expired.')
        room = JSON.parse(String(row.state))
        if (cmd.action === 'join') {
          if (room.game || room.seats.length >= 6) return fail(409, 'Room full or already playing.')
          if (room.profiles.some((p) => p.name.toLowerCase() === cmd.profile.name.toLowerCase()))
            return fail(409, 'Choose a different player name.')
          token = randomBytes(32).toString('hex')
          seat = room.seats.push(hash(token)) - 1
          room.profiles.push(cmd.profile)
        } else {
          const auth = req.get('authorization') ?? ''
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
          if (!write.run(JSON.stringify(room), room.version, now, room.code, previous).changes)
            return fail(409, 'Room changed. Try again.')
        } else if (cmd.version === room.version && now - room.updated < idleAfter) {
          return res.status(204).end()
        }
      }
      const { code, version, profiles, game } = room
      const snapshot: Snapshot = {
        code,
        version,
        profiles,
        game,
        lab: room.lab,
        listed: room.listed,
        seat,
        idle: now - room.updated >= idleAfter,
      }
      return res.json({ snapshot, token })
    },
  )
  return { api, close: () => db.close() }
}
