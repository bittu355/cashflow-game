import { createHash, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod'
import { botMove, createGame, moveSchema, play, profileSchema } from '../src/game.ts'
import type { Random } from '../src/game.ts'
import { roomCode, type Snapshot } from '../src/room.ts'

const member = { code: z.string().regex(roomCode), version: z.int() }
export const commands = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), profile: profileSchema, listed: z.boolean().default(false), lab: z.boolean().default(false) }),
  z.object({ action: z.literal('join'), code: member.code, profile: profileSchema }),
  z.object({ action: z.literal('sync'), ...member, live: z.object({ sockets: z.boolean(), chat: z.boolean() }).optional() }),
  z.object({ action: z.enum(['start', 'skip']), ...member, bots: z.int().min(0).max(5).default(0) }),
  z.object({ action: z.literal('move'), ...member, move: moveSchema }),
])
export type Command = z.infer<typeof commands>
export type Room = Pick<Snapshot, 'code' | 'version' | 'profiles' | 'game' | 'listed' | 'lab'> & {
  seats: string[]; updated: number
}
export const hash = (value: string) => createHash('sha256').update(value).digest('hex')
export const ttl = 7 * 86400000
const idleAfter = 180000

export function newCode(prefix = '') {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return prefix + Array.from({ length: 8 - prefix.length }, () => alphabet[randomInt(alphabet.length)]).join('')
}

export function seatOf(room: Room, auth: string) {
  return room.seats.indexOf(hash(auth.startsWith('Bearer ') ? auth.slice(7) : ''))
}

export function snapshot(room: Room, seat: number, now: number, inviteOrigin?: string): Snapshot {
  const { code, version, profiles, game, listed, lab } = room
  return {
    code, version, profiles, listed, lab, seat,
    game: game && { ...game, decks: {} },
    idle: now - room.updated >= idleAfter,
    idleIn: Math.max(0, room.updated + idleAfter - now),
    inviteOrigin: game ? undefined : inviteOrigin,
  }
}

export const fail = (status: number, error: string) => ({ status, body: { error } })

// Both backends pass a freshly decoded room. Only a successful result can be committed.
export function transition(cmd: Command, code: string, room: Room | null, auth: string, now: number, rng: Random = randomInt) {
  if (cmd.action === 'create') {
    if (room) return fail(409, 'Please create a room again.')
    const token = randomBytes(32).toString('hex')
    return {
      room: { code, version: 1, updated: now, listed: cmd.listed, lab: cmd.lab,
        profiles: [cmd.profile], seats: [hash(token)], game: null },
      seat: 0, token,
    }
  }
  if (!room || room.updated <= now - ttl) return fail(404, 'Room missing or expired.')
  let token: string | undefined
  let seat: number
  if (cmd.action === 'join') {
    if (room.game || room.seats.length >= 6) return fail(409, 'Room full or already playing.')
    if (room.profiles.some((p) => p.name.toLowerCase() === cmd.profile.name.toLowerCase()))
      return fail(409, 'Choose a different player name.')
    token = randomBytes(32).toString('hex')
    seat = room.seats.push(hash(token)) - 1
    room.profiles.push(cmd.profile)
  } else {
    seat = seatOf(room, auth)
    if (seat < 0) return fail(403, 'This device has no seat in the room.')
    if (cmd.action === 'sync') return { room, seat, token }
    if (cmd.version !== room.version) return fail(409, 'Board updated. Check the new turn.')
    if (cmd.action === 'start') {
      const count = room.seats.length + cmd.bots
      if (seat !== 0 || room.game || count < 2 || count > 6)
        return fail(403, 'Only the host can start with 2-6 players.')
      room.game = createGame(room.profiles.map((p) => ({ ...p, job: -1 })), cmd.bots, rng, room.lab)
    } else {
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
  while (room.game && room.game.winner === null && room.game.players[room.game.active].bot)
    room.game = play(room.game, botMove(room.game), rng)
  room.version++
  room.updated = now
  return { room, seat, token }
}
