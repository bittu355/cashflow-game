import type { Game, Move, Profile } from './game.ts'

export const roomCode = /^[A-Z0-9]{8}$/
export const seatColors = ['#cf4530', '#12768a', '#7246a6', '#9c6002', '#126c3c', '#a83673']
export const tableNames = ['Ana', 'Ben', 'Lee', 'Eva', 'Inez', 'Kai', 'Mae', 'Arun', 'Ada', 'Sam',
  'Rae', 'Noor', 'Ali', 'Uma', 'Jay', 'Lily', 'Finn', 'Luna', 'Otter', 'Puffin', 'Dolphin', 'Seal', 'Gull', 'Orca']
export type Ticket = { code: string; token: string }
export type OpenRoom = { code: string; players: number; lab: boolean }
export type Snapshot = {
  code: string
  inviteOrigin?: string
  seat: number
  profiles: Profile[]
  version: number
  game: Game | null
  idle: boolean
  idleIn?: number
  live?: { sockets: boolean; chat: boolean }
  listed: boolean
  lab: boolean
}
export type RequestBody =
  | { action: 'create'; profile: Profile; listed: boolean; lab: boolean }
  | { action: 'join'; code: string; profile: Profile }
  | { action: 'sync'; version: number; live?: Snapshot['live'] }
  | { action: 'start' | 'skip' | 'cover'; version: number; bots?: number }
  | { action: 'leave' | 'return' }
  | { action: 'move'; version: number; move: Move }
