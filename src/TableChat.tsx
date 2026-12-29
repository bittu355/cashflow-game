import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowLeft, ChevronRight, Ellipsis, MessageCircle, MessagesSquare,
  Send, ShieldCheck, Volume2, VolumeX, X,
} from 'lucide-react'
import { phrases, reasons, messageLimit } from './chat'
import type { ChatPage, Message } from './chat'
import { Piece } from './Art'
import { coinOf } from './room'
import type { Snapshot } from './room'
import type { TableFeed } from './useTableChat'
import './chat.css'

type Props = { room: Snapshot; feed: TableFeed }
type Selection = { seat: number; seq?: number }
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

export function ChatButton({ feed, board }: { feed: TableFeed; board?: () => void }) {
  const { open, unread, muted } = useSyncExternalStore(feed.subscribe, feed.get)
  return (
    <button type="button" className="table-talk" aria-label={`Table chat${unread ? `, ${unread} unread` : ''}`}
      aria-expanded={open} aria-haspopup="dialog" onClick={() => open ? feed.close() : feed.show(undefined, undefined, board)}>
      {muted ? <VolumeX size={19} /> : <MessageCircle size={19} />}
      <span>Chat</span>
      {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
    </button>
  )
}

function Controls({ room, feed, page, selection, back }: Props & {
  page: ChatPage; selection?: Selection; back: () => void
}) {
  const [reason, setReason] = useState<typeof reasons[number]>('Harassment')
  const [chosen, setChosen] = useState(selection)
  const target = chosen?.seat
  const blocked = target !== undefined && page.blocked.includes(target)
  const paused = target !== undefined && page.silenced.includes(target)
  return (
    <div className="chat-safety">
      <button className="chat-link" onClick={back}><ArrowLeft size={17} /> Back to chat</button>
      {target === undefined ? <>
        <h3>People at the table</h3>
        {room.profiles.map((p, i) => i !== room.seat && (
          <button key={i} className="chat-person" onClick={() => setChosen({ seat: i })}>
            <Piece seat={i} coin={coinOf(room.game?.players ?? room.profiles, i)} size={34} />
            {p.name} {page.blocked.includes(i) && '(blocked)'} <ChevronRight size={17} />
          </button>
        ))}
        <p>Be kind. Keep contact details, real names and passwords private. No links, threats or harassment.</p>
        <p>Messages stay until the room expires, seven days after its last game or lobby change.
          Reports include the selected message or nickname and are kept for up to 30 days.</p>
        {page.mode === 'text' && <button className="quiet" onClick={() => feed.act({ action: 'rules', accept: false })}>
          Switch to quick replies only
        </button>}
      </> : <>
        <h3>{room.profiles[target].name}</h3>
        <p>Blocking hides their messages for you in this room. It does not change the game.</p>
        <button className="quiet" onClick={() => {
          void feed.act({ action: 'block', target, enabled: !blocked })
          back()
        }}>{blocked ? 'Unblock player' : 'Block player'}</button>
        {room.seat === 0 && <button className="quiet" onClick={() =>
          feed.act({ action: 'silence', target, enabled: !paused })}>
          {paused ? 'Allow posting' : 'Pause posting for this player'}
        </button>}
        <label>Reason for reporting
          <select value={reason} onChange={e => setReason(e.target.value as typeof reason)}>
            {reasons.map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
        <small>We save the selected {chosen?.seq ? 'message' : 'nickname'} and report details.
          Reports are not monitored live. Block the player to hide their messages now.</small>
        <button className="primary" onClick={() => {
          void feed.act({ action: 'report', target, reason, seq: chosen?.seq })
          back()
        }}>Report {chosen?.seq ? 'message' : 'player'}</button>
      </>}
    </div>
  )
}

function Transcript({ room, feed, page, select }: Props & { page: ChatPage; select: (s: Selection) => void }) {
  const log = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const previous = useRef<{ first?: number; top: number; height: number } | undefined>(undefined)
  const [readingAt, setReadingAt] = useState<number>()
  const { messages } = page
  function bottom() {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }
  useLayoutEffect(() => {
    const el = log.current!
    const old = previous.current
    if (old?.first && messages[0]?.seq < old.first)
      el.scrollTop = old.top + el.scrollHeight - old.height
    else if (pinned.current) bottom()
    previous.current = { first: messages[0]?.seq, height: el.scrollHeight, top: el.scrollTop }
  }, [messages])
  const row = (m: Message, i: number) => {
    const name = room.profiles[m.seat]?.name ?? `Seat ${m.seat + 1}`
    const last = messages[i - 1]
    const bookmark = !last || m.card !== last.card || m.turn !== last.turn
    const group = bookmark || m.seat !== last.seat || m.time - last.time > 120000
    return (
      <li key={m.seq}>
        {bookmark && <div className="chat-mark">{m.turn ? `Turn ${m.turn}` : 'Lobby'}{m.card && ` / ${m.card}`}</div>}
        <div className={`chat-line${group ? ' start' : ''}`}>
          {group && <Piece seat={m.seat} coin={coinOf(room.game?.players ?? room.profiles, m.seat)} size={34} />}
          <div>
            {group && <b>{name}{room.seat === m.seat && ' (you)'} <time>{time.format(m.time)}</time></b>}
            <p dir="auto">{m.text}</p>
          </div>
          {m.seat !== room.seat && <button aria-label={`Options for ${name}’s message`} onClick={() => select(m)}>
            <Ellipsis size={20} />
          </button>}
        </div>
      </li>
    )
  }
  return (
    <div className="chat-scroll" ref={log} onScroll={({ currentTarget: el }) => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 38
      if (previous.current) previous.current.top = el.scrollTop
      if (pinned.current) setReadingAt(undefined)
      else if (readingAt === undefined) setReadingAt(page.cursor)
    }}>
      {page.more && <button className="chat-link" onClick={() => feed.load(true)}>Earlier messages</button>}
      {!messages.length && <div className="chat-welcome">
        <MessagesSquare size={36} />
        <h3>{room.game ? 'Talk through the turn' : 'Say hello to the table'}</h3>
        <p>{room.game ? 'Discuss a deal here. Only actions on the board move money.' :
          'Your conversation stays with you when the game starts.'}</p>
      </div>}
      <ol role="log" aria-label="Table messages" aria-relevant="additions">{messages.map(row)}</ol>
      {readingAt !== undefined && <button className="chat-latest" onClick={bottom}>
        {(messages.at(-1)?.seq ?? 0) > readingAt ? 'New messages' : 'Jump to latest'}
      </button>}
    </div>
  )
}

function Composer({ feed, page, room }: Props & { page: ChatPage }) {
  const { draft, sending } = useSyncExternalStore(feed.subscribe, feed.get)
  const [more, setMore] = useState(false)
  const ended = room.game?.winner != null
  if (page.cursor >= messageLimit || page.silenced.includes(room.seat))
    return <p className="chat-compose">{page.silenced.includes(room.seat) ?
      'Posting is paused for your seat.' : 'This conversation is now read-only.'}</p>
  return (
    <div className="chat-compose">
      {page.cursor >= messageLimit - 50 && <small>{messageLimit - page.cursor} messages left in this room.</small>}
      {page.mode === 'invite' && <details>
        <summary>Supervised text pilot</summary>
        <p>Use kind words. No harassment, threats, links or sharing personal details.
          Everyone with text enabled can see your messages. Reports go to review.</p>
        <button className="quiet" onClick={() => feed.act({ action: 'rules', accept: true })}>Accept rules and enable text</button>
      </details>}
      <div className="chat-reply-title">
        <b>Quick replies</b>
        {!ended && <button onClick={() => setMore(!more)}>{more ? 'Greetings' : 'Deal talk'} <ChevronRight size={16} /></button>}
      </div>
      <div className="chat-replies">
        {phrases.map((phrase, index) => (ended ? [2, 3, 8, 9].includes(index) : index < 8 && (index >= 4) === more) &&
          <button key={index} disabled={sending} onClick={() => feed.send({ phrase: index })}>{phrase}</button>)}
      </div>
      {page.mode === 'text' && <form onSubmit={e => {
        e.preventDefault()
        if (draft.trim()) void feed.send({ text: draft.trim() })
      }}>
        <input type="text" maxLength={280} aria-label="Message the table" placeholder="Message the table"
          autoComplete="off" value={draft} readOnly={sending} onChange={e => feed.write(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault() }} />
        <button aria-label="Send message" disabled={sending || !draft.trim()}
          onPointerDown={e => e.preventDefault()}><Send size={21} /></button>
      </form>}
    </div>
  )
}

function ChatPanel({ room, feed, connected }: Props & { connected: boolean }) {
  const { page, muted, notice, error, deal, board, loading } = useSyncExternalStore(feed.subscribe, feed.get)
  const ref = useRef<HTMLDialogElement>(null)
  const [controls, setControls] = useState<Selection | true>()
  const game = room.game
  const ended = deal !== undefined && game?.deal?.id !== deal
  const mine = game?.active === room.seat && game.winner === null
  const close = () => feed.close(!ended)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const before = document.activeElement
    const wide = matchMedia('(min-width: 1480px) and (min-height: 700px)')
    const viewport = window.visualViewport
    const resize = () => {
      dialog.style.setProperty('--chat-height', `${viewport?.height ?? window.innerHeight}px`)
      dialog.style.setProperty('--chat-top', `${viewport?.offsetTop ?? 0}px`)
    }
    const display = () => {
      const dock = wide.matches && !document.querySelector('.table[data-tab="Finances"]') && deal === undefined
      dialog.close()
      dialog.classList.toggle('docked', dock)
      if (dock) dialog.show()
      else dialog.showModal()
      resize()
    }
    display()
    wide.addEventListener('change', display)
    viewport?.addEventListener('resize', resize)
    viewport?.addEventListener('scroll', resize)
    return () => {
      dialog.close()
      wide.removeEventListener('change', display)
      viewport?.removeEventListener('resize', resize)
      viewport?.removeEventListener('scroll', resize)
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [deal])
  return (
    <dialog className="table-chat" aria-labelledby="chat-title" ref={ref}
      onCancel={e => { e.preventDefault(); close() }}
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); close() } }}
      onClick={e => { if (e.target === ref.current) close() }}>
      <div className="chat-head">
        <div><h2 id="chat-title">Table chat</h2><small>{connected ? 'Live' : 'Refreshing'} · {room.profiles.length} at the table</small></div>
        <button aria-label={muted ? 'Unmute chat' : 'Mute chat'} onClick={() => feed.mute()}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button aria-label="Chat safety and players" onClick={() => setControls(controls ? undefined : true)}><ShieldCheck /></button>
        <button aria-label="Close chat" onClick={close}><X /></button>
      </div>
      <div className="chat-turn" role="status">
        {ended ? 'This offer has ended.' : deal !== undefined ? `Turn ${game?.turn} / ${game?.offers[0]?.name}` :
          !game ? 'Everyone at this table can read quick replies.' :
          game.winner !== null ? 'Game complete' : mine ? 'Your decision' : `${game.players[game.active].name}’s turn`}
        {deal !== undefined ? <button onClick={close}>{ended ? 'Back to board' : 'Return to offer'}</button> :
          mine && <button onClick={() => { close(); board?.() }}>Go to board</button>}
      </div>
      {page && controls ? <Controls room={room} feed={feed} selection={controls === true ? undefined : controls}
        page={page} back={() => setControls(undefined)} /> : <>
        {page ? <Transcript room={room} feed={feed} page={page} select={setControls} />
          : <div className="chat-scroll" role="status">{loading && 'Opening conversation...'}</div>}
        {page && !ended && <Composer feed={feed} room={room} page={page} />}
      </>}
      {(error || notice) && <div role="status" className="chat-notice">
        {error || notice} {error && <button onClick={() => feed.retry()}>Retry</button>}
      </div>}
    </dialog>
  )
}

export default function TableChat(props: Props & { connected: boolean }) {
  const { open } = useSyncExternalStore(props.feed.subscribe, props.feed.get)
  return open ? <ChatPanel {...props} /> : null
}
