import type { Game } from './game.ts'

// Daily totals that show how far games get. They count games, never people.
export const tallyName = /^(solo|bots|shared|online)-(quick|full)-(start|left|finish)$/

export function milestone(before: Game | null | undefined, after: Game, online = false) {
  const step = !before ? 'start'
    : before.winner === null && after.winner !== null ? 'finish'
    : before.players.every((p) => p.freeAt === null) && after.players.some((p) => p.freeAt !== null) ? 'left'
    : undefined
  const people = after.players.filter((p) => !p.bot).length
  const kind = online ? 'online' : people > 1 ? 'shared' : after.players.length > 1 ? 'bots' : 'solo'
  return step && `${kind}-${after.quick ? 'quick' : 'full'}-${step}`
}
