import { useEffect, useEffectEvent, useState } from 'react'
import type { ChatEvent } from './chat'
import type { Snapshot, Ticket } from './room'

export async function tableRequest<T>(path: 'chat' | 'pass', ticket: Ticket, body: object, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${import.meta.env.VITE_ROOM_ORIGIN || ''}/api/${path}`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(9000)]),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ticket.token}` },
    body: JSON.stringify({ ...body, code: ticket.code }),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Connection interrupted.')
  return data
}

export function useLiveRoom(ticket: Ticket | null, receive: (snapshot: Snapshot) => void,
  chat: (event: ChatEvent) => void, sync: () => void) {
  const [connected, setConnected] = useState<Ticket | null>(null)
  const deliver = useEffectEvent((packet: { snapshot?: Snapshot; chat?: ChatEvent }) => {
    if (packet.snapshot) receive(packet.snapshot)
    if (packet.chat) chat(packet.chat)
  })
  const refresh = useEffectEvent(sync)
  useEffect(() => {
    if (!ticket) return
    let socket: WebSocket | undefined
    let handshake: AbortController | undefined
    let timer: number
    let heartbeat: number
    let deadline: number
    let failures = 0
    function stop() {
      clearTimeout(timer)
      clearTimeout(deadline)
      clearInterval(heartbeat)
      heartbeat = 0
      handshake?.abort()
      const old = socket
      socket = undefined
      old?.close()
    }
    function retry() {
      stop()
      setConnected(null)
      const delay = Math.min(30000, 750 * 2 ** failures++) * (0.75 + Math.random() / 2)
      timer = window.setTimeout(connect, delay)
    }
    async function connect() {
      if (!ticket || document.hidden) return
      handshake = new AbortController()
      const { signal } = handshake
      try {
        const { pass } = await tableRequest<{ pass: string }>('pass', ticket, {}, signal)
        if (signal.aborted) return
        const url = new URL('/api/socket', import.meta.env.VITE_ROOM_ORIGIN || location.origin)
        url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
        const ws = socket = new WebSocket(url, ['bay.v1', pass, ticket.code])
        deadline = window.setTimeout(retry, 9000)
        ws.onclose = () => { if (ws === socket) retry() }
        ws.onmessage = ({ data }) => {
          if (ws !== socket || document.hidden) return
          if (data === 'pong') return clearTimeout(deadline)
          const packet = JSON.parse(data)
          if (packet.snapshot && !heartbeat) {
            clearTimeout(deadline)
            failures = 0
            setConnected(ticket)
            heartbeat = window.setInterval(() => {
              if (ws.readyState !== WebSocket.OPEN) return retry()
              ws.send('ping')
              deadline = window.setTimeout(retry, 9000)
            }, 30000)
          }
          deliver(packet)
        }
      } catch {
        if (!signal.aborted) retry()
      }
    }
    function resume() {
      stop()
      setConnected(null)
      if (!document.hidden) {
        refresh()
        timer = window.setTimeout(connect, 0)
      }
    }
    timer = window.setTimeout(connect, 0)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('online', resume)
    window.addEventListener('pageshow', resume)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('online', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [ticket])
  return !!ticket && connected === ticket
}
