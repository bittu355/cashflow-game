import type { Player, Random } from './game.ts'
import { developments, large, propertyListings, small, ventures } from './listings.ts'
import type { Holding } from './listings.ts'
import {
  buyers,
  community,
  contracts,
  disruption,
  family,
  leads,
  life,
  openHouses,
  owners,
  payday,
  payout,
} from './tales.ts'
import type { Story } from './tales.ts'

export const city = {
  name: 'Rat Race',
  interval: 5,
  spaces: [
    'Payday',
    'Deal',
    'Life',
    'Deal',
    'Market',
    'Payday',
    'Buyer',
    'Community',
    'Deal',
    'Risk',
    'Payday',
    'Market',
    'Deal',
    'Family',
    'Buyer',
    'Payday',
    'Life',
    'Deal',
    'Risk',
    'Deal',
  ],
} as const
export const harbor = {
  name: 'Harbor Club',
  interval: 4,
  spaces: [
    'Payout',
    'Venture',
    'Buyer',
    'Contract',
    'Payout',
    'Venture',
    'Risk',
    'Venture',
    'Payout',
    'Buyer',
    'Contract',
    'Venture',
    'Payout',
    'Venture',
    'Risk',
    'Buyer',
  ],
} as const
export type Space = (typeof city.spaces)[number] | (typeof harbor.spaces)[number]
export const track = (p: Player) => (p.freeAt === null ? city : harbor)
export const currentSpace = (p: Player) => track(p).spaces[p.position % track(p).spaces.length]
export type Bid = {
  index: number
  buyer: string
  premium: number
  status: 'open' | 'raised' | 'withdrawn' | 'sold'
  closing?: string
}
type Landing = {
  story: Story
  offers?: Holding[]
  bid?: Bid
  event?: { name: string; delta: number }
  risk?: Holding['kind']
}

// A player's recent draws, not another seat's turns, determine which stories are fresh.
export function drawLanding(p: Player, rng: Random): Landing {
  const space = currentSpace(p)
  const pick = <T>(list: T[]): T => list[rng(list.length)]
  const fresh = <T extends { title: string } | { name: string }>(deck: T[]) => {
    // If the whole deck is familiar, bring back the least recent draw first.
    const seen = deck.map(
      (item) => p.recent?.lastIndexOf('title' in item ? item.title : item.name) ?? -1,
    )
    const oldest = Math.min(...seen)
    return pick(deck.filter((_, i) => seen[i] === oldest))
  }
  switch (space) {
    case 'Payday':
    case 'Deal':
    case 'Venture':
    case 'Payout': {
      const offers =
        p.freeAt === null ? [fresh(small), fresh(large)] : [fresh(ventures), fresh(developments)]
      const story =
        space === 'Payday'
          ? fresh(payday)
          : space === 'Payout'
            ? fresh(payout)
            : fresh(offers.map((a) => leads[a.name]))
      return { story, offers }
    }
    case 'Family':
      return { story: family[p.children] }
    case 'Community':
      return { story: fresh(community) }
    case 'Buyer':
    case 'Market': {
      const candidates = p.assets.map((a, index) => ({ a, index, title: `An offer for ${a.name}` }))
      const properties = candidates.filter(({ a }) => a.kind === 'Property')
      // The property agent can also give a new player their first two listings.
      if (!candidates.length || (space === 'Buyer' && !properties.length && p.freeAt === null)) {
        const first = fresh(propertyListings)
        return {
          story: fresh(openHouses),
          offers: [first, fresh(propertyListings.filter((a) => a !== first))],
        }
      }
      const { a, index, title } = fresh(
        properties.length && space === 'Buyer' ? properties : candidates,
      )
      const local = owners[a.name]
      const buyer = local && !p.recent?.includes(local.name) ? local : fresh(buyers[a.kind])
      const premium = pick(a.kind === 'Property' ? [6, 10, 14, 18] : [12, 18, 25, 32])
      return {
        story: {
          title,
          text: buyer.motive,
          scene: leads[a.name]?.scene ?? (a.kind === 'Property' ? 'village' : 'market'),
        },
        bid: { index, buyer: buyer.name, premium, status: 'open' },
      }
    }
    case 'Contract': {
      const story = fresh(contracts)
      const kinds = new Set(p.assets.map((a) => a.kind)).size
      return { story, event: { name: 'Contract fee', delta: 1500 + 500 * kinds } }
    }
    case 'Risk': {
      if (p.assets.length) {
        const risk = pick(p.assets).kind
        return { story: fresh(disruption[risk]), risk }
      }
      // Before a first investment a setback affects the household instead.
      const bill = fresh(life.filter((item) => item.delta < 0))
      return { story: bill, event: { name: bill.title, delta: bill.delta } }
    }
    case 'Life': {
      const item = fresh(life)
      return { story: item, event: { name: item.title, delta: item.delta } }
    }
  }
}
