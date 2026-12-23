import { z } from 'zod'
import {
  accounts, availableCredit, changes, debts, diceChoices, disruptionCost, finances, gift, goal,
  jobs, loanStep, milestones, money, net, recovery, rescueRate, total,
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
import { currentSpace, drawLanding, dreamPort, ownerOf, paySteps, reveal, spaceName, track } from './landing.ts'
import type { Bid } from './landing.ts'
import { counterPoints, marketLevels, quote } from './listings.ts'
import type { Holding } from './listings.ts'
import { buyers, owners } from './tales.ts'
import type { Story } from './tales.ts'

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
export const dreams = [
  {
    name: 'Sail around the world',
    price: 2400000,
    ending:
      'At sunrise the ropes come off. The lighthouse shrinks to a dot and the first open stretch of ocean begins.',
  },
  {
    name: 'Restore the lighthouse',
    price: 2800000,
    ending:
      'The beacon turns for the first time in years. Every ferry in the channel sounds its horn.',
  },
  {
    name: 'Open a music school',
    price: 2000000,
    ending:
      'A shy violinist plays the first note. By the end of opening day the whole street knows the tune.',
  },
  {
    name: 'Create a marine sanctuary',
    price: 3200000,
    ending:
      'The last boundary buoy drops into place. Below it, a school of silver fish slips through the reef.',
  },
  {
    name: 'Build a hillside retreat',
    price: 2600000,
    ending:
      'The first guests arrive on foot, just in time to watch the lights come on across the bay.',
  },
  {
    name: 'Fund a scholarship',
    price: 1800000,
    ending:
      'A student from the ferry district opens the letter. Tuition is covered, and the first term starts on Monday.',
  },
  {
    name: 'Launch a film festival',
    price: 2200000,
    ending:
      'A white sail becomes a cinema screen. The crowd on the pier falls silent as the first film starts.',
  },
  {
    name: 'Rewild the riverbank',
    price: 3000000,
    ending:
      'Volunteers plant the last reeds. A heron lands in the shallows before anyone has packed up.',
  },
]

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(16)
    .regex(/^[\p{L}\p{M}\p{N} .'-]+$/u),
  job: z.int().min(-1).lt(jobs.length),
  dream: z.int().min(0).lt(dreams.length),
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
  transition?: 'entered'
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
  freeAt: number | null
  trust?: Accounts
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
  // Seats that have landed on a rival's dream. Each marker adds the original price again.
  marks: number[][]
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
    type: z.enum(['pass', 'give', 'enter', 'finance', 'restructure', 'protect', 'counter', 'accept']),
  }),
  z.object({ type: z.literal('roll'), dice: z.int().min(1).max(3).optional() }),
  z.object({ type: z.literal('dream'), index: z.int().min(0).lt(dreams.length) }),
  z.object({ type: z.literal('draw'), size: z.enum(['small', 'large']) }),
  z.object({ type: z.literal('refer'), to: z.int().min(0).max(5), fee }),
  z.object({ type: z.literal('revise'), fee }),
  z.object({ type: z.enum(['buy', 'sell', 'swap']), index: z.int().nonnegative() }),
  z.object({ type: z.literal('trade'), security, quantity: z.int().min(-1000000).max(1000000).refine((n) => n !== 0) }),
  z.object({ type: z.literal('contract'), security, kind: z.enum(contractKinds) }),
  z.object({ type: z.literal('repay'), debt: z.enum(['education', 'vehicle', 'credit', 'card', 'store', 'consumer', 'home']), amount: amount.optional() }),
  z.object({ type: z.literal('borrow'), amount }),
])
export type Move = z.infer<typeof moveSchema>
export type Random = (limit: number) => number
const random: Random = (limit) => Math.floor(Math.random() * limit)
export function createGame(profiles: Profile[], bots = 0, rng = random, lab = false): Game {
  if (!profiles.length || !Number.isInteger(bots) || bots < 0 || profiles.length + bots > 6)
    throw Error('Choose one to six players.')
  const seats = [...profiles]
  for (const name of ['Marina', 'Finn', 'Coral', 'Nell', 'Rio'].slice(0, bots)) {
    const dreamsLeft = dreams.map((_, i) => i).filter((i) => !seats.some((p) => p.dream === i))
    let nickname = `${name} Bot`
    while (seats.some((p) => p.name.toLowerCase() === nickname.toLowerCase())) nickname += '.'
    seats.push({ name: nickname, job: -1, dream: dreamsLeft[rng(dreamsLeft.length)] })
  }
  const available = jobs.map((_, i) => i).filter((i) => !seats.some((p) => p.job === i))
  const quotes = initialMarket()
  const players = seats.map((profile, i) => {
    const parsed = profileSchema.parse(profile)
    if (parsed.job < 0) parsed.job = available.splice(rng(available.length), 1)[0]
    const { savings, education, vehicle, home, card, store } = jobs[parsed.job]
    const p: Player = {
      ...parsed,
      education,
      vehicle,
      home,
      card,
      store,
      consumer: 0,
      bot: i >= profiles.length,
      cash: savings,
      position: 0,
      assets: [],
      credit: 0,
      children: 0,
      pass: 0,
      freeAt: null,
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
    marks: dreams.map(() => []),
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
      : 'Your first day in Capital Bay.'],
  }
}
export function activeBid(g: Game) {
  const b = g.bid
  return b && b.index >= 0 && (b.status === 'open' || b.status === 'raised') ? b : undefined
}
export function canSell(g: Game, index: number) {
  const p = g.players[g.active]
  const a = p.assets[index]
  return !!a && !p.out && p.freeAt === null && !g.referral &&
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

export function dreamPrice(g: Game, index: number) {
  return dreams[index].price * (1 + g.marks[index].length)
}
function requireMove(ok: unknown, message = 'That move is not available.'): asserts ok {
  if (!ok) throw Error(message)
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
    transition: action === 'enter' ? 'entered' : undefined,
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
  const remaining = g.players.filter((p) => !p.out)
  if (remaining.every((p) => p.bot && p.absent !== 'away') || (remaining.length === 1 && g.players.length > 1)) {
    g.winner = remaining.length === 1 ? g.players.indexOf(remaining[0]) : -1
    g.reason = g.winner >= 0 ? 'Last solvent player in the bay.' : 'Bankruptcy still left no spare income each month.'
    if (g.winner >= 0) note(g, 'won')
    return
  }
  // A whole round may be skipped, including the only seat in a solo game.
  for (;;) {
    g.turn++
    g.roller = g.active = (g.roller + 1) % g.players.length
    if ((g.turn - 1) % (4 * g.players.length) === 0) {
      g.market = marketLevels[rng(marketLevels.length)]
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
  if (p.freeAt === null && p.pass) p.pass--
  note(g, 'rolled')
  const paydays = paySteps(p).filter((step) => step <= g.roll).length
  p.position = (p.position + g.roll) % track(p).spaces.length
  const receipt: NonNullable<Game['receipt']> = {
    opening: p.cash, paydays, flow: finances(p).flow, childAdded: false, closing: p.cash,
    updates: [],
  }
  for (let i = 0; i < paydays; i++) {
    if (p.disruption) {
      receipt.loss = rng(2) === 0 ? disruptionCost(p).loss : 0
      note(g, receipt.loss ? 'riskHit' : 'riskMissed')
    }
    delete p.disruption
    const payment = finances(p).flow
    receipt.extra = (receipt.extra ?? 0) + payment - receipt.flow
    const paid = payment - (i === 0 ? receipt.loss ?? 0 : 0)
    p.cash += paid
    note(g, paid < 0 ? 'bill' : 'payday')
    receipt.updates.push(...settleProjects(g, p, rng))
  }
  const landing = drawLanding(g, rng)
  g.story = landing.story
  if (landing.event) {
    receipt.event = landing.event
    p.cash += landing.event.delta
  }
  if (currentSpace(p) === 'Baby' && p.children < 3) {
    p.children++
    receipt.childAdded = true
    receipt.updates.push(`Childcare rises ${money(jobs[p.job].child)} per month.`)
  }
  if (currentSpace(p) === 'Port') {
    for (const [index, dream] of dreams.entries()) {
      const rivals = g.players.filter((other) => other !== p && !other.out && other.dream === index)
      if (dreamPort(index) !== p.position || index === p.dream || !rivals.length || g.marks[index].includes(g.active))
        continue
      g.marks[index].push(g.active)
      note(g, 'marker')
      receipt.updates.push(`Your marker adds ${money(dream.price)} to the price ${rivals.map((r) => r.name).join(' and ')} must pay to ${dream.name.toLowerCase()}.`)
    }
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
      roll(g, p, move.dice ?? (p.freeAt === null ? 1 : 2), rng)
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
      if (buyer.freeAt !== null) requireMove(ownerOf(g, a.name) < 0)
      const trial = a.trial ? rng(6) + 1 : 0
      if (trial && trial <= 2) {
        title = `${a.name}: trial failed`
        note(g, 'failed')
        closing = `Test roll ${trial}. The permit failed. You lose ${money(cost)}; the site stays open.`
        log(closing)
      } else {
        buyer.assets.push({ ...a, boughtAt: g.market, club: buyer.freeAt !== null })
        note(g, 'bought')
        title = `Bought ${a.name}`
        if (r) {
          closing = `${buyer.name} paid ${g.players[g.roller].name} a ${money(r.fee)} referral fee.`
          logChange(g, state.players[g.roller], g.roller, 'refer', 'Referral completed', closing)
          logChange(g, state.players[r.to], r.to, 'buy', title, closing)
          log(`${buyer.name} bought ${a.name} for ${money(a.price)}. ${closing}`)
        } else {
          if (trial) closing = `Test roll ${trial}. The harbour master signed the permit.`
          log(`${title} for ${money(a.price)}. ${money(net(a))}/month. ${closing ?? ''}`)
        }
      }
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
      requireMove(p.freeAt === null && balance > 0 && payment > 0 && payment <= balance)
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
      title = 'Sponsored the fast ferry'
      p.pass = p.freeAt === null ? 3 : 1
      log(`${title} for ${money(gift(p))}. You can choose your dice.`)
      end = true
      break
    case 'enter': {
      const { ready, distribution } = milestones(p)
      requireMove(!g.roll && seat === g.roller && ready)
      p.trust = accounts(p)
      p.freeAt = distribution
      p.assets = []
      p.pass = 0
      delete p.disruption
      p.position = 0
      p.cash += distribution
      note(g, 'entered')
      title = 'Joined the Harbor Club'
      log(`${title}. First distribution: ${money(distribution)}. Salary and household bills stop.`)
      break
    }
    case 'dream': {
      requireMove(g.roll && p.freeAt !== null && space === 'Port' && move.index === p.dream &&
        dreamPort(move.index) === p.position)
      const dream = dreams[move.index]
      const price = dreamPrice(g, move.index)
      charge(price)
      note(g, 'funded')
      title = `Funded: ${dream.name}`
      win(`${dream.name} funded for ${money(price)}.`)
      break
    }
    case 'restructure':
      requireMove(p.cash < 0 && !p.assets.length && p.freeAt === null)
      Object.assign(p, recovery(p))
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
  if (p.freeAt !== null && finances(p).passive >= p.freeAt + goal && g.winner === null)
    win(`Added ${money(finances(p).passive - p.freeAt)} in monthly income from Club projects. The goal was ${money(goal)}.`)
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
