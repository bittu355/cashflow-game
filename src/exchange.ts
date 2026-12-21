import { money, net } from './economy.ts'
import { note } from './events.ts'
import type { Game, Player, Random } from './game.ts'
import type { Holding } from './listings.ts'

export const issuers = [
  { symbol: 'WAKE', name: 'Wake Robotics', type: 'Stock', dividend: 0,
    prices: [6, 12, 20, 32, 48, 68],
    story: 'A port trial could put a robot on every cargo crane. So far, every dollar goes back into testing.' },
  { symbol: 'BAY', name: 'Harbor index fund', type: 'Fund', dividend: 2,
    prices: [34, 42, 50, 58, 64, 76],
    story: 'One unit spreads your money across the waterfront. The fund pays you part of the profits each month.' },
  { symbol: 'SUN', name: 'Solar cooperative', type: 'Stock', dividend: 2,
    prices: [22, 28, 36, 44, 54, 62],
    story: 'Schools lease their roofs to the cooperative. The panels earn income even when the market is down.' },
  { symbol: 'GOLD', name: 'Minted gold', type: 'Metal', dividend: 0,
    prices: [50, 64, 78, 94, 112, 132],
    story: 'The mint trades small gold bars by weight. There is no monthly income. Only a higher sale price pays you.' },
  { symbol: 'KELP', name: 'Kelp Biotech', type: 'Stock', dividend: 0,
    prices: [4, 10, 16, 26, 40, 58],
    story: 'A small laboratory is testing a medicine made from seaweed. It pays no dividend, and its price swings on every result.' },
  { symbol: 'GRID', name: 'Bay Power preferred', type: 'Stock', dividend: 4,
    prices: [96, 98, 100, 100, 102, 104],
    story: 'The regulator sets what the power company can charge, so the price hardly moves. You buy it for the steady dividend.' },
]

export type Listing = { price: number; history: number[]; split: boolean }
export const contractKinds = ['Call', 'Put', 'Straddle', 'Short'] as const
export type Contract = {
  kind: typeof contractKinds[number]
  security: number
  cost: number
  strike: number
  size: number
}
export const initialMarket = (): Listing[] => issuers.map(({ prices }) => ({
  price: prices[2], history: [prices[2]], split: false,
}))
export const dividend = (security: number, q: Listing) =>
  issuers[security].dividend / (q.split ? 2 : 1)

export function stockLot(security: number, q: Listing, units: number): Holding {
  return {
    name: issuers[security].name, kind: 'Shares', price: units * q.price,
    mortgage: 0, income: units * dividend(security, q), security, units,
  }
}

export function position(p: Player, security: number) {
  const lots = p.assets.filter((a) => a.security === security)
  return {
    units: lots.reduce((n, a) => n + a.units!, 0),
    cost: lots.reduce((n, a) => n + a.price, 0),
  }
}

// The ticket and the server settle identical lots, oldest purchase first.
export function trade(p: Player, security: number, q: Listing, quantity: number) {
  const amount = quantity * q.price
  if (!quantity || !Number.isSafeInteger(quantity) || !Number.isSafeInteger(amount) || amount > p.cash)
    throw Error('Choose an affordable quantity.')
  let left = Math.max(0, -quantity)
  let basis = 0
  const assets: Holding[] = []
  for (const a of p.assets) {
    if (!left || a.security !== security) {
      assets.push(a)
      continue
    }
    const count = Math.min(left, a.units!)
    const cost = Math.round(a.price * count / a.units!)
    basis += cost
    left -= count
    if (count < a.units!) {
      assets.push({ ...stockLot(security, q, a.units! - count), price: a.price - cost })
    }
  }
  if (left) throw Error('You cannot sell more units than you own.')
  if (quantity > 0) assets.push(stockLot(security, q, quantity))
  return {
    after: { ...p, assets, cash: p.cash - amount },
    amount, basis, profit: quantity < 0 ? -amount - basis : 0,
    income: quantity * dividend(security, q),
  }
}

export function marketContract(security: number, q: Listing, kind: Contract['kind']): Contract {
  const size = q.split ? 100 : 50
  const strike = q.price
  const ceiling = Math.max(...issuers[security].prices) / (q.split ? 2 : 1)
  const premium = Math.ceil(strike * size * 0.16)
  const cost = kind === 'Short' ? (ceiling - strike) * size + 75
    : kind === 'Straddle' ? premium * 2 : premium
  return { security, kind, size, strike, cost }
}

export function redemption(c: Contract, price: number) {
  const difference = (price - c.strike) * c.size
  switch (c.kind) {
    case 'Call': return Math.max(0, difference)
    case 'Put': return Math.max(0, -difference)
    case 'Straddle': return Math.abs(difference)
    case 'Short': return Math.max(0, c.cost - 75 - difference)
  }
}

function rebase(g: Game, security: number) {
  const q = g.quotes[security]
  const ratio = q.split ? 0.5 : 2
  q.split = !q.split
  q.price /= ratio
  q.history = q.history.map((value) => value / ratio)
  for (const player of g.players) {
    player.assets = player.assets.filter((a) => {
      if (a.security !== security) return true
      const units = a.units! * ratio
      // A fraction after consolidation is paid out at the same fair price, never rounded up.
      if (units % 1) {
        player.cash += q.price / 2
        a.price -= Math.round(a.price / (units * 2))
        g.log.unshift(`${player.name}: ${money(q.price / 2)} for a fractional unit of ${a.name}.`)
      }
      a.units = Math.floor(units)
      a.income = dividend(security, q) * a.units
      return !!a.units
    })
  }
}

// One share card names one security. Its drawer may buy; any city player who holds it may sell.
export function openExchange(g: Game, rng: Random, featured: number, split = false) {
  g.exchange = true
  g.featured = featured
  // A game saved before a security was listed gets its opening quote now.
  for (let i = g.quotes.length; i < issuers.length; i++) g.quotes.push(initialMarket()[i])
  note(g, issuers[featured].type === 'Metal' ? 'gold' : 'shares')
  for (const [i, q] of g.quotes.entries()) {
    const prices = issuers[i].prices
    const draw = rng(prices.length)
    const index = Math.min(prices.length - 1, Math.max(0, draw + Math.sign(g.market - 100)))
    q.price = prices[index] / (q.split ? 2 : 1)
    q.history = [...q.history.slice(-11), q.price]
  }
  for (const [seat, p] of g.players.entries()) {
    const c = p.contract
    if (!c) continue
    const value = redemption(c, g.quotes[c.security].price)
    p.cash += value
    delete p.contract
    note(g, 'settled')
    const result = `${issuers[c.security].symbol} ${c.kind} paid ${money(value)}. After the ${money(c.cost)} you put in: ${money(value - c.cost)}.`
    g.settlements ??= {}
    g.settlements[seat] = result
    g.log.unshift(`${p.name}: ${result}`)
  }
  if (split) {
    rebase(g, featured)
    note(g, 'split')
    const forward = g.quotes[featured].split
    g.story = {
      scene: 'shares',
      title: `${issuers[featured].symbol} ${forward ? 'splits in two' : 'combines shares'}`,
      text: forward
        ? 'One unit becomes two at half the price and dividend. The split alone creates no wealth.'
        : 'Two units become one at twice the price. Odd half units are paid out in cash on each purchase.',
    }
  }
  g.queue = otherSeats(g, (p) => position(p, featured).units > 0)
}

export function otherSeats(g: Game, eligible: (p: Player) => boolean) {
  return g.players.map((_, i) => (g.roller + i) % g.players.length)
    .filter((seat) => {
      const p = g.players[seat]
      return seat !== g.roller && p.freeAt === null && !p.out && eligible(p)
    })
}

export function settleProjects(g: Game, p: Player, rng: Random) {
  const updates: string[] = []
  p.assets = p.assets.filter((a) => {
    if (!a.remaining || --a.remaining) return true
    if (a.special === 'startup' && !rng(4)) {
      note(g, 'closed')
      updates.push(`${a.name} missed its trial. The team closes and you lose ${money(a.price)}.`)
      return false
    }
    note(g, 'opened')
    a.income = a.special === 'restoration' ? 315 : Math.round(a.price / 4)
    updates.push(`${a.name} ${a.special === 'restoration' ? 'is ready to rent' : 'is up and running'}! It now pays ${money(net(a))} per month after interest.`)
    return true
  })
  return updates
}
