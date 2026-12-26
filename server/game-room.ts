import { randomBytes } from 'node:crypto'
import type { D1Database, DurableObjectState, WebSocket as Peer } from '@cloudflare/workers-types'
import { tableNames } from '../src/room.ts'
import type { Message } from '../src/chat.ts'
import type { Snapshot } from '../src/room.ts'
import { Chat, chatCommands, joinChat, leaveChat } from './chat.ts'
import { report } from './moderation.ts'
import { commands, hash, restore, seatOf, snapshot, transition, ttl } from './room-core.ts'
import { count } from './tally.ts'
import { milestone } from '../src/tally.ts'
import type { Command, Room } from './room-core.ts'
import { projectLobby } from './room-directory.ts'

declare const WebSocketPair: typeof import('@cloudflare/workers-types').WebSocketPair
declare const WebSocketRequestResponsePair: typeof import('@cloudflare/workers-types').WebSocketRequestResponsePair

export type RoomEnv = {
  ROOMS: D1Database
  LIVE_SOCKETS: string
  TABLE_CHAT: string
  CHAT_PILOT?: string
  REVIEWER_SECRET?: string
}

const error = (status: number, message: string) => Response.json({ error: message }, { status })

export class GameRoom {
  private ctx: DurableObjectState
  private env: RoomEnv

  constructor(ctx: DurableObjectState, env: RoomEnv) {
    this.ctx = ctx
    this.env = env
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  private view(room: Room, seat: number): Snapshot {
    return { ...snapshot(room, seat, Date.now()), live: {
      sockets: this.env.LIVE_SOCKETS === 'on', chat: this.chatEnabled,
    } }
  }

  private get pilot() {
    return this.env.TABLE_CHAT === 'text' && this.env.CHAT_PILOT === 'supervised'
      && (this.env.REVIEWER_SECRET?.length ?? 0) >= 32
  }
  private get chatEnabled() { return this.env.TABLE_CHAT === 'preset' || this.pilot }

  // Seats can move up in a lobby, so read the current seat from each socket rather than its fixed tag.
  private peers(seat?: number) {
    return this.ctx.getWebSockets().filter((peer) => {
      const held = peer.deserializeAttachment().seat
      return seat === undefined ? held >= 0 : held === seat
    })
  }

  private publish(room: Room) {
    for (const peer of this.peers()) {
      if (this.env.LIVE_SOCKETS !== 'on') peer.close(1000, 'Use HTTP')
      else this.send(peer, { snapshot: this.view(room, peer.deserializeAttachment().seat) })
    }
  }

  private send(peer: Peer, data: unknown) {
    try { peer.send(JSON.stringify(data)) }
    catch { peer.close(1011, 'Reconnect') }
  }

  private async updateDirectory(room: Room) {
    const { kv } = this.ctx.storage
    try {
      await projectLobby(this.env.ROOMS, room)
      const pending = kv.get<number>('pending')
      if (pending && pending <= room.version) kv.delete('pending')
    } catch {
      console.warn('Lobby update delayed')
    }
  }

  private schedule() {
    const storage = this.ctx.storage
    const room = storage.kv.get<Room>('room')
    if (!room) return
    const expires = room.updated + ttl
    return storage.setAlarm(storage.kv.get('pending') ? Math.min(expires, Date.now() + 30000) : expires)
  }

  async alarm() {
    const storage = this.ctx.storage
    const room = storage.kv.get<Room>('room')
    if (!room) return
    if (room.updated + ttl <= Date.now()) {
      for (const peer of this.ctx.getWebSockets()) peer.close(1000, 'Room expired')
      await storage.deleteAll()
      return
    }
    if (storage.kv.get('pending')) {
      if (room.updated + 600000 <= Date.now()) storage.kv.delete('pending')
      else await this.updateDirectory(room)
    }
    await this.schedule()
  }

  private async command(cmd: Command, code: string, auth: string) {
    const storage = this.ctx.storage
    const { kv } = storage
    const now = Date.now()
    const result = storage.transactionSync(() => {
      const saved = kv.get<Room>('room')
      const previous = saved ? restore(saved) : null
      if (cmd.action === 'create' || cmd.action === 'join') {
        // All seats can see game logs. Choose safe nicknames before creating any log entries.
        const name = cmd.profile.name
        if (!tableNames.includes(name) && !/^Player [1-6]$/.test(name) && name !== 'Guest') {
          const aliases = tableNames.slice(-6)
          cmd.profile.name = aliases.find(alias => !previous?.profiles.some(p => p.name === alias)) ?? aliases[0]
        }
      }
      const next = transition(cmd, code, previous, auth, now)
      if ('status' in next || cmd.action === 'sync') return next
      kv.put('room', next.room)
      const reached = next.room.game && milestone(previous?.game, next.room.game, true)
      if (reached) this.ctx.waitUntil(count(this.env.ROOMS, reached))
      if (next.token) joinChat(storage)
      if (cmd.action === 'leave' && !next.room.game) leaveChat(storage, next.seat)
      if (next.room.listed && (!next.room.game || cmd.action === 'start'))
        kv.put('pending', next.room.version)
      return next
    })
    if ('status' in result) return Response.json(result.body, { status: result.status })
    const { room, seat, token } = result
    if (cmd.action === 'leave') {
      // Unused passes name an old seat. Browsers ask for a new one when they connect.
      for (const [key] of kv.list({ prefix: 'pass:' })) kv.delete(key)
      for (const peer of this.peers()) {
        const { seat: held } = peer.deserializeAttachment()
        if (held === seat) {
          peer.serializeAttachment({ seat: -1 })
          peer.close(1000, 'Left the table')
        } else if (!room.game && held > seat) peer.serializeAttachment({ seat: held - 1 })
      }
      await this.schedule()
      this.publish(room)
      if (!room.game && this.chatEnabled) this.notify(new Chat(storage, this.pilot))
      if (kv.get('pending') === room.version) await this.updateDirectory(room)
      return Response.json({ left: true })
    }
    const view = this.view(room, seat)
    if (cmd.action === 'sync') {
      const changed = cmd.live && (cmd.live.sockets !== view.live?.sockets || cmd.live.chat !== view.live?.chat)
      if (cmd.version === room.version && !view.idle && !changed)
        return new Response(null, { status: 204 })
    } else {
      await this.schedule()
      this.publish(room)
      if (kv.get('pending') === room.version) await this.updateDirectory(room)
    }
    return Response.json({ snapshot: view, token })
  }

  private subscribe(request: Request, room: Room) {
    const protocols = request.headers.get('Sec-WebSocket-Protocol')?.split(',').map(s => s.trim())
    const [name, pass] = protocols ?? []
    if (name !== 'bay.v1' || !pass) return error(403, 'Missing pass.')
    const { kv } = this.ctx.storage
    const key = `pass:${hash(pass)}`
    const permit = kv.get<{ seat: number; until: number }>(key)
    if (!permit || permit.until <= Date.now()) return error(403, 'Pass expired.')
    kv.delete(key)
    const { seat } = permit
    if (this.peers(seat).length >= 3) return error(429, 'Too many connections.')
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ seat })
    const { cursor, revision } = new Chat(this.ctx.storage, this.pilot).state
    this.send(server, { snapshot: this.view(room, seat), chat: this.chatEnabled ? { cursor, revision } : undefined })
    return new Response(null, {
      status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': name },
    } as ResponseInit)
  }

  private notify(chat: Chat, message?: Message, preset = false) {
    const { cursor, revision } = chat.state
    for (const peer of this.peers()) {
      if (this.env.LIVE_SOCKETS !== 'on' || !this.chatEnabled) {
        peer.close(1000, 'Reconnect')
        continue
      }
      const { seat } = peer.deserializeAttachment()
      if (!message || chat.visible(seat, message, preset))
        this.send(peer, { chat: { cursor, revision, message } })
    }
  }

  private async chat(room: Room, seat: number, input: unknown) {
    if (!this.chatEnabled) return error(403, 'Chat is off.')
    const parsed = chatCommands.safeParse(input)
    if (!parsed.success) return error(400, 'Check the message or player.')
    const chat = new Chat(this.ctx.storage, this.pilot)
    const result = this.ctx.storage.transactionSync(() => chat.command(room, seat, parsed.data, Date.now()))
    if (result.error) return error(422, result.error)
    if (result.report) await report(this.env.ROOMS, room.code, seat, result.report)
    if (result.message) this.notify(chat, result.message, result.preset)
    if (result.refresh) this.notify(chat)
    if (result.page) return Response.json(result.page)
    return Response.json({ ok: true })
  }

  async fetch(request: Request) {
    const { pathname } = new URL(request.url)
    const code = this.ctx.id.name!
    const auth = request.headers.get('Authorization') ?? ''
    const data = request.method === 'POST' ? await request.json() : null
    if (pathname === '/room') {
      const parsed = commands.safeParse(data)
      if (!parsed.success || (parsed.data.action !== 'create' && parsed.data.code !== code))
        return error(400, 'Invalid room command.')
      return this.command(parsed.data, code, auth)
    }
    const { kv } = this.ctx.storage
    const saved = kv.get<Room>('room')
    if (!saved || saved.updated + ttl <= Date.now()) return error(404, 'Room missing or expired.')
    const room = restore(saved)
    if (pathname === '/review') {
      const chat = new Chat(this.ctx.storage, this.pilot)
      if (data.instance && data.instance !== chat.state.instance) return error(404, 'Room expired.')
      if (data.action === 'invite' && !this.pilot) return error(403, 'Pilot is off.')
      if (!this.ctx.storage.transactionSync(() => chat.review(data.target, data.action, data.seq)))
        return error(400, 'Invalid seat or message.')
      this.notify(chat)
      return Response.json({ ok: true })
    }
    if (pathname === '/chat') {
      const seat = seatOf(room, auth)
      if (seat < 0) return error(403, 'No seat.')
      return this.chat(room, seat, data)
    }
    if (this.env.LIVE_SOCKETS !== 'on') return error(503, 'Use HTTP.')
    if (pathname === '/socket') return this.subscribe(request, room)
    const seat = seatOf(room, auth)
    if (seat < 0) return error(403, 'No seat.')
    const pass = randomBytes(24).toString('hex')
    const prior = kv.get<string>(`latest:${seat}`)
    if (prior) kv.delete(prior)
    const key = `pass:${hash(pass)}`
    kv.put(key, { seat, until: Date.now() + 20000 })
    kv.put(`latest:${seat}`, key)
    return Response.json({ pass })
  }

  webSocketMessage(peer: Peer) {
    peer.close(1008, 'Send commands over HTTP')
  }

  webSocketClose(peer: Peer) { peer.close() }
  webSocketError(peer: Peer) { peer.close(1011) }
}
