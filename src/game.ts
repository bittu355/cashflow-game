import { z } from 'zod'
import { dreams, stages } from './dreams.ts'
import {
  accounts, availableCredit, changes, debts, diceChoices, disruptionCost, dreamStage, dreamTotal, finances, gift,
  jobs, loanStep, money, net, payMonths, quitting, recovery, rescueRate, total,
} from './economy.ts'
import type { Debt } from './economy.ts'
import { combinedEntries, emptyReport, openingSide, recordSale, regularOffer, resolveDeal } from './deals.ts'
import type { Decision, OpenDeal, Report } from './deals.ts'
import {
  contractKinds, initialMarket, issuers, marketContract, settleProjects, stockLot, trade,
} from './exchange.ts'
import type { Contract, Listing } from './exchange.ts'
import { note } from './events.ts'
import type { LastMove } from './events.ts'
import { currentSpace, drawLanding, ownerOf, paySteps, reveal, spaceName, track } from './landing.ts'
import type { Bid } from './landing.ts'
import { counterPoints, marketLevels, quote } from './listings.ts'
import type { Holding } from './listings.ts'
import { buyers, owners } from './tales.ts'
import type { Story } from './tales.ts'
import { branches, favours, reprice } from './world.ts'
import type { Life, Sector } from './world.ts'

// Neither the web content policy nor the Worker permits dynamic code generation.
z.config({ jitless: true })

export type { Holding } from './listings.ts'
export type Moment = LastMove & {
  turn: number
  title: string
  steps?: number
  scene?: Story['scene']
  cash: number
  flow: number
  decision?: Decision
}
export type { GameEvent } from './events.ts'
export * from './economy.ts'
export { botMove } from './bot.ts'
export { dreams, stages } from './dreams.ts'

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(16)
    .regex(/^[\p{L}\p{M}\p{N} .'-]+$/u),
  job: z.int().min(-1).lt(jobs.length),
  dream: z.int().min(0).lt(dreams.length),
  // The character on this player's coin. Missing in games saved before players could choose one.
  token: z.int().min(0).max(5).optional(),
})
export type Profile = z.infer<typeof profileSchema>
export type Accounts = Record<
  'income' | 'expenses' | 'assets' | 'liabilities',
  Record<string, number>
>
export type StatementChange = {
  turn: number
  title: string
  action: Move['type']
  entries: Accounts
  cash: number
  flow: number
  worth: number
  transition?: 'quit' | 'returned'
  closing?: string
}
export type Player = Profile & Record<Debt, number> & {
  bot: boolean
  // A bot covers an away seat until its owner returns. A left seat stays with the bot.
  absent?: 'away' | 'left'
  starter?: Holding
  cash: number
  position: number
  assets: Holding[]
  children: number
  pass: number
  // The turn this player quit the job, or null while they still have one.
  freeAt: number | null
  months: number
  years: number
  // This player's own rolls. Missing in games that began before they were counted.
  turns?: number
  funded: number
  runs?: string
  extra?: number
  quick?: boolean
  journey: { months: number; years: number; turn?: number; title: string }[]
  skip: number
  out: boolean
  contract?: Contract
  disruption?: Holding['kind']
  lastChange?: StatementChange
  history: { turn: number; worth: number; flow: number }[]
}
export type Game = {
  players: Player[]
  // A market response changes the acting seat, never the original roller or turn number.
  active: number
  roller: number
  queue: number[]
  opening: number[]
  firstSeat: number
  lab: boolean
  quick?: boolean
  trends?: Partial<Record<Sector, number>>
  choice?: Life['offer']
  staged?: boolean
  leftLoop?: boolean
  exchange: boolean
  featured?: number
  risk?: boolean
  settlements?: Record<number, string>
  quotes: Listing[]
  decks: Record<string, number[]>
  chosen?: 'small' | 'large'
  lastBuyer?: string
  finance?: { debt: 'consumer' | 'store' | 'card'; cost: number }
  referral?: { to: number; fee: number; counter: boolean }
  swap?: Holding
  turn: number
  dice: number[]
  roll: number
  offers: Holding[]
  news: string
  story?: Story
  bid?: Bid
  receipt?: {
    opening: number
    paydays: number
    months?: number
    flow: number
    loss?: number
    extra?: number
    event?: { name: string; delta: number }
    updates: string[]
    childAdded: boolean
    closing: number
  }
  market: number
  winner: number | null
  reason: string
  log: string[]
  // Missing in games saved before moves reported what they did.
  last?: LastMove
  moments?: Moment[]
  deal?: OpenDeal
  reports?: Report[]
}
const amount = z.int().positive().max(100000).multipleOf(loanStep)
const security = z.int().min(0).lt(issuers.length)
const fee = z.int().min(0).max(5000)
export const moveSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.enum(['pass', 'give', 'quit', 'return', 'agree', 'dream', 'hire', 'finance', 'restructure', 'protect', 'counter', 'accept']),
  }),
  z.object({ type: z.literal('roll'), dice: z.int().min(1).max(3).optional() }),
  z.object({ type: z.literal('draw'), size: z.enum(['small', 'large']) }),
  z.object({ type: z.literal('refer'), to: z.int().min(0).max(5), fee }),
  z.object({ type: z.literal('revise'), fee }),
  z.object({ type: z.enum(['buy', 'sell', 'swap', 'run']), index: z.int().nonnegative() }),
  z.object({ type: z.literal('trade'), security, quantity: z.int().min(-1000000).max(1000000).refine((n) => n !== 0) }),
  z.object({ type: z.literal('contract'), security, kind: z.enum(contractKinds) }),
  z.object({ type: z.literal('repay'), debt: z.enum(['education', 'vehicle', 'credit', 'card', 'store', 'consumer', 'home']), amount: amount.optional() }),
  z.object({ type: z.literal('borrow'), amount }),
])
export type Move = z.infer<typeof moveSchema>
export type Random = (limit: number) => number
export function claimTokens(players: { token?: number }[]) {
  const taken = new Set<number>()
  const kept = players.map(({ token }) => token === undefined || taken.has(token) ? undefined : (taken.add(token), token))
  return kept.map((token, seat) => {
    const free = token ?? (taken.has(seat) ? [0, 1, 2, 3, 4, 5].find((n) => !taken.has(n))! : seat)
    taken.add(free)
    return free
  })
}
// A quick game starts closer to the exit.
export const headStart = 15000
const random: Random = (limit) => Math.floor(Math.random() * limit)
export function createGame(profiles: Profile[], bots = 0, rng = random, lab = false, quick = false): Game {
  if (!profiles.length || !Number.isInteger(bots) || bots < 0 || profiles.length + bots > 6)
    throw Error('Choose one to six players.')
  const seats = [...profiles]
  for (const name of ['Mona', 'Dex', 'Priya', 'Otis', 'Rio'].slice(0, bots)) {
    const dreamsLeft = dreams.map((_, i) => i).filter((i) => !seats.some((p) => p.dream === i))
    let nickname = `${name} Bot`
    while (seats.some((p) => p.name.toLowerCase() === nickname.toLowerCase())) nickname += '.'
    seats.push({ name: nickname, job: -1, dream: dreamsLeft[rng(dreamsLeft.length)] })
  }
  // First come, first served. Everyone else, bots included, gets a character nobody has taken.
  const coins = claimTokens(seats)
  const available = jobs.map((_, i) => i).filter((i) => !seats.some((p) => p.job === i))
  const quotes = initialMarket()
  const players = seats.map((profile, i) => {
    const parsed = profileSchema.parse(profile)
    if (parsed.job < 0) parsed.job = available.splice(rng(available.length), 1)[0]
    const { savings, education, vehicle, home, card, store } = jobs[parsed.job]
    const p: Player = {
      ...parsed,
      token: coins[i],
      education,
      vehicle,
      home,
      card,
      store,
      consumer: 0,
      bot: i >= profiles.length,
      cash: savings + (quick ? headStart : 0),
      position: 0,
      assets: [],
      credit: 0,
      children: 0,
      pass: 0,
      freeAt: null,
      months: 0, years: 0, turns: 0, funded: 0, journey: [],
      ...(quick && { quick }),
      skip: 0, out: false,
      history: [],
    }
    if (lab) {
      const id = rng(issuers.length)
      p.starter = stockLot(id, quotes[id], Math.floor(1200 / quotes[id].price))
      p.assets.push({ ...p.starter })
    }
    p.cash += finances(p).flow
    record(p, 0)
    return p
  })
  const opening = players.length > 1 ? players.map(() => 1 + rng(6)) : []
  const tied = opening.flatMap((roll, seat) => roll === Math.max(...opening) ? [seat] : [])
  const active = tied.length > 1 ? tied[rng(tied.length)] : tied[0] ?? 0
  return {
    players,
    reports: players.map(emptyReport),
    active, roller: active, firstSeat: active, opening, lab, quotes, exchange: false, queue: [],
    ...(quick && { quick }),
    decks: {},
    turn: 1,
    roll: 0,
    dice: [],
    offers: [],
    news: '',
    market: 100,
    winner: null,
    reason: '',
    log: [opening.length
      ? `Opening rolls: ${players.map((p, i) => `${p.name} ${opening[i]}`).join(', ')}. ${players[active].name} starts${tied.length > 1 ? ' after a random tie-break' : ''}.`
      : 'The alarm goes off. It is Monday.'],
  }
}
export function activeBid(g: Game) {
  const b = g.bid
  return b && b.index >= 0 && (b.status === 'open' || b.status === 'raised') ? b : undefined
}
export function canSell(g: Game, index: number) {
  const p = g.players[g.active]
  const a = p.assets[index]
  return !!a && !p.out && !g.referral &&
    (a.special === 'deposit' || p.cash < 0 || activeBid(g)?.target === a.name)
}
export function saleQuote(g: Game, index: number) {
  const p = g.players[g.active]
  const a = p.assets[index]
  const b = activeBid(g)
  if (a.special === 'deposit') return quote(a, g.market, 0, a.price)
  const rescue = Math.floor(a.price * rescueRate / 100)
  if (b?.target === a.name) {
    const bid = quote(a, g.market, b.premium)
    if (p.cash >= 0 || bid.proceeds >= rescue) return bid
  }
  if (p.cash < 0) {
    // A buyer can improve, but never undercut, the emergency handback.
    return { ...quote(a, g.market), fee: 0, offer: rescue + a.mortgage,
      proceeds: rescue, profit: rescue - a.price }
  }
  return quote(a, g.market)
}
export function saleBuyer(g: Game, index: number) {
  const asset = g.players[g.active].assets[index]
  const local = owners[asset.name]
  const bid = activeBid(g)
  if (!bid || bid.target !== asset.name) return
  return bid.buyer === local?.name ? local : buyers[asset.kind].find((b) => b.name === bid.buyer)
}

// The last stage also has to be affordable every month from then on.
export function dreamReady(g: Game, p = g.players[g.active]) {
  const price = dreamStage(p)
  const spare = finances(p).flow - (p.funded === stages - 1 ? dreams[p.dream].monthly : 0)
  return { price, spare, ready: p.freeAt !== null && p === g.players[g.roller] && !g.staged && p.cash >= price && (p.funded < stages - 1 || spare >= 0) }
}
function requireMove(ok: unknown, message = 'That move is not available.'): asserts ok {
  if (!ok) throw Error(message)
}

function mark(p: Player, title: string) {
  // Drop the oldest step after twenty, but never a first: it must not happen twice.
  const old = p.journey.length < 20 ? -1 : p.journey.findIndex((step) => !step.title.startsWith('First '))
  p.journey = [...p.journey.filter((_, i) => i !== old), { months: p.months, years: p.years, turn: p.turns, title }]
}
function markFirst(p: Player, kind: 'investment' | 'business', name: string) {
  const owned = kind === 'business' ? p.assets.some((a) => a.sector) : p.assets.length
  if (!owned && !p.journey.some((step) => step.title.startsWith(`First ${kind}`))) mark(p, `First ${kind}: ${name}`)
}

function record(p: Player, turn: number) {
  const { worth, flow } = finances(p)
  p.history = [...p.history.slice(-39), { turn, worth, flow }]
}

function logChange(g: Game, before: Player, seat: number, action: Move['type'], title: string, closing?: string) {
  const p = g.players[seat]
  const entries = changes(accounts(before), accounts(p))
  const flow = total(entries.income) - total(entries.expenses)
  const worth = total(entries.assets) - total(entries.liabilities)
  if (!title && Object.values(entries).every((side) => !Object.keys(side).length)) return
  const side = g.deal?.sides.find(s => s.seat === seat)
  if (side) side.entries = combinedEntries(side.entries, entries)
  p.lastChange = {
    turn: g.turn, title: title || g.story?.title || 'Market update', action, entries,
    cash: entries.assets.Cash ?? 0, flow, worth, closing,
    transition: action === 'quit' ? 'quit' : action === 'return' ? 'returned' : undefined,
  }
  if (flow || worth || entries.assets.Cash) record(p, g.turn)
}

function advance(g: Game, rng: Random) {
  if (g.queue.length) {
    g.active = g.queue.shift()!
    if (g.bid) {
      const bid = g.bid
      bid.index = g.players[g.active].assets.findIndex((a) => a.name === bid.target)
      bid.status = 'open'
      bid.premium = bid.initial
      delete bid.closing
    }
    return
  }
  g.roll = 0
  g.dice = []
  g.offers = []
  g.news = ''
  g.exchange = false
  delete g.receipt
  delete g.story
  delete g.bid
  delete g.chosen
  delete g.finance
  delete g.referral
  delete g.swap
  delete g.settlements
  delete g.featured
  delete g.risk
  delete g.choice
  delete g.staged
  const remaining = g.players.filter((p) => !p.out)
  if (remaining.every((p) => p.bot && p.absent !== 'away') || (remaining.length === 1 && g.players.length > 1)) {
    g.winner = remaining.length === 1 ? g.players.indexOf(remaining[0]) : -1
    g.reason = g.winner >= 0 ? 'Last solvent player at the table.' : 'Bankruptcy still left no spare income each month.'
    if (g.winner >= 0) note(g, 'won')
    return
  }
  // A whole round may be skipped, including the only seat in a solo game.
  for (;;) {
    g.turn++
    g.roller = g.active = (g.roller + 1) % g.players.length
    if ((g.turn - 1) % (4 * g.players.length) === 0) {
      g.market = marketLevels[rng(marketLevels.length)]
      reprice(g)
      note(g, 'news')
      g.log.unshift(`Market update: ${g.market < 100 ? 'slow season' : g.market > 100 ? 'peak season' : 'steady trade'}. Price index ${g.market}.`)
    }
    const next = g.players[g.active]
    if (next.out) continue
    if (next.skip) {
      next.skip--
      note(g, 'skipped')
      g.log.unshift(`${g.turn}. ${next.name} misses a turn. ${next.skip} left to miss.`)
      continue
    }
    return
  }
}

function roll(g: Game, p: Player, count: number, rng: Random) {
  requireMove(!g.roll && g.active === g.roller && p.cash >= 0 && diceChoices(p).includes(count))
  g.dice = Array.from({ length: count }, () => 1 + rng(6))
  g.roll = g.dice.reduce((a, b) => a + b)
  if (p.pass) p.pass--
  if (p.turns !== undefined) p.turns++
  note(g, 'rolled')
  const paydays = paySteps(p).filter((step) => step <= g.roll).length
  p.position = (p.position + g.roll) % track(p).spaces.length
  const months = payMonths(p)
  const receipt: NonNullable<Game['receipt']> = {
    opening: p.cash, paydays, months, flow: finances(p).flow, childAdded: false, closing: p.cash,
    updates: [],
  }
  for (let i = 0; i < paydays; i++) {
    if (p.disruption) {
      receipt.loss = rng(2) === 0 ? disruptionCost(p).loss : 0
      note(g, receipt.loss ? 'riskHit' : 'riskMissed')
    }
    delete p.disruption
    const payment = finances(p).flow
    receipt.extra = (receipt.extra ?? 0) + (payment - receipt.flow) * months
    const paid = payment * months - (i === 0 ? receipt.loss ?? 0 : 0)
    p.cash += paid
    if (months > 1) p.years++
    else p.months++
    note(g, paid < 0 ? 'bill' : months > 1 ? 'yearEnd' : 'payday')
    receipt.updates.push(...settleProjects(g, p, rng))
  }
  const landing = drawLanding(g, rng)
  g.story = landing.story
  receipt.updates.push(...landing.updates ?? [])
  if (landing.event) {
    receipt.event = landing.event
    p.cash += landing.event.delta
  }
  if (currentSpace(p) === 'Baby' && p.children < 3) {
    p.children++
    receipt.childAdded = true
    receipt.updates.push(`Childcare rises ${money(jobs[p.job].child)} per month.`)
  }
  if (p.cash < 0) note(g, 'shortfall')
  receipt.closing = p.cash
  g.receipt = receipt
  g.news = `Rolled ${g.dice.join(' + ')}. ${spaceName(currentSpace(p))}: ${g.story.title}.`
  g.log.unshift(`${g.turn}. ${p.name}: ${g.news} ${g.story.text} Cash ${money(p.cash - receipt.opening)}. ${receipt.updates.join(' ')}`)
}

// Changes who decides for a seat. It never moves money, ends a turn or changes a card.
export function seatControl(state: Game, seat: number, absent?: Player['absent']): Game {
  const g = structuredClone(state)
  const p = g.players[seat]
  p.bot = !!absent
  if (absent) p.absent = absent
  else delete p.absent
  g.log.unshift(`${g.turn}. ${p.name} ${absent === 'left' ? 'left the table. A bot takes over'
    : absent ? 'is away. A bot is playing' : 'is back in'} their seat.`)
  if (!g.players.some((x) => !x.bot || x.absent === 'away')) {
    g.winner = -1
    g.reason = 'Everyone left the table.'
  }
  return g
}

export function transferable(g: Game) {
  const a = g.offers[0]
  return !!(g.chosen && a && a.kind !== 'Shares' && !a.remaining && !g.referral)
}

export function play(state: Game, move: Move | { type: 'timeout' }, rng: Random = random): Game {
  requireMove(state.winner === null, 'This game has finished.')
  const g = structuredClone(state)
  const p = g.players[g.active]
  const space = currentSpace(g.players[g.roller])
  const seat = g.active
  g.last = { n: (state.last?.n ?? 0) + 1, seat, events: [] }
  const log = (text: string) => {
    g.log.unshift(`${g.turn}. ${p.name}: ${text}`)
    g.log.length = Math.min(g.log.length, 100)
  }
  const charge = (cost: number) => {
    requireMove(p.cash >= cost, 'Not enough cash.')
    p.cash -= cost
  }
  const win = (reason: string) => {
    g.winner = g.active
    g.reason = reason
    note(g, 'won')
    log(reason)
  }
  let end = false
  let title = ''
  let closing: string | undefined
  if (g.referral) {
    const actions = g.referral.counter ? ['accept'] : ['buy', 'revise', 'borrow']
    requireMove(['timeout', 'pass', ...actions].includes(move.type), 'Answer the deal first.')
  }
  switch (move.type) {
    case 'roll': {
      roll(g, p, move.dice ?? diceChoices({ ...p, pass: 0 })[0], rng)
      break
    }
    case 'draw': {
      requireMove(g.roll && space === 'Deal' && !g.chosen && p.cash >= 0)
      note(g, 'drew')
      g.story = reveal(g, move.size, rng).story
      if (regularOffer(g)) g.deal = { id: g.last.n, sides: [openingSide(p, seat)] }
      log(`Chose a ${move.size === 'large' ? 'major' : 'local'} deal. ${g.story.title}. ${g.story.text}`)
      break
    }
    case 'refer': {
      const recipient = g.players[move.to]
      requireMove(transferable(g) && recipient && !recipient.out && recipient.freeAt === null &&
        recipient !== p && p.cash >= 0 && recipient.cash >= 0 && move.fee >= 0 && move.fee <= 5000)
      g.referral = { to: move.to, fee: move.fee, counter: false }
      g.deal?.sides.push(openingSide(recipient, move.to))
      note(g, 'offered')
      log(`Offered ${g.offers[0].name} to ${recipient.name} for a ${money(move.fee)} fee.`)
      g.active = move.to
      break
    }
    case 'revise': {
      const r = g.referral
      requireMove(r && seat === r.to && move.fee >= 0 && move.fee < r.fee)
      requireMove(p.cash >= g.offers[0].price + move.fee, 'You must be able to complete this purchase.')
      r.fee = move.fee
      r.counter = true
      note(g, 'countered')
      log(`Offered a lower fee of ${money(r.fee)} for ${g.offers[0].name}.`)
      g.active = g.roller
      break
    }
    case 'accept':
    case 'buy': {
      const r = g.referral
      if (move.type === 'accept') requireMove(r?.counter && seat === g.roller)
      const a = g.offers[move.type === 'buy' ? move.index : 0]
      requireMove(g.roll && a && !g.exchange && !g.bid)
      const buyer = r ? g.players[r.to] : p
      const cost = a.price + (r?.fee ?? 0)
      requireMove(buyer.cash >= cost, 'Not enough cash.')
      buyer.cash -= cost
      if (r) g.players[g.roller].cash += r.fee
      if (a.sector) requireMove(buyer.freeAt !== null && [-1, g.active].includes(ownerOf(g, a.name)) &&
        buyer.assets.filter((x) => x.name === a.name).length < branches)
      markFirst(buyer, a.sector ? 'business' : 'investment', a.name.toLowerCase())
      buyer.assets.push({ ...a, boughtAt: g.market })
      note(g, 'bought')
      title = `Bought ${a.name}`
      if (r) {
        closing = `${buyer.name} paid ${g.players[g.roller].name} a ${money(r.fee)} referral fee.`
        logChange(g, state.players[g.roller], g.roller, 'refer', 'Referral completed', closing)
        logChange(g, state.players[r.to], r.to, 'buy', title, closing)
        log(`${buyer.name} bought ${a.name} for ${money(a.price)}. ${closing}`)
      } else log(`${title} for ${money(a.price)}. ${money(net(a))}/month.`)
      end = true
      break
    }
    case 'swap':
    case 'sell': {
      const a = p.assets[move.index]
      requireMove(canSell(g, move.index), 'Wait for a Market buyer or a share card.')
      const { proceeds, profit, premium } = saleQuote(g, move.index)
      requireMove(
        proceeds >= 0 || p.cash + proceeds >= 0,
        'Not enough cash to close this mortgage.',
      )
      const buyer = premium ? saleBuyer(g, move.index) : undefined
      if (a.special !== 'deposit') recordSale(g.reports?.[seat], profit)
      closing = buyer?.closing
      p.assets.splice(move.index, 1)
      p.cash += proceeds
      note(g, 'sold')
      if (move.type === 'swap') {
        requireMove(g.lab && g.swap && activeBid(g)?.target === a.name)
        charge(g.swap.price)
        note(g, 'bought')
        p.assets.push({ ...g.swap, boughtAt: g.market })
        closing = `Rolled ${money(g.swap.price)} into ${g.swap.name}.`
        end = true
      }
      if (g.bid && g.bid.status !== 'withdrawn' && g.bid.status !== 'sold') {
        const bid = g.bid
        bid.index = p.assets.findIndex((item) => item.name === bid.target)
        if (a.name === bid.target) {
          bid.closing = closing
          if (bid.index < 0) bid.status = 'sold'
        }
      }
      if (!disruptionCost(p).loss) delete p.disruption
      if (a.sector) {
        if (!p.assets.some((x) => x.name === p.runs)) delete p.runs
        reprice(g)
      }
      title = `Sold ${a.name}`
      log(
        `Sold ${a.name}${buyer ? ` to ${buyer.name}` : ''}. Cash ${money(proceeds)}. ${profit < 0 ? 'Loss' : 'Gain'} ${money(Math.abs(profit))}.${closing ? ` ${closing}` : ''}`,
      )
      break
    }
    case 'counter': {
      const bid = activeBid(g)
      requireMove(g.roll && bid?.status === 'open' && !bid.closing, 'This buyer is no longer negotiating.')
      if (rng(2) === 0) {
        bid.premium += counterPoints
        bid.status = 'raised'
        note(g, 'raised')
        log(`${bid.buyer} agreed to ${money(saleQuote(g, bid.index).offer)}. No sale yet.`)
      } else {
        bid.status = 'withdrawn'
        note(g, 'withdrawn')
        log(`${bid.buyer} walked away. Wait for the next buyer.`)
      }
      break
    }
    case 'trade': {
      requireMove(g.exchange && p.cash >= 0 && move.security === g.featured && Number.isInteger(move.quantity))
      requireMove(move.quantity < 0 || seat === g.roller, 'Only the player who drew this card can buy.')
      const ticket = trade(p, move.security, g.quotes[move.security], move.quantity)
      if (move.quantity > 0) markFirst(p, 'investment', issuers[move.security].name)
      ticket.after.journey = p.journey
      Object.assign(p, ticket.after)
      note(g, move.quantity > 0 ? 'tradeBuy' : 'tradeSell')
      title = `${move.quantity > 0 ? 'Bought' : 'Sold'} ${Math.abs(move.quantity)} ${issuers[move.security].symbol}`
      if (move.quantity < 0) {
        recordSale(g.reports?.[seat], ticket.profit)
        closing = `Gain or loss: ${money(ticket.profit)}.`
      }
      log(`${title} at ${money(g.quotes[move.security].price)} each. ${closing ?? ''}`)
      end = true
      break
    }
    case 'contract': {
      requireMove(g.lab && g.exchange && !p.contract && seat === g.roller && move.security === g.featured)
      const c = marketContract(move.security, g.quotes[move.security], move.kind)
      charge(c.cost)
      p.contract = c
      note(g, 'contract')
      title = `${issuers[c.security].symbol} ${c.kind}`
      log(`Opened ${title} for ${money(c.cost)}. Settles at the next share card.`)
      end = true
      break
    }
    case 'protect': {
      const { protection } = disruptionCost(p)
      requireMove(g.roll && g.risk && protection > 0)
      charge(protection)
      note(g, 'protected')
      title = 'Protected the next payday'
      delete p.disruption
      log(`Paid ${money(protection)} to keep the next payout in full.`)
      end = true
      break
    }
    case 'borrow':
      requireMove(
        Number.isInteger(move.amount) && move.amount > 0 && move.amount % loanStep === 0,
        `Choose a multiple of ${money(loanStep)}.`,
      )
      requireMove(move.amount <= availableCredit(p), 'Credit unavailable.')
      p.credit += move.amount
      p.cash += move.amount
      note(g, 'borrowed')
      title = 'Borrowed from the bank'
      log(`Borrowed ${money(move.amount)} from the bank.`)
      break
    case 'repay': {
      const balance = p[move.debt]
      const payment = move.amount ?? balance
      requireMove(balance > 0 && payment > 0 && payment <= balance)
      requireMove(payment === balance || (move.debt === 'credit' && payment % loanStep === 0))
      charge(payment)
      note(g, 'repaid')
      title = `Repaid ${debts[move.debt].toLowerCase()}`
      log(`Repaid ${debts[move.debt]}: ${money(payment)}.`)
      p[move.debt] -= payment
      break
    }
    case 'finance': {
      const bill = g.finance
      requireMove(g.roll && bill)
      p.cash += bill.cost
      p[bill.debt] += bill.cost
      note(g, 'financed')
      title = `Moved bill to ${debts[bill.debt].toLowerCase()}`
      log(`${title}: ${money(bill.cost)}.`)
      delete g.finance
      break
    }
    case 'give':
      requireMove(g.roll && space === 'Charity' && !p.pass)
      charge(gift(p))
      note(g, 'donated')
      title = 'Gave to the community'
      p.pass = favours
      log(`${title} for ${money(gift(p))}. You can choose your dice.`)
      end = true
      break
    case 'quit': {
      requireMove(!g.roll && seat === g.roller && quitting(p).ready)
      p.freeAt = g.turn
      g.leftLoop = true
      p.pass = 0
      p.position = 0
      delete p.disruption
      note(g, 'quit')
      title = 'Quit the job'
      mark(p, 'Quit the job')
      log(`${title}. ${money(finances(p).flow)} a month without a salary, paid twelve months at a time.`)
      break
    }
    case 'return': {
      requireMove(p.freeAt !== null && seat === g.roller && !g.referral && (p.cash < 0 || (!g.roll && finances(p).flow < 0)))
      g.leftLoop = true
      p.freeAt = null
      g.offers = []
      delete g.choice
      p.pass = 0
      p.position = 0
      delete p.runs
      reprice(g)
      note(g, 'returned')
      title = 'Went back to work'
      mark(p, 'Went back to work')
      log(`${title}. The salary starts again and so does the Matrix.`)
      // A bill can force this halfway through a turn. The new job starts on the next one.
      end = !!g.roll && p.cash >= 0
      break
    }
    case 'run': {
      const a = p.assets[move.index]
      requireMove(!g.roll && p.freeAt !== null && a?.wage && p.runs !== a.name)
      p.runs = a.name
      reprice(g)
      note(g, 'hired')
      title = `Runs the ${a.name.toLowerCase()} in person`
      log(`${title}. No manager to pay, and one die instead of two.`)
      break
    }
    case 'hire':
      requireMove(!g.roll && p.runs)
      title = `Hired a manager for the ${p.runs.toLowerCase()}`
      delete p.runs
      reprice(g)
      note(g, 'hired')
      log(`${title}. Two dice again.`)
      break
    case 'agree': {
      const offer = g.choice
      requireMove(g.roll && offer && seat === g.roller && p.freeAt !== null)
      charge(offer.cost ?? 0)
      if (offer.monthly) p.extra = (p.extra ?? 0) + offer.monthly
      p.pass = favours
      note(g, 'agreed')
      title = g.story?.title ?? 'Said yes'
      log(`Said yes. ${offer.cost ? `Paid ${money(offer.cost)}.` : `Living costs rise ${money(offer.monthly!)} a month.`} Choose your dice for ${favours} rolls.`)
      end = true
      break
    }
    case 'dream': {
      const { price, ready } = dreamReady(g)
      requireMove(ready && !g.referral)
      const dream = dreams[p.dream]
      charge(price)
      const stage = dream.stages[p.funded++]
      g.staged = true
      note(g, 'stage')
      title = stage
      mark(p, stage)
      log(`${stage}: ${money(price)}. ${p.funded} of ${stages} stages of the dream paid.`)
      if (p.funded === stages) win(`${dream.name}, paid in full: ${money(dreamTotal(p))}.`)
      break
    }
    case 'restructure':
      requireMove(p.cash < 0 && !p.assets.length && p.freeAt === null)
      Object.assign(p, recovery(p))
      mark(p, 'Went bankrupt and started again')
      note(g, p.out ? 'retired' : 'bankrupt')
      title = p.out ? 'Bankrupt and out of the game' : 'Declared bankruptcy'
      log(p.out ? 'Retired. Bankruptcy still left no spare income each month.' : 'Declared bankruptcy after selling every investment. Miss three turns.')
      end = true
      break
    case 'timeout':
      note(g, 'timeout')
      log('Turn skipped after inactivity.')
      end = true
      break
    case 'pass':
      requireMove(g.roll && p.cash >= 0)
      note(g, 'passed')
      log('Ended turn.')
      end = true
  }
  if (move.type !== 'timeout' && !(g.referral && end)) {
    logChange(g, state.players[seat], seat, move.type, title, closing)
    if (move.type === 'roll' || move.type === 'draw') {
      for (const [i, other] of state.players.entries())
        if (i !== seat) logChange(g, other, i, move.type, '')
    }
  }
  // Capture the card before advance clears it. Keep only summaries, never copies of the board.
  const card = move.type === 'roll' || move.type === 'draw' ? g.story : undefined
  const headline = move.type === 'roll' ? `Rolled ${g.roll} · ${spaceName(currentSpace(p))}`
    : move.type === 'draw' ? `${move.size === 'large' ? 'Major' : 'Local'} deal · ${g.offers[0]?.name ?? card?.title}`
    : move.type === 'accept' ? `Accepted a referral fee for ${g.offers[0].name}`
    : move.type === 'pass' ? (g.offers.length ? 'Passed on the deal' : 'Ended turn')
    : title || g.log[0].replace(`${g.turn}. ${p.name}: `, '')
  const decision = end ? resolveDeal(g, move.type) : undefined
  if (end && g.winner === null) advance(g, rng)
  const before = state.players[seat]
  g.moments = [...(state.moments ?? []).slice(-23), {
    ...g.last, turn: state.turn, title: headline, decision,
    steps: move.type === 'roll' ? g.roll : undefined,
    scene: card?.scene, cash: p.cash - before.cash, flow: finances(p).flow - finances(before).flow,
  }]
  g.log.length = Math.min(100, g.log.length)
  return g
}
