import type { D1Database, RateLimit } from '@cloudflare/workers-types'
import type { OpenRoom } from '../src/room.ts'
import { roomService } from './room-service.ts'

type Env = { ROOMS: D1Database; REQUESTS: RateLimit; SEATS: RateLimit }

export default {
  async fetch(request: Request, env: Env) {
    const { pathname } = new URL(request.url)
    const headers = new Headers({ 'Cache-Control': 'no-store' })
    const origin = request.headers.get('Origin')
    if (origin === 'capacitor://localhost' || origin === 'https://localhost') {
      headers.set('Access-Control-Allow-Origin', origin)
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      headers.set('Access-Control-Allow-Methods', 'GET, POST')
    }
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
        await db.prepare('SELECT code FROM exchange_rooms LIMIT 1').first()
        return Response.json({ status: 'ok' }, { headers })
      }
      if (pathname === '/api/open' && request.method === 'GET')
        return Response.json(await service.list(), { headers })
      if (pathname !== '/api/room' || request.method !== 'POST') return fail(404, 'Not found.')
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
        return fail(415, 'Expected JSON.')
      const length = request.headers.get('Content-Length')
      if (length === null || Number(length) > 4096) return fail(413, 'Invalid request size.')
      const input = await request.json().catch(() => null)
      if (['create', 'join'].includes(input?.action) && !(await env.SEATS.limit({ key })).success)
        return fail(429, 'Too many room requests. Please wait a minute.')
      const { status, body } = await service.command(input, request.headers.get('Authorization') ?? '')
      return body ? Response.json(body, { status, headers }) : new Response(null, { status, headers })
    } catch (error) {
      console.error('Room service failure', error instanceof Error ? error.name : 'unknown')
      return fail(503, 'Room service temporarily unavailable. Please try again.')
    }
  },
}
