import { finances, money } from './economy.ts'
import { note } from './events.ts'
import { issuers, openExchange, otherSeats } from './exchange.ts'
import type { Game, Player, Random } from './game.ts'
import { groups, large, small } from './listings.ts'
import type { Group, Holding } from './listings.ts'
import {
  buyers,
  choices,
  coinShop,
  community,
  disruption,
  exchangeStories,
  family,
  growth,
  layoffs,
  leads,
  owners,
  payday,
  repairs,
  spending,
  tale,
  variants,
} from './tales.ts'
import type { Story } from './tales.ts'
import { branches, businesses, headlines, homesFor, income, lifeCards, reprice, sectors, shift, trading } from './world.ts'

export const loop = {
  name: 'The Loop',
  // Every second space is a deal, with a payday every eight spaces.
  spaces: [
    'Payday', 'Deal', 'Spending', 'Deal', 'Charity', 'Deal', 'Market', 'Deal',
    'Payday', 'Deal', 'Spending', 'Deal', 'Downsized', 'Deal', 'Market', 'Deal',
    'Payday', 'Deal', 'Spending', 'Deal', 'Baby', 'Deal', 'Market', 'Deal',
  ],
} as const
export const world = {
  name: 'The Real World',
  spaces: [
    'Year', 'Business', 'Life', 'Business', 'Business',
    'Year', 'Business', 'News', 'Business', 'Business',
    'Year', 'Business', 'Life', 'Business', 'Business',
    'Year', 'Business', 'News', 'Business', 'Business',
  ],
} as const
export type Space = (typeof loop.spaces)[number] | (typeof world.spaces)[number]
// The route keys stay as they were so saved games and artwork keep working. Players see these names.
const spaceNames: Partial<Record<Space, string>> = {
  Charity: 'Community', Baby: 'New arrival', Downsized: 'Laid off', Year: 'Year end',
}
export const spaceName = (space: Space) => spaceNames[space] ?? space
export const track = (p: Player) => (p.freeAt === null ? loop : world)
export const currentSpace = (p: Player) => track(p).spaces[p.position % track(p).spaces.length]
export function businessAt(position: number) {
  if (world.spaces[position] !== 'Business') return
  return businesses[world.spaces.slice(0, position).filter((s) => s === 'Business').length]
}
export function ownerOf(g: Game, name: string) {
  return g.players.findIndex((p) => p.assets.some((a) => a.sector && a.name === name))
}
export function paySteps(p: Player) {
  const spaces = track(p).spaces
  const steps: number[] = []
  for (let i = 1; i <= spaces.length; i++) {
    const type = spaces[(p.position + i) % spaces.length]
    if (type === 'Payday' || type === 'Year') steps.push(i)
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
  updates?: string[]
}

// Draw without replacement. Only the remaining indices persist, never an upcoming order.
function draw<T>(g: Game, key: string, items: readonly T[], rng: Random) {
  if (!g.decks[key]?.length) g.decks[key] = [...items.keys()]
  const pool = g.decks[key]
  return items[pool.splice(rng(pool.length), 1)[0]]
}

function bell(g: Game, rng: Random, split?: number) {
  const story = draw(g, 'bell', exchangeStories, rng)
  const featured = split ?? draw(g, 'shares', [...issuers.keys()], rng)
  // The card shows what is for sale: a price board, or bars and coins for the metal.
  g.story = issuers[featured].type === 'Metal' ? coinShop : story
  openExchange(g, rng, featured, split !== undefined)
  return { story: g.story }
}

// Two in five small deals are share cards. Two of those split or combine a stock.
const shareCards: ('share' | 'split')[] = [...Array<'share'>(22).fill('share'), 'split', 'split']
export const smallDeck = [...small, ...shareCards]
const stocks = [...issuers.keys()].filter((i) => issuers[i].type !== 'Metal')

export function reveal(g: Game, size: 'small' | 'large', rng: Random) {
  g.chosen = size
  const catalogue = size === 'small' ? smallDeck : large
  const listing = draw(g, size, catalogue, rng)
  if (listing === 'share') return bell(g, rng)
  if (listing === 'split') return bell(g, rng, stocks[rng(stocks.length)])
  g.offers = [{ ...listing }]
  note(g, listing.special === 'restoration' ? 'fixer' : listing.special ?? (listing.kind === 'Property' ? 'property' : 'business'))
  // The first card of a kind tells the main story. Each later one explains its own terms.
  const earlier = catalogue.slice(0, catalogue.indexOf(listing))
    .filter((card) => typeof card !== 'string' && card.name === listing.name).length
  return { story: earlier ? variants[listing.name][earlier - 1] : leads[listing.name] }
}

// Older saves copied the story into both the card and the log, sometimes including the answer.
export function currentStory(g: Game) {
  const a = g.offers[0]
  if (!g.chosen || !a || g.deal || !g.story) return g.story
  return variants[a.name]?.find(v => v.title === g.story?.title) ?? g.story
}

const buyer = (group: Group, premium: number) => ({ kind: 'buyer', group, premium }) as const
const planning = (premium: number) => ({ kind: 'buyer', group: 'land', premium }) as const
const repair = (bill: number) => ({ kind: 'repair', bill }) as const
const buyout = (percent: number) => ({ kind: 'buyout', percent }) as const
const boost = (story: number, percent: number) => ({ kind: 'growth', story, percent }) as const
const [risk, storm, opening] = [{ kind: 'risk' }, { kind: 'storm' }, { kind: 'opening' }] as const
// The premium is what a buyer pays over the market price for the kind of investment they want.
export const marketDeck = [
  buyer('any', 6), risk, repair(0), buyer('homes', 12), planning(160), buyout(65), buyer('any', 18), risk,
  buyer('multi', 14), storm, planning(120), buyer('business', 12), opening, buyer('homes', 26), risk,
  buyer('apartments', 16), buyer('homes', 8), buyer('homes', 18), buyer('homes', 34), buyer('multi', 22),
  buyer('multi', 32), buyer('apartments', 26), buyer('apartments', 40), buyer('commercial', 12),
  buyer('commercial', 24), buyer('business', 20), buyer('business', 30), buyer('any', 10), buyer('any', 14),
  buyer('any', 22), buyer('any', 26), planning(220), risk, repair(1), repair(2), repair(3), buyout(180),
  buyout(200), opening, boost(0, 10), boost(1, 15), boost(2, 25),
]
// The most a buyer pays over the market value for this kind of investment.
export const topPremium = (a: Holding) => Math.max(...marketDeck.map((card) =>
  card.kind === 'buyer' && groups[card.group](a) ? card.premium : 0),
...headlines.map((card) => 'buyer' in card && a.sector && groups[card.buyer](a) ? card.premium : 0))
// A card that affects nobody brings an ordinary buyer instead.
const ordinary = 12

function saleWindow(g: Game, rng: Random, group: Group, premium: number): Landing {
  const inventory = g.players.filter((p) => !p.out)
    .flatMap((p) => p.assets).filter((a) => a.kind !== 'Shares')
  const wanted = inventory.filter(groups[group])
  const choices = wanted.length ? wanted : inventory
  if (!choices.length) {
    const { story } = bell(g, rng)
    return { story: { ...story, text: `With no businesses or properties for sale, the buyers turn to the stock market. ${story.text}` } }
  }
  const recent = choices.filter((a) => a.name !== g.lastBuyer)
  const list = recent.length ? recent : choices
  const a = list[rng(list.length)]
  const local = owners[a.name]
  const buyer = local && a.name !== g.lastBuyer ? local : draw(g, a.kind, buyers[a.kind], rng)
  g.lastBuyer = a.name
  note(g, 'buyer')
  // A buyer who cannot find what they came for settles for something else and pays less.
  const offer = wanted.length ? premium : Math.min(ordinary, Math.round(premium / 2))
  const matches = (asset: Holding) => asset.name === a.name
  g.queue = otherSeats(g, (p) => p.assets.some(matches))
  g.bid = { target: a.name, index: g.players[g.active].assets.findIndex(matches),
    buyer: buyer.name, premium: offer, initial: offer, status: 'open' }
  if (g.lab && a.kind === 'Property') {
    const replacements = small.filter((item) => item.kind === 'Property' && !item.special && item.name !== a.name)
    g.swap = replacements[rng(replacements.length)]
  }
  return { story: {
    title: `A buyer for the ${a.name.toLowerCase()}`,
    text: (group === 'land' && wanted.length ? 'The council has approved new building permits. ' : '') + buyer.motive,
    scene: leads[a.name]?.scene ?? 'market',
  } }
}

function market(g: Game, rng: Random): Landing {
  const p = g.players[g.active]
  const city = g.players.filter((x) => !x.out)
  const card = draw(g, 'market', marketDeck, rng)
  switch (card.kind) {
    case 'buyer': return saleWindow(g, rng, card.group, card.premium)
    case 'risk': {
      const earning = p.assets.filter((a) => a.income > 0 && a.special !== 'deposit')
      if (!earning.length) break
      p.disruption = earning[rng(earning.length)].kind
      g.risk = true
      note(g, 'risk')
      return { story: draw(g, `risk-${p.disruption}`, disruption[p.disruption], rng) }
    }
    case 'repair': {
      const owner = p.assets.find((a) => a.kind === 'Property' && a.income > 0)
      if (!owner) break
      const { title, text, bill, cost } = repairs[card.bill]
      note(g, 'repair')
      return { story: tale('renovation', title, text(owner.name.toLowerCase())), event: { name: bill, delta: -cost } }
    }
    case 'storm': {
      const index = p.assets.findIndex((a) => a.kind === 'Property' && a.price <= 3500)
      if (index < 0) break
      const [lost] = p.assets.splice(index, 1)
      note(g, 'storm')
      return {
        story: tale('storm', 'The storm takes a corner', `The storm leaves your ${lost.name.toLowerCase()} beyond repair. Insurance clears the lender and returns a quarter of your cash investment. The income ends.`),
        event: { name: 'Insurance settlement', delta: Math.round(lost.price / 4) },
      }
    }
    case 'buyout': {
      const stakes = city.flatMap((x) => x.assets).filter((a) => a.special === 'partner')
      if (!stakes.length) break
      const a = stakes[rng(stakes.length)]
      note(g, 'buyout')
      for (const investor of city) {
        investor.assets = investor.assets.filter((item) => {
          if (item.name !== a.name) return true
          const proceeds = Math.round(item.price * card.percent / 100)
          investor.cash += proceeds
          g.log.unshift(`${investor.name}: bought out of ${a.name} for ${money(proceeds)}. Income stops.`)
          return false
        })
      }
      return { story: tale('partnership', 'The partners buy you out', `The founders of the ${a.name.toLowerCase()} want it back. Each partner receives ${card.percent}% of what they paid. The monthly payouts stop.`) }
    }
    case 'opening': {
      const pending = city.flatMap((x) => x.assets).filter((a) => a.special === 'startup' && a.remaining)
      if (!pending.length) break
      for (const a of pending) {
        a.remaining = 0
        a.income = Math.round(a.price / 4)
      }
      note(g, 'boom')
      return { story: tale('startup', 'A big order lands', 'A national retailer signs up its suppliers early. Every startup still on trial begins paying next payday.') }
    }
    case 'growth': {
      const trading = city.flatMap((x) => x.assets).filter((a) => groups.business(a) && a.income > 0 && !a.sector)
      if (!trading.length) break
      // Round each rise up to the next $5 so a small business still gains.
      for (const a of trading) a.income += Math.ceil(a.income * card.percent / 500) * 5
      note(g, 'growth')
      const story = growth[card.story]
      return { story: { ...story, text: `${story.text} Every business that is up and running earns ${card.percent}% more each month from now on.` } }
    }
  }
  return saleWindow(g, rng, 'any', ordinary)
}

function news(g: Game, p: Player, rng: Random): Landing {
  const card = draw(g, 'news', headlines, rng)
  if ('buyer' in card && g.players.some((x) => !x.out && x.assets.some((a) => a.kind !== 'Shares' && groups[card.buyer](a)))) {
    const window = saleWindow(g, rng, card.buyer, card.premium)
    return { ...window, story: { ...window.story, title: card.story.title, scene: card.story.scene } }
  }
  note(g, 'headline')
  if ('economy' in card) {
    g.market = card.economy
    note(g, card.economy > 100 ? 'boom' : 'slump')
    reprice(g)
    return { story: card.story, updates: income(p) }
  }
  // With nothing for a buyer to take over, the interest alone lifts trade.
  const [sector, percent] = 'sector' in card ? [card.sector, card.percent] : [card.buyer === 'any' ? 'space' : card.buyer, 10] as const
  const applied = shift(g, sector, percent)
  const story = 'sector' in card ? card.story : { ...card.story, text: 'Buyers are circling, but nobody at this table owns what they want. The talk alone brings customers in.' }
  const update = applied ? `${sectors[sector]} sales ${applied > 0 ? 'rise' : 'fall'} ${Math.abs(applied)}%.`
    : `${sectors[sector]} sales stay unchanged. The sector is already at its limit.`
  return { story, updates: [update, ...income(p, sector)] }
}

function life(g: Game, p: Player, rng: Random): Landing {
  const card = draw(g, 'life', lifeCards, rng)
  note(g, 'life')
  if (card.offer) {
    g.choice = card.offer
    return { story: card.story }
  }
  if (card.rest) {
    const own = p.assets.find((a) => a.name === p.runs)
    return own ? { story: card.story, event: { name: `Six months of cover at the ${own.name.toLowerCase()}`, delta: -6 * own.wage! } }
      : { story: { ...card.story, text: `${card.story.text} Nothing you own needs you there. The money keeps arriving.` } }
  }
  if (card.monthly) {
    p.extra = (p.extra ?? 0) + card.monthly
    return { story: card.story, updates: [`Living costs rise ${money(card.monthly)} a month.`] }
  }
  return { story: card.story, event: { name: card.story.title, delta: card.gain ?? -card.cost! } }
}

function worldLanding(g: Game, p: Player, rng: Random): Landing {
  const place = businessAt(p.position)
  if (!place) return currentSpace(p) === 'Life' ? life(g, p, rng) : news(g, p, rng)
  const seat = ownerOf(g, place.name)
  const mine = seat === g.active
  const [lead, expansion] = homesFor[place.name]
  const full = p.assets.filter((a) => a.name === place.name).length >= branches
  note(g, seat < 0 ? 'forSale' : mine ? 'owned' : 'taken')
  if (seat >= 0 && (!mine || full)) return { story: { ...lead, ...(mine
    ? { title: 'Everything is running', text: `Both branches of your ${place.name.toLowerCase()} are busy. There is nothing left to buy here.` }
    : { title: `${g.players[seat].name} got here first`, text: `The ${place.name.toLowerCase()} belongs to ${g.players[seat].name}. There is one of each, so there is nothing to buy here.` }) } }
  g.offers = [{ ...place, income: trading(g, place).profit }]
  return { story: mine ? expansion : lead }
}

export function drawLanding(g: Game, rng: Random): Landing {
  const p = g.players[g.active]
  if (p.freeAt !== null) return worldLanding(g, p, rng)
  const space = currentSpace(p)
  if (space === 'Deal') note(g, 'deal')
  if (space === 'Baby') note(g, p.children < 3 ? 'baby' : 'fullHouse')
  if (space === 'Charity') note(g, 'charity')
  if (space === 'Downsized') note(g, 'downsized')
  if (space === 'Spending') note(g, 'bill')
  switch (space) {
    case 'Payday': return { story: draw(g, 'payday', payday, rng) }
    case 'Deal': return { story: draw(g, 'choices', choices, rng) }
    case 'Baby': return { story: family[p.children] }
    case 'Charity': return { story: draw(g, 'community', community, rng) }
    case 'Market': return market(g, rng)
    case 'Downsized': {
      p.skip += 2
      p.pass = 0
      return { story: draw(g, 'layoffs', layoffs, rng),
        event: { name: 'One month of expenses', delta: -finances(p).expenses } }
    }
    default: {
      const story = draw(g, 'spending', spending, rng)
      const cost = story.cost + ('perChild' in story ? story.perChild * p.children : 0)
      if ('debt' in story) g.finance = { debt: story.debt, cost }
      return { story, event: { name: story.title, delta: -cost } }
    }
  }
}
