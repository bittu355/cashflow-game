import { useEffect, useMemo } from 'react'
import type { ChatAction, ChatEvent, ChatPage, Content } from './chat'
import type { Ticket } from './room'
import { tableRequest } from './useLiveRoom'

type Send = Extract<ChatAction, { action: 'send' }>
type Conversation = {
  open: boolean
  unread: number
  muted: boolean
  loading: boolean
  sending: boolean
  draft: string
  notice: string
  error: string
  page?: ChatPage
  failed?: Send
  deal?: number
  board?: () => void
}

// The composer and message feed update independently of the board and its dialogs.
export class TableFeed {
  private ticket: Ticket
  private seat: number
  private listeners = new Set<() => void>()
  private controller = new AbortController()
  private revision = -1
  private fetchId = 0
  private restore?: () => void
  private state: Conversation = {
    open: false, unread: 0, muted: false, loading: false, sending: false,
    draft: '', notice: '', error: '',
  }
  constructor(ticket: Ticket, seat: number) {
    this.ticket = ticket
    this.seat = seat
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  get = () => this.state
  private set(change: Partial<Conversation>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach(notify => notify())
  }
  start() {
    this.controller = new AbortController()
    return () => { this.controller.abort(); this.fetchId++ }
  }
  show(deal?: number, restore?: () => void, board?: () => void) {
    this.restore = restore
    this.set({ open: true, unread: 0, notice: '', deal, board })
    void this.load()
  }
  close(returnToOffer = true) {
    const restore = this.restore
    this.restore = undefined
    this.set({ open: false, deal: undefined, board: undefined, page: undefined })
    this.fetchId++
    if (returnToOffer && restore) requestAnimationFrame(restore)
  }
  mute() { this.set({ muted: !this.state.muted, unread: 0 }) }
  write(draft: string) { this.set({ draft, failed: undefined, error: '', notice: '' }) }

  receive({ message, revision, cursor }: ChatEvent) {
    const { page, muted, open, unread } = this.state
    if (revision < this.revision) return
    if (revision > this.revision || !message) {
      this.revision = revision
      // A new authorisation decision invalidates every previously visible page.
      if (page && revision !== page.revision) this.set({ page: undefined, unread: 0 })
      if (open || page) void this.load()
      if (!message) return
      if (!open && !muted && message.seat !== this.seat) this.set({ unread: unread + 1 })
      return
    }
    if (page && cursor <= page.cursor) return
    if (!open && !muted && message.seat !== this.seat) this.set({ unread: unread + 1 })
    if (!page) {
      if (open) void this.load()
      return
    }
    if (cursor !== page.cursor + 1) {
      void this.load()
      return
    }
    this.set({ page: { ...page, cursor, messages: [...page.messages, message] } })
  }

  async load(older = false) {
    const { page } = this.state
    const id = ++this.fetchId
    const signal = this.controller.signal
    this.set({ loading: true })
    try {
      let query: ChatAction = older ? { action: 'page', before: page?.messages[0]?.seq }
        : { action: 'page', after: page?.cursor }
      for (;;) {
        const next: ChatPage = await tableRequest<ChatPage>('chat', this.ticket, query, signal)
        if (id !== this.fetchId || signal.aborted || next.revision < this.revision) return
        const current = this.state.page
        if (current && current.revision !== next.revision) {
          this.set({ page: undefined, unread: 0 })
          query = { action: 'page' }
          continue
        }
        this.revision = next.revision
        const forward = query.after !== undefined
        const last = next.messages.at(-1)?.seq
        const remaining = forward && next.more
        if (current) {
          const all = new Map(current.messages.map(m => [m.seq, m]))
          next.messages.forEach(m => all.set(m.seq, m))
          next.messages = [...all.values()].sort((a, b) => a.seq - b.seq)
          if (older) next.cursor = current.cursor
          if (forward) {
            next.cursor = Math.max(current.cursor, next.more && last ? last : next.cursor)
            next.more = current.more
          }
        }
        this.set({
          page: next, loading: false,
          ...(next.mode !== 'text' && this.state.draft && { draft: '', failed: undefined }),
          ...(!this.state.failed && { error: '' }),
        })
        if (!remaining || !last) break
        query = { action: 'page', after: last }
      }
    } catch {
      if (id === this.fetchId && !signal.aborted)
        this.set({ loading: false, error: 'Could not refresh chat. Try again.' })
    }
  }

  async act(cmd: Exclude<ChatAction, { action: 'page' }>) {
    if (this.state.sending) return
    const signal = this.controller.signal
    this.set({ sending: true, error: '', notice: '' })
    try {
      await tableRequest('chat', this.ticket, cmd, signal)
      if (signal.aborted) return
      if (cmd.action === 'send') {
        this.set({ failed: undefined, draft: 'text' in cmd.content ? '' : this.state.draft })
        if (this.state.open) await this.load()
      } else if (cmd.action === 'report') this.set({ notice: 'Report sent for review.' })
      else await this.load()
    } catch (e) {
      if (!signal.aborted) this.set({
        failed: cmd.action === 'send' ? cmd : undefined,
        error: e instanceof Error && e.name === 'Error' ? e.message : 'Message not confirmed. Try again.',
      })
    } finally {
      if (!signal.aborted) this.set({ sending: false })
    }
  }
  send(content: Content) {
    const id = crypto.randomUUID()
    return this.act({ action: 'send', id, content, deal: this.state.deal })
  }
  retry() {
    return this.state.failed ? this.act(this.state.failed) : this.load()
  }
}

export function useTableChat(ticket: Ticket | null, seat: number | undefined) {
  const feed = useMemo(() => ticket && seat !== undefined ? new TableFeed(ticket, seat) : undefined, [ticket, seat])
  useEffect(() => feed?.start(), [feed])
  return feed
}

export function useChatFallback(feed: TableFeed | undefined, connected: boolean) {
  useEffect(() => {
    if (!feed || connected) return
    const timer = setInterval(() => {
      if (!document.hidden && feed.get().open && !feed.get().loading) void feed.load()
    }, 3500)
    return () => clearInterval(timer)
  }, [connected, feed])
}
