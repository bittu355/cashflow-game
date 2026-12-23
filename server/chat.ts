import { z } from 'zod'
import type { DurableObjectStorage } from '@cloudflare/workers-types'
import { messageLimit, phrases, reasons } from '../src/chat.ts'
import type { ChatPage, Message } from '../src/chat.ts'
import type { Room } from './room-core.ts'

const target = z.int().min(0).max(5)
const seq = z.int().positive().max(messageLimit)
export const chatCommands = z.discriminatedUnion('action', [
  z.object({ action: z.literal('page'), before: seq.optional(), after: seq.or(z.literal(0)).optional() }),
  z.object({ action: z.literal('send'), id: z.uuid(), deal: z.int().optional(),
    content: z.union([
      z.strictObject({ phrase: z.int().min(0).lt(phrases.length) }),
      z.strictObject({ text: z.string().trim().min(1).max(280) }),
    ]) }),
  z.object({ action: z.enum(['block', 'silence']), target, enabled: z.boolean() }),
  z.object({ action: z.literal('report'), target, seq: seq.optional(), reason: z.enum(reasons) }),
  z.object({ action: z.literal('rules'), accept: z.boolean() }),
])

type Member = { from: number; blocks: number[]; invited?: boolean; accepted?: boolean }
type Controls = {
  instance: string
  pilot?: boolean
  members: Member[]
  silenced: number[]
  restricted: number[]
  cursor: number
  revision: number
}

export function joinChat(store: DurableObjectStorage) {
  const state = store.kv.get<Controls>('chat') ?? {
    instance: crypto.randomUUID(), members: [], silenced: [], restricted: [], cursor: 0, revision: 0,
  }
  if (!state.members.length) {
    store.sql.exec(`CREATE TABLE IF NOT EXISTS messages (
      seq INTEGER PRIMARY KEY, seat INTEGER, time INTEGER, turn INTEGER, card TEXT,
      text TEXT, preset INTEGER, send_id TEXT, removed INTEGER DEFAULT 0, UNIQUE(seat,send_id)
    ); CREATE INDEX IF NOT EXISTS sent ON messages(time)`)
  }
  state.members.push({ from: state.cursor + 1, blocks: [] })
  store.kv.put('chat', state)
}

// Later seats move up one place when a player leaves the lobby, taking their history with them.
export function leaveChat(store: DurableObjectStorage, seat: number) {
  const state = store.kv.get<Controls>('chat')!
  const shift = (list: number[]) => list.filter(i => i !== seat).map(i => i > seat ? i - 1 : i)
  state.members.splice(seat, 1)
  for (const member of state.members) member.blocks = shift(member.blocks)
  state.silenced = shift(state.silenced)
  state.restricted = shift(state.restricted)
  // Open reports name the old seat numbers. A new instance stops them restricting someone else.
  state.instance = crypto.randomUUID()
  state.revision++
  store.sql.exec('DELETE FROM messages WHERE seat=?', seat)
  store.sql.exec('UPDATE messages SET seat=seat-1 WHERE seat>?', seat)
  store.kv.put('chat', state)
}

function toggle(list: number[], seat: number, enabled: boolean) {
  return enabled ? [...new Set([...list, seat])] : list.filter(i => i !== seat)
}

// Conservative rejection for the supervised text pilot, not an age or consent check.
export function allowedText(raw: string) {
  const text = raw.normalize('NFKC').toLowerCase()
  if (new TextEncoder().encode(raw).length > 1024 || /[\p{C}@:/\\<>]|\p{N}(?:[\s().+-]*\p{N}){5}|\.[a-z]{2,}/u.test(text)) return false
  if (/\b(?:phone|address|email|school|instagram|whatsapp|snapchat|discord|password|meet me|kill|stupid|idiot|hate|sex|nudes?)\b/.test(text)) return false
  return !/(?:fuck|shit|bitch|porn|asshole)/.test(text.replace(/[^a-z]/g, ''))
}

export class Chat {
  state: Controls
  private store: DurableObjectStorage
  private pilot: boolean

  constructor(store: DurableObjectStorage, pilot: boolean) {
    this.store = store
    this.state = store.kv.get<Controls>('chat')!
    this.pilot = pilot
    // A policy change must invalidate already loaded pages, not just the next send.
    if (Boolean(this.state.pilot) !== pilot) {
      this.state.pilot = pilot
      for (const member of this.state.members) {
        member.invited = false
        member.accepted = false
      }
      this.changed()
    }
  }

  mode(seat: number): ChatPage['mode'] {
    const member = this.state.members[seat]
    return this.pilot && member.invited ? (member.accepted ? 'text' : 'invite') : 'preset'
  }

  visible(seat: number, item: Message, preset: boolean) {
    const member = this.state.members[seat]
    return member.from <= item.seq && !member.blocks.includes(item.seat) && (preset || this.mode(seat) === 'text')
  }

  page(seat: number, before?: number, after?: number): ChatPage {
    const { members, cursor, revision, restricted, silenced } = this.state
    const { from, blocks } = members[seat]
    const forwards = after !== undefined
    const rows = this.store.sql.exec<Message>(`SELECT seq,seat,time,turn,card,text FROM messages
      WHERE seq>=? AND seq<? AND removed=0 AND (preset=1 OR ?=1)
      AND seat NOT IN (SELECT value FROM json_each(?))
      ORDER BY seq ${forwards ? 'ASC' : 'DESC'} LIMIT 51`,
    Math.max(from, (after ?? 0) + 1), before ?? cursor + 1, Number(this.mode(seat) === 'text'), JSON.stringify(blocks)).toArray()
    const messages = rows.slice(0, 50)
    return {
      messages: forwards ? messages : messages.reverse(), more: rows.length > 50,
      cursor, revision, blocked: blocks, silenced: [...new Set([...restricted, ...silenced])], mode: this.mode(seat),
    }
  }

  private changed() {
    this.state.revision++
    this.store.kv.put('chat', this.state)
  }

  review(target: number, action: 'remove' | 'restrict' | 'invite' | 'revoke', seq?: number) {
    const member = this.state.members[target]
    if (!member) return false
    if (action === 'remove') {
      if (!seq) return false
      this.store.sql.exec("UPDATE messages SET removed=1, text='' WHERE seq=? AND seat=?", seq, target)
    } else if (action === 'restrict') {
      this.state.restricted = toggle(this.state.restricted, target, true)
    } else {
      member.invited = action === 'invite'
      member.accepted = false
    }
    this.changed()
    return true
  }

  command(room: Room, seat: number, cmd: z.infer<typeof chatCommands>, now: number) {
    const { state, store } = this
    const { members } = state
    const member = members[seat]
    if (cmd.action === 'page') return { page: this.page(seat, cmd.before, cmd.after) }
    if (cmd.action === 'rules') {
      if (!this.pilot || !member.invited) return { error: 'Quick replies only.' }
      member.accepted = cmd.accept
      this.changed()
      return { refresh: true }
    }
    if (cmd.action !== 'send') {
      if (!members[cmd.target] || cmd.target === seat) return { error: 'Choose another player.' }
      if (cmd.action === 'report') {
        const item = cmd.seq ? this.page(seat, cmd.seq + 1).messages.at(-1) : undefined
        if (cmd.seq && (item?.seq !== cmd.seq || item?.seat !== cmd.target)) return { error: 'Message unavailable.' }
        return { report: {
          instance: state.instance, target: cmd.target, seq: cmd.seq ?? 0,
          reason: cmd.reason, evidence: item?.text ?? room.profiles[cmd.target].name,
        } }
      }
      if (cmd.action === 'silence') {
        if (seat !== 0) return { error: 'Only the host can silence a seat.' }
        state.silenced = toggle(state.silenced, cmd.target, cmd.enabled)
      } else member.blocks = toggle(member.blocks, cmd.target, cmd.enabled)
      this.changed()
      return { refresh: true }
    }
    const existing = store.sql.exec<{ seq: number }>('SELECT seq FROM messages WHERE seat=? AND send_id=?', seat, cmd.id).toArray()[0]
    if (existing) return { duplicate: existing.seq }
    if (state.cursor >= messageLimit) return { error: 'The conversation is read-only.' }
    if (state.restricted.includes(seat) || state.silenced.includes(seat)) return { error: 'Posting is paused for this seat.' }
    const preset = 'phrase' in cmd.content
    const text = 'phrase' in cmd.content ? phrases[cmd.content.phrase] : cmd.content.text
    if (!preset && (this.mode(seat) !== 'text' || !allowedText(text)))
      return { error: 'Use a quick reply or remove contact details, links and hurtful language.' }
    const card = cmd.deal !== undefined ? room.game?.offers[0]?.name : undefined
    if (cmd.deal !== undefined && (!card || cmd.deal !== room.game?.deal?.id)) return { error: 'That offer has ended.' }
    const recent = store.sql.exec<{ seat: number; time: number; text: string }>(
      'SELECT seat,time,text FROM messages WHERE time>?', now - 10000).toArray()
    const own = recent.filter(row => row.seat === seat)
    if (recent.length >= 20 || own.length >= 5 || own.some(row => row.text === text && row.time > now - 3000))
      return { error: 'Wait a few seconds before sending again.' }
    const message: Message = {
      seq: ++state.cursor, seat, time: now, text, turn: room.game?.turn ?? 0,
      card: card ?? null,
    }
    store.sql.exec(`INSERT INTO messages(seq,seat,time,text,turn,card,preset,send_id) VALUES(?,?,?,?,?,?,?,?)`,
      message.seq, seat, now, text, message.turn, message.card, Number(preset), cmd.id)
    store.kv.put('chat', state)
    return { message, preset }
  }
}
