import type { Game, Move, Profile } from './game.ts'

export const roomCode = /^[A-Z0-9]{8}$/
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
  listed: boolean
  lab: boolean
}
export type RequestBody =
  | { action: 'create'; profile: Profile; listed: boolean; lab: boolean }
  | { action: 'join'; code: string; profile: Profile }
  | { action: 'sync'; version: number }
  | { action: 'start' | 'skip'; version: number; bots?: number }
  | { action: 'move'; version: number; move: Move }
