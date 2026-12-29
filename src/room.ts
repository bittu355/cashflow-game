import type { Game, Move, Profile } from './game.ts'

export const roomCode = /^[A-Z0-9]{8}$/
export const coins = ['fox', 'owl', 'cat', 'robot', 'rocket', 'ghost']
const coinColors = ['#e5514c', '#3f8fc4', '#a583cf', '#e0a321', '#3fa892', '#d6507f']
export const coinOf = (players: { token?: number }[], seat: number) => players[seat]?.token ?? seat
export const colorsOf = (players: { token?: number }[]) => players.map((_, seat) => coinColors[coinOf(players, seat)])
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
