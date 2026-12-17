import { finances, money, ventureFee } from './economy.ts'
import { openExchange, otherSeats } from './exchange.ts'
import type { Game, Player, Random } from './game.ts'
import { concessions, large, small } from './listings.ts'
import type { Holding } from './listings.ts'
import {
  buyers,
  choices,
  community,
  disruption,
  exchangeStories,
  family,
  layoffs,
  leads,
  life,
  owners,
  payday,
  ports,
  spending,
  tale,
} from './tales.ts'
import type { Story } from './tales.ts'

export const city = {
  name: 'Rat Race',
  spaces: [
    'Payday',
    'Deal',
    'Life',
    'Deal',
    'Market',
    'Exchange',
    'Buyer',
    'Payday',
    'Deal',
    'Risk',
    'Layoff',
    'Deal',
    'Spending',
    'Family',
    'Payday',
    'Deal',
    'Community',
    'Market',
    'Spending',
    'Deal',
  ],
} as const
export const harbor = {
  name: 'Harbor Club',
  spaces: [
    'Port', 'Venture', 'Community', 'Venture', 'Venture',
    'Port', 'Venture', 'Audit', 'Venture', 'Venture',
    'Port', 'Venture', 'Lawsuit', 'Venture', 'Venture',
    'Port', 'Venture', 'Divorce', 'Venture', 'Venture',
  ],
} as const
export type Space = (typeof city.spaces)[number] | (typeof harbor.spaces)[number]
export const track = (p: Player) => (p.freeAt === null ? city : harbor)
export const currentSpace = (p: Player) => track(p).spaces[p.position % track(p).spaces.length]
export const dreamPort = (dream: number) => Math.floor(dream / 2) * 5
export const portName = (dream: number) => ports[Math.floor(dream / 2)].title
export function ventureAt(position: number) {
  if (harbor.spaces[position] !== 'Venture') return
  return concessions[harbor.spaces.slice(0, position).filter((s) => s === 'Venture').length]
}
export function ownerOf(g: Game, name: string) {
  return g.players.findIndex((p) => p.assets.some((a) => a.club && a.name === name))
}
export function paySteps(p: Player) {
  const spaces = track(p).spaces
  const steps: number[] = []
  for (let i = 1; i <= spaces.length; i++) {
    const type = spaces[(p.position + i) % spaces.length]
    if (type === 'Payday' || type === 'Port') steps.push(i)
  }
  return steps
}
export type Bid = {
  index: number
  target: string
  buyer: string
  initial: number
  premium: number
  status: 'open' | 'raised' | 'withdrawn' | 'sold'
  closing?: string
}
type Landing = {
  story: Story
  event?: { name: string; delta: number }
}

// Draw without replacement. Only the remaining indices persist, never an upcoming order.
function draw<T>(g: Game, key: string, items: readonly T[], rng: Random) {
  if (!g.decks[key]?.length) g.decks[key] = [...items.keys()]
  const pool = g.decks[key]
  return items[pool.splice(rng(pool.length), 1)[0]]
}

const terms = [
  { rate: 100, label: '' },
  { rate: 80, label: 'The seller needs cash before the last ferry. The price is 20% below the usual down payment.' },
  { rate: 120, label: 'Another bidder has pushed the cash price up 20%. Income is unchanged.' },
]

function bell(g: Game, rng: Random, split?: number) {
  g.story = draw(g, 'bell', exchangeStories, rng)
  openExchange(g, rng, split)
  return { story: g.story }
}

export function reveal(g: Game, size: 'small' | 'large', rng: Random) {
  g.chosen = size
  const catalogue = size === 'small' ? [...small, null, null, null] : large
  const listing = draw(g, size, catalogue, rng)
  if (!listing) return bell(g, rng)
  const adjustment = listing.special ? terms[0] : draw(g, `${size}-terms`, terms, rng)
  const a = { ...listing, price: Math.round(listing.price * adjustment.rate / 100) }
  g.offers = [a]
  const lead = leads[a.name]
  return { story: { ...lead, text: [lead.text, adjustment.label].filter(Boolean).join(' ') } }
}

const marketDeck = [
  'buyer', 'exchange', 'repair', 'split', 'buyer', 'buyout', 'exchange',
  'planning', 'buyer', 'storm', 'exchange', 'split', 'planning', 'opening',
] as const

function saleWindow(g: Game, rng: Random, property: boolean, zoning = false): Landing {
  const inventory = g.players.filter((p) => p.freeAt === null && !p.out)
    .flatMap((p) => p.assets).filter((a) => a.kind !== 'Shares')
  const preferred = inventory.filter((a) => zoning ? a.special === 'land' : a.kind === 'Property')
  const choices = (property || zoning) && preferred.length ? preferred : inventory
  if (!choices.length) {
    const { story } = bell(g, rng)
    return { story: { ...story, text: `With no businesses or properties for sale, the buyers head to the exchange. ${story.text}` } }
  }
  const recent = choices.filter((a) => a.name !== g.lastBuyer)
  const list = recent.length ? recent : choices
  const a = list[rng(list.length)]
  const local = owners[a.name]
  const buyer = local && a.name !== g.lastBuyer ? local : draw(g, a.kind, buyers[a.kind], rng)
  g.lastBuyer = a.name
  const premium = a.special === 'land' && zoning ? 160 : [6, 12, 18, 26][rng(4)]
  const matches = (asset: Holding) => asset.name === a.name
  g.queue = otherSeats(g, (p) => p.assets.some(matches))
  g.bid = { target: a.name, index: g.players[g.active].assets.findIndex(matches),
    buyer: buyer.name, premium, initial: premium, status: 'open' }
  if (g.lab && a.kind === 'Property') {
    const replacements = small.filter((item) => item.kind === 'Property' && !item.special && item.name !== a.name)
    g.swap = replacements[rng(replacements.length)]
  }
  return { story: {
    title: `An offer for ${a.name}`,
    text: (premium === 160 ? 'The council has approved new building permits. ' : '') + buyer.motive,
    scene: leads[a.name]?.scene ?? 'market',
  } }
}

function market(g: Game, rng: Random): Landing {
  const p = g.players[g.active]
  const city = g.players.filter((x) => !x.out && x.freeAt === null)
  switch (draw(g, 'market', marketDeck, rng)) {
    case 'exchange': return bell(g, rng)
    case 'split': return bell(g, rng, rng(3))
    case 'planning': return saleWindow(g, rng, true, true)
    case 'repair': {
      const owner = p.assets.find((a) => a.kind === 'Property' && a.income > 0)
      if (owner) return {
        story: tale('storm', 'A ceiling gives way', `A pipe burst at ${owner.name}. The tenant is safe. A plumber can reopen the building by morning.`),
        event: { name: 'Emergency repairs', delta: -900 },
      }
      break
    }
    case 'storm': {
      const index = p.assets.findIndex((a) => a.kind === 'Property' && a.price <= 3500)
      if (index < 0) break
      const [lost] = p.assets.splice(index, 1)
      return {
        story: tale('storm', 'The sea takes a corner', `The city condemns ${lost.name}. Insurance clears the lender and returns a quarter of your cash investment. The income ends.`),
        event: { name: 'Insurance settlement', delta: Math.round(lost.price / 4) },
      }
    }
    case 'buyout': {
      const stakes = city.flatMap((x) => x.assets).filter((a) => a.special === 'partner')
      if (!stakes.length) break
      const a = stakes[rng(stakes.length)]
      const percent = rng(3) ? 180 : 65
      for (const investor of city) {
        investor.assets = investor.assets.filter((item) => {
          if (item.name !== a.name) return true
          const proceeds = Math.round(item.price * percent / 100)
          investor.cash += proceeds
          g.log.unshift(`${investor.name}: bought out of ${a.name} for ${money(proceeds)}. Income stops.`)
          return false
        })
      }
      return { story: tale('market', 'The partners buy you out', `${a.name} returns to family hands. Each partner receives ${percent}% of what they paid. The monthly payouts stop.`) }
    }
    case 'opening': {
      const pending = city.flatMap((x) => x.assets).filter((a) => a.special === 'startup' && a.remaining)
      if (!pending.length) break
      for (const a of pending) {
        a.remaining = 0
        a.income = Math.round(a.price / 4)
      }
      return { story: tale('pier', 'A big order lands', 'The port fast-tracks its suppliers. Every startup still on trial begins paying next payday.') }
    }
  }
  return saleWindow(g, rng, false)
}

function clubLanding(g: Game, p: Player, rng: Random): Landing {
  const space = currentSpace(p)
  if (space === 'Port') return { story: ports[p.position / 5] }
  if (space === 'Community') return { story: draw(g, 'community', community, rng) }
  const venture = ventureAt(p.position)
  if (venture) {
    const seat = ownerOf(g, venture.name)
    if (seat < 0) {
      g.offers = [venture]
      return { story: leads[venture.name] }
    }
    if (g.active === seat) {
      g.offers = [{ ...venture, trial: false }]
      return { story: tale('shipyard', 'A second shift', `${venture.name} has orders to spare. Reinvest at the original price to add another shift and its income.`) }
    }
    const fee = Math.min(ventureFee, p.cash)
    g.players[seat].cash += fee
    return { story: tale('club', 'A rival runs this pier', `${g.players[seat].name} owns ${venture.name}. You pay them a one-time access fee.`),
      event: { name: 'Access fee', delta: -fee } }
  }
  const shock = space === 'Audit'
    ? tale('market', 'The inspector’s envelope', 'An audit uncovers a missed levy. A quarter of your cash goes to the city. Your businesses keep operating.')
    : space === 'Lawsuit'
      ? tale('storm', 'A settlement at dawn', 'A cargo dispute ends in court. The settlement takes half your cash, but leaves the routes intact.')
      : tale('sunset', 'Going separate ways', 'A divorce settlement leaves you with your investments and a quarter of the cash. The next port still pays.')
  const rate = space === 'Audit' ? 0.25 : space === 'Lawsuit' ? 0.5 : 0.75
  return { story: shock, event: { name: space, delta: -Math.round(p.cash * rate) } }
}

export function drawLanding(g: Game, rng: Random): Landing {
  const p = g.players[g.active]
  if (p.freeAt !== null) return clubLanding(g, p, rng)
  switch (currentSpace(p)) {
    case 'Payday': return { story: draw(g, 'payday', payday, rng) }
    case 'Deal': return { story: draw(g, 'choices', choices, rng) }
    case 'Family': return { story: family[p.children] }
    case 'Community': return { story: draw(g, 'community', community, rng) }
    case 'Exchange': return bell(g, rng)
    case 'Buyer': return saleWindow(g, rng, true)
    case 'Market': return market(g, rng)
    case 'Layoff': {
      p.skip += 2
      p.layoff = 1
      p.pass = 0
      return { story: draw(g, 'layoffs', layoffs, rng),
        event: { name: 'One month without pay', delta: Math.min(0, finances(p).flow) } }
    }
    case 'Spending': {
      const story = draw(g, 'spending', spending, rng)
      const cost = story.cost + ('perChild' in story ? story.perChild * p.children : 0)
      if ('debt' in story) g.finance = { debt: story.debt, cost }
      return { story, event: { name: story.title, delta: -cost } }
    }
    case 'Risk': {
      const earning = p.assets.filter((a) => a.income && a.special !== 'deposit')
      if (earning.length) {
        p.disruption = earning[rng(earning.length)].kind
        return { story: draw(g, `risk-${p.disruption}`, disruption[p.disruption], rng) }
      }
      const bill = draw(g, 'bills', life.filter((item) => item.delta < 0), rng)
      return { story: bill, event: { name: bill.title, delta: bill.delta } }
    }
    default: {
      const item = draw(g, 'life', life, rng)
      return { story: item, event: { name: item.title, delta: item.delta } }
    }
  }
}
