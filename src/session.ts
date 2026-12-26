import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { moveTiming } from './audio'
import { botMove, play } from './game.ts'
import type { Game, Move } from './game.ts'
import type { OpenRoom, RequestBody, Snapshot, Ticket } from './room.ts'
import { milestone } from './tally'
import { upgrade } from './upgrade'
import { useLiveRoom } from './useLiveRoom'
import { useChatFallback, useTableChat } from './useTableChat'

// Harbor Stories and the first Bay Exchange rules use other boards and turns. Leave their saves alone.
const localKey = 'bay.exchange.local.v2'
const roomKey = 'bay.exchange.seat.v2'
const guideKey = 'bay.first-turn.v1'
const paceKey = 'bay.pace.v1'
const practiceKey = 'bay.deal-practice.v1'
export const paces = { Quick: 0.65, Normal: 1, Relaxed: 1.7 }
type Pace = keyof typeof paces
function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
function save(key: string, data: unknown) {
  try {
    if (data === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
const host = import.meta.env.VITE_ROOM_ORIGIN || ''
export const onlineReady = !Capacitor.isNativePlatform() || /^https:\/\//.test(host)
export const webOrigin = Capacitor.isNativePlatform() ? host : location.origin

// Adds one to a daily total. It carries no name, device or room.
function countGame(before: Game | null | undefined, after: Game) {
  const name = milestone(before, after)
  if (!name || !import.meta.env.PROD || !navigator.onLine) return
  void fetch(`${host}/api/count`, {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  }).catch(() => {})
}

export async function openRooms(): Promise<OpenRoom[]> {
  const response = await fetch(`${host}/api/open`, { cache: 'no-store' })
  if (!response.ok) throw Error('Could not load rooms.')
  return response.json()
}

export function useSession(left: () => void) {
  const [local, setLocal] = useState(() => upgrade(load<Game>(localKey)))
  const [ticket, setTicket] = useState(() => load<Ticket>(roomKey))
  const [room, setRoom] = useState<(Snapshot & { since?: number }) | null>(null)
  const [mode, setMode] = useState<'home' | 'local' | 'online' | 'practice'>('home')
  const [exercise, setExercise] = useState<Game | null>(null)
  const [practice, setPractice] = useState(() => load<Record<string, boolean>>(practiceKey) ?? {})
  const [exerciseHints, setExerciseHints] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [unsaved, setUnsaved] = useState(false)
  const [intro, setIntro] = useState(false)
  const [guide, setGuide] = useState(() => load<string>(guideKey) === 'active')
  const [pace, setPace] = useState<Pace>(() => load<Pace>(paceKey) ?? 'Normal')
  const generation = useRef(0)
  const requests = useRef(new Set<AbortController>())
  const changing = useRef(false)
  const game = mode === 'local' ? local : mode === 'online' ? room?.game : mode === 'practice' ? exercise : null
  const shared = mode !== 'online' && game && game.players.filter(p => !p.bot).length > 1
  const preference = shared ? `seat-${game.active}` : 'personal'
  function setWorkItOut(value: boolean) {
    if (mode === 'practice') return setExerciseHints({ ...exerciseHints, [preference]: value })
    const next = { ...practice, [preference]: value }
    setPractice(next)
    save(practiceKey, next)
  }
  function rehearse(next: Game | null = null) {
    setExercise(next)
    setExerciseHints({})
    setMode('practice')
    setIntro(false)
    setError('')
  }
  const home = useCallback(() => {
    generation.current++
    requests.current.forEach(controller => controller.abort())
    setExercise(null)
    setMode('home')
    setIntro(false)
    setRoom(null)
    setError('')
    setOffline(false)
    setBusy(false)
    changing.current = false
  }, [])
  function guideTurn(enabled: boolean) {
    setGuide(enabled)
    save(guideKey, enabled ? 'active' : 'done')
  }
  function start(next: Game, deal = false) {
    countGame(deal ? null : local, next)
    if (deal) {
      const first = next.players.length === 1 && load<string>(guideKey) !== 'done'
      if (first) guideTurn(true)
      else setGuide(false)
    } else if (guide && next.turn > 1) {
      save(guideKey, 'done')
      if (next.roll || next.turn > 2) setGuide(false)
    }
    setUnsaved(!save(localKey, next))
    setLocal(next)
    setIntro(deal)
    setMode('local')
    setError('')
  }
  const receive = useCallback((next: Snapshot) => {
    setOffline(false)
    setRoom(old => {
      if (old && old.code === next.code) {
        if (old.version > next.version) return old
        if (old.version === next.version) {
          if (old.idle && !next.idle) return old
          return { ...old, idle: next.idle, idleIn: next.idleIn, live: next.live }
        }
      }
      // The first snapshot establishes the baseline. Only replay moves seen since then.
      return { ...next, since: old?.code === next.code ? old.game?.last?.n ?? 0 : undefined }
    })
  }, [])
  const [refresh, setRefresh] = useState(0)
  const request = useCallback(async (body: RequestBody, seat?: Ticket | null) => {
    const sync = body.action === 'sync'
    if (changing.current) return
    const id = generation.current
    if (!sync) {
      changing.current = true
      setBusy(true)
      setError('')
    }
    const controller = new AbortController()
    requests.current.add(controller)
    const timer = setTimeout(() => controller.abort(), 9000)
    try {
      const response = await fetch(`${host}/api/room`, {
        signal: controller.signal,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(seat && { Authorization: `Bearer ${seat.token}` }),
        },
        body: JSON.stringify({ ...body, ...(seat && { code: seat.code }) }),
      })
      const data = response.status === 204 ? null : await response.json()
      if (id !== generation.current) return
      setOffline(false)
      if (!response.ok) {
        if (!sync && seat) setRefresh(n => n + 1)
        if (sync && (response.status === 403 || response.status === 404)) {
          save(roomKey, null)
          setTicket(null)
          setMode('home')
          setRoom(null)
        }
        setError(data?.error || 'Room unavailable.')
        return
      }
      if (!data) return
      if (data.left) {
        save(roomKey, null)
        setTicket(null)
        home()
        left()
        return
      }
      const next: Snapshot = data.snapshot
      if (data.token) {
        const nextTicket = { code: next.code, token: data.token }
        setUnsaved(!save(roomKey, nextTicket))
        setTicket(nextTicket)
        setIntro(true)
      }
      receive(next)
      setMode('online')
    } catch {
      if (id === generation.current) {
        if (sync) setOffline(true)
        else {
          if (seat) setRefresh(n => n + 1)
          setError('Connection interrupted. Check the board before trying again.')
        }
      }
    } finally {
      clearTimeout(timer)
      requests.current.delete(controller)
      if (!sync && id === generation.current) {
        changing.current = false
        setBusy(false)
      }
    }
  }, [receive, home, left])
  const version = room?.version ?? -1
  const active = mode === 'online' ? ticket : null
  const live = room?.live
  const chat = useTableChat(room?.live?.chat ? active : null, room?.seat)
  const connected = useLiveRoom(room?.live?.sockets ? active : null,
    receive, event => chat?.receive(event), () => void request({ action: 'sync', version: -1 }, ticket))
  useChatFallback(chat, connected)
  const idleIn = room?.idleIn
  useEffect(() => {
    if (!active || !refresh) return
    const timer = setTimeout(() => void request({ action: 'sync', version: -1 }, active), 0)
    return () => clearTimeout(timer)
  }, [refresh, active, request])
  useEffect(() => {
    if (!connected || !active || !idleIn || game?.winner != null) return
    const timer = setTimeout(() => void request({ action: 'sync', version: -1 }, active), idleIn + 100)
    return () => clearTimeout(timer)
  }, [connected, active, game, idleIn, request])
  useEffect(() => {
    if (!ticket || mode !== 'online' || (connected && !offline) || game?.winner != null) return
    let stopped = false
    let polling = false
    let timer: number
    async function poll() {
      if (polling) return
      polling = true
      if (!document.hidden) await request({ action: 'sync', version, live }, ticket)
      polling = false
      if (!stopped) timer = window.setTimeout(poll, 1800)
    }
    timer = window.setTimeout(poll, version < 0 ? 0 : 1800)
    const resume = () => {
      if (!document.hidden) {
        clearTimeout(timer)
        void poll()
      }
    }
    document.addEventListener('visibilitychange', resume)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [ticket, mode, version, request, game?.winner, connected, offline, live])
  useEffect(() => {
    if (intro || !game || game.winner !== null || !game.players[game.active].bot || mode !== 'local') return
    const { first, each } = moveTiming(game.roll || 1)
    const landed = game.last?.events.includes('rolled')
    const travel = landed ? (first + (game.roll - 1) * each) * 1000 : 0
    const pause = landed || game.last?.events.includes('drew') ? 1450 : 850
    const timer = setTimeout(() => {
      const next = play(game, botMove(game))
      countGame(game, next)
      setUnsaved(!save(localKey, next))
      setLocal(next)
    }, travel + pause * (paces[pace] ?? 1))
    return () => clearTimeout(timer)
  }, [game, mode, intro, pace])
  function move(action: Move) {
    if (!game || game.players[game.active].bot || intro) return
    if (mode === 'practice' && !game.roll) return
    if (mode === 'online') return void request({ action: 'move', version, move: action }, ticket)
    try {
      const next = play(game, action)
      if (mode === 'practice') setExercise(next)
      else start(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Move unavailable.')
    }
  }
  return {
    home,
    start,
    rehearse,
    workItOut: mode === 'practice' ? (exerciseHints[preference] ?? true) : (practice[preference] ?? !shared),
    setWorkItOut,
    sharedSeat: shared ? game.players[game.active].name : undefined,
    intro,
    guide: mode === 'local' && game?.players.length === 1 && guide,
    guideTurn,
    pace,
    setPace: (next: Pace) => { setPace(next); save(paceKey, next) },
    begin: () => setIntro(false),
    move,
    room,
    chat,
    connected,
    ticket,
    game,
    busy,
    error,
    offline,
    unsaved,
    mode,
    setMode,
    setError,
    hasSave: local?.winner === null,
    hasResult: local?.winner != null,
    connect: (body: RequestBody) => request(body),
    command: (action: 'cover' | 'start', bots = 0) => request({ action, version, bots }, ticket),
    seat: (action: 'leave' | 'return') => request({ action }, ticket),
  }
}
export type Session = ReturnType<typeof useSession>
