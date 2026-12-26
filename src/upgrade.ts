import { dreams } from './dreams.ts'
import { issuers } from './exchange.ts'
import type { Game, Player } from './game.ts'
import type { Holding } from './listings.ts'

// Games saved as Capital Bay, when leaving the city meant joining the Harbor Club.
type OldHolding = Holding & { club?: boolean }
type OldPlayer = Omit<Player, 'months' | 'years' | 'funded' | 'journey'> & { trust?: Player['lastChange'] }
const oldPrices = [2400000, 2800000, 2000000, 3200000, 2600000, 1800000, 2200000, 3000000]

function movePlayer(old: OldPlayer, turn: number): Player {
  const p = { ...old }
  delete p.trust
  const next: Player = { ...p, months: 0, years: 0, funded: 0, journey: [] }
  next.assets = next.assets.map((a) => a.security === undefined ? a : { ...a, name: issuers[a.security].name })
  if (p.freeAt === null) return next
  // Keep the same share of the dream within reach. The Club paid a hundred times the old investment income.
  const sites = (p.assets as OldHolding[]).filter((a) => a.club)
  const worth = p.cash + sites.reduce((sum, a) => sum + a.price, 0)
  next.cash = Math.round(worth * dreams[p.dream].price / oldPrices[p.dream])
  next.assets = [{ name: 'Your first portfolio', kind: 'Property', price: 0, mortgage: 0, income: Math.round(p.freeAt / 100) }]
  next.freeAt = turn
  next.pass = Math.min(p.pass, 3)
  next.journey = [{ months: 0, years: 0, title: 'Quit the job' }]
  return next
}

export function upgrade(g: Game | null): Game | null {
  if (!g || g.players.every((p) => 'journey' in p)) return g
  const rest = { ...g } as Game & { marks?: number[][] }
  delete rest.marks
  return {
    ...rest,
    players: g.players.map((p) => movePlayer(p, g.turn)),
    // A card already on the table may name something that no longer exists. Settle that turn as it stands.
    offers: g.offers.filter((a) => !(a as { trial?: boolean }).trial && a.price < 100000),
    decks: Object.fromEntries(Object.entries(g.decks).filter(([key]) => ['small', 'large', 'market', 'spending', 'payday'].includes(key))),
    story: g.story && { ...g.story, scene: 'market' },
  }
}
