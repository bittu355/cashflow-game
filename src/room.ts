import type { Game, Move, Profile } from './game.ts'

export type Ticket = { code: string; token: string }
export type Snapshot = {
  code: string
  seat: number
  profiles: Profile[]
  version: number
  game: Game | null
  idle: boolean
}
export type RequestBody =
  | { action: 'create'; profile: Profile }
  | { action: 'join'; code: string; profile: Profile }
  | { action: 'sync'; version: number }
  | { action: 'start' | 'skip'; version: number }
  | { action: 'move'; version: number; move: Move }
