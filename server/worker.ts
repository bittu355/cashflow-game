import type { DurableObjectNamespace, RateLimit, WorkerVersionMetadata } from '@cloudflare/workers-types'
import { roomCode, type OpenRoom } from '../src/room.ts'
import type { RoomEnv } from './game-room.ts'
import { moderate } from './moderation.ts'
import { newCode, ttl } from './room-core.ts'
import { listRooms } from './room-directory.ts'
import { roomService } from './room-service.ts'
import { count } from './tally.ts'
import { tallyName } from '../src/tally.ts'
export { GameRoom } from './game-room.ts'

type Env = RoomEnv & {
  REQUESTS: RateLimit; SEATS: RateLimit; GAME_ROOMS: DurableObjectNamespace
  LIVE_ROOMS: string
  BUILD: WorkerVersionMetadata
}

export default {
  async scheduled(_event: unknown, env: Env) {
    const now = Date.now()
    await env.ROOMS.batch([
      env.ROOMS.prepare('DELETE FROM exchange_rooms WHERE updated<=?').bind(now - ttl),
      env.ROOMS.prepare('DELETE FROM live_lobbies WHERE updated<=?').bind(now - 86400000),
      // The daily sweep keeps report evidence for at most 30 days.
      env.ROOMS.prepare('DELETE FROM chat_reports WHERE created<=?').bind(now - 29 * 86400000),
    ])
  },
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    const { pathname } = url
    const headers = new Headers({ 'Cache-Control': 'no-store' })
    const origin = request.headers.get('Origin')
    if (origin === 'capacitor://localhost' || origin === 'https://localhost') {
      headers.set('Access-Control-Allow-Origin', origin)
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      headers.set('Access-Control-Allow-Methods', 'GET, POST')
    } else if (origin && origin !== url.origin) return new Response(null, { status: 403 })
    const fail = (status: number, error: string) => Response.json({ error }, { status, headers })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const db = env.ROOMS
    const service = roomService({
      read: (sql, code, cutoff) => db.prepare(sql).bind(code, cutoff).first<string>('state'),
      async run(sql, ...values) {
        return (await db.prepare(sql).bind(...values).run()).meta.changes
      },
      async list(sql, cutoff) {
        return (await db.prepare(sql).bind(cutoff).all<OpenRoom>()).results
      },
    })
    try {
      const key = request.headers.get('CF-Connecting-IP') ?? 'local'
      if (!(await env.REQUESTS.limit({ key })).success)
        return fail(429, 'Slow down and try again shortly.')
      if (pathname === '/health' && request.method === 'GET') {
        // Compile a read against every required D1 table without fetching player data.
        await db.prepare(`SELECT 1 FROM exchange_rooms, live_lobbies, chat_reports, tallies LIMIT 0`).all()
        if (env.BUILD.tag) headers.set('X-Capital-Bay-Release', env.BUILD.tag)
        return Response.json({ status: 'ok' }, { headers })
      }
      if (pathname === '/api/open' && request.method === 'GET')
        return Response.json(await listRooms(db), { headers })
      if (pathname === '/api/socket') {
        const [protocol, pass, code = ''] = request.headers.get('Sec-WebSocket-Protocol')?.split(',').map(s => s.trim()) ?? []
        if (!origin || request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket'
          || !roomCode.test(code) || !code.startsWith('1') || protocol !== 'bay.v1' || !pass)
          return fail(400, 'Invalid subscription.')
        return await env.GAME_ROOMS.getByName(code).fetch('https://room/socket', {
          headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': `${protocol}, ${pass}` },
        })
      }
      if (!['/api/room', '/api/pass', '/api/chat', '/api/moderate', '/api/crash', '/api/count'].includes(pathname) || request.method !== 'POST')
        return fail(404, 'Not found.')
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
        return fail(415, 'Expected JSON.')
      const length = request.headers.get('Content-Length')
      if (length === null || Number(length) > 4096) return fail(413, 'Invalid request size.')
      const input = await request.json().catch(() => null)
      if (['create', 'join'].includes(input?.action) && !(await env.SEATS.limit({ key })).success)
        return fail(429, 'Too many room requests. Please wait a minute.')
      if (pathname === '/api/crash') {
        const { name, at } = input ?? {}
        if (typeof name !== 'string' || typeof at !== 'string' || !/^\w{1,40}$/.test(name) || !/^[\w.:-]{1,80}$/.test(at)) return fail(400, 'Invalid crash report.')
        console.error('Browser crash', name, at, env.BUILD.tag)
        return new Response(null, { status: 204, headers })
      }
      if (pathname === '/api/count') {
        // Online tables are counted by their own room.
        if (typeof input?.name !== 'string' || !tallyName.test(input.name) || input.name.startsWith('online')) return fail(400, 'Unknown count.')
        await count(db, input.name)
        return new Response(null, { status: 204, headers })
      }
      const auth = request.headers.get('Authorization') ?? ''
      if (pathname === '/api/moderate') return await moderate(db, env.GAME_ROOMS, env.REVIEWER_SECRET, auth, input)
      const create = pathname === '/api/room' && input?.action === 'create'
      if (create ? env.LIVE_ROOMS === 'on' : typeof input?.code === 'string' && input.code.startsWith('1')) {
        for (let attempt = 0; attempt < 3; attempt++) {
          const code = create ? newCode('1') : input.code
          if (!roomCode.test(code)) return fail(400, 'Invalid code.')
          const result = await env.GAME_ROOMS.getByName(code).fetch(`https://room${pathname.slice(4)}`, {
            method: 'POST', headers: { Authorization: auth }, body: JSON.stringify(input),
          })
          if (create && result.status === 409) continue
          headers.set('Content-Type', 'application/json')
          return new Response(result.status === 204 ? null : await result.text(), { status: result.status, headers })
        }
        return fail(409, 'Please create a room again.')
      }
      if (pathname !== '/api/room') return fail(400, 'Not a live room.')
      const { status, body } = await service.command(input, auth)
      return body ? Response.json(body, { status, headers }) : new Response(null, { status, headers })
    } catch (error) {
      console.error('Room service failure', error instanceof Error ? error.name : 'unknown')
      return fail(503, 'Room service temporarily unavailable. Please try again.')
    }
  },
}
