import type { Game, Move, Profile } from './game.ts'

export const roomCode = /^[A-Z0-9]{8}$/
export const seatColors = ['#cc3323', '#2a5bc7', '#7a45b0', '#9a5a00', '#15734a', '#b5317a']
export const tableNames = ['Ana', 'Ben', 'Lee', 'Eva', 'Inez', 'Kai', 'Mae', 'Arun', 'Ada', 'Sam',
  'Rae', 'Noor', 'Ali', 'Uma', 'Jay', 'Lily', 'Finn', 'Luna', 'Fox', 'Badger', 'Heron', 'Lynx', 'Robin', 'Hare']
export type Ticket = { code: string; token: string }
export type OpenRoom = { code: string; players: number; lab: boolean; quick: boolean }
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
  quick?: boolean
}
export type RequestBody =
  | { action: 'create'; profile: Profile; listed: boolean; lab: boolean; quick: boolean }
  | { action: 'join'; code: string; profile: Profile }
  | { action: 'sync'; version: number; live?: Snapshot['live'] }
  | { action: 'start' | 'skip' | 'cover'; version: number; bots?: number }
  | { action: 'leave' | 'return' }
  | { action: 'move'; version: number; move: Move }
