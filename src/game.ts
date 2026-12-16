import { z } from 'zod'
import { currentSpace, drawLanding, track } from './landing.ts'
import type { Bid } from './landing.ts'
import { counterPoints, marketLevels, quote } from './listings.ts'
import type { Holding } from './listings.ts'
import { buyers, owners } from './tales.ts'
import type { Story } from './tales.ts'

export type { Holding } from './listings.ts'

export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

function job(
  name: string,
  salary: number,
  tax: number,
  living: number,
  savings: number,
  education: number,
  vehicle: number,
) {
  return { name, salary, tax, living, savings, education, vehicle }
}

export const jobs = [
  job('Architect', 5400, 950, 2100, 3700, 8000, 6000),
  job('Chef', 3600, 480, 1580, 2900, 2000, 3000),
  job('Nurse', 4900, 820, 1870, 3200, 6000, 5000),
  job('Mechanic', 4100, 620, 1700, 4200, 0, 4500),
  job('Teacher', 3800, 540, 1600, 3400, 5000, 0),
  job('Physician', 9200, 2400, 3200, 2600, 24000, 13000),
  job('Photographer', 3200, 390, 1460, 4900, 0, 2000),
  job('Engineer', 6300, 1360, 2430, 4000, 10000, 6000),
  job('Pilot', 7400, 1600, 2900, 3900, 15000, 7000),
  job('Designer', 4400, 700, 1750, 3100, 4000, 3000),
  job('Attorney', 7800, 1800, 2960, 3400, 16000, 8000),
  job('Florist', 3000, 320, 1280, 3000, 0, 1500),
]
export const dreams = [
  {
    name: 'Sail around the world',
    price: 24000,
    ending:
      'At sunrise the ropes come off. The lighthouse shrinks to a dot and the first open stretch of ocean begins.',
  },
  {
    name: 'Restore the lighthouse',
    price: 28000,
    ending:
      'The beacon turns for the first time in years. Every ferry in the channel sounds its horn.',
  },
  {
    name: 'Open a music school',
    price: 20000,
    ending:
      'A shy violinist plays the first note. By the end of opening day the whole street knows the tune.',
  },
  {
    name: 'Create a marine sanctuary',
    price: 32000,
    ending:
      'The last boundary buoy drops into place. Below it, a school of silver fish slips through the reef.',
  },
  {
    name: 'Build a hillside retreat',
    price: 26000,
    ending:
      'The first guests arrive on foot, just in time to watch the lights come on across the bay.',
  },
  {
    name: 'Fund a scholarship',
    price: 18000,
    ending:
      'A student from the ferry district opens the letter. Tuition is covered, and the first term starts on Monday.',
  },
  {
    name: 'Launch a film festival',
    price: 22000,
    ending:
      'A white sail becomes a cinema screen. The crowd on the pier falls silent as the first film starts.',
  },
  {
    name: 'Rewild the riverbank',
    price: 30000,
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
  job: z.int().min(0).lt(jobs.length),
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
  transition?: 'entered' | 'returned'
  closing?: string
}
export type Player = Profile & {
  bot: boolean
  cash: number
  position: number
  assets: Holding[]
  education: number
  vehicle: number
  credit: number
  children: number
  bonus: number
  freeAt: number | null
  coveredPaydays: number
  clubPayouts: number
  disruption?: Holding['kind']
  recent?: string[]
  lastChange?: StatementChange
}
export type Game = {
  players: Player[]
  active: number
  turn: number
  roll: number
  offers: Holding[]
  news: string
  story?: Story
  bid?: Bid
  receipt?: {
    opening: number
    paydays: number
    flow: number
    bonus: number
    loss?: number
    event?: { name: string; delta: number }
    childAdded: boolean
    closing: number
  }
  market: number
  winner: number | null
  reason: string
  log: string[]
}
export const moveSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.enum(['roll', 'pass', 'give', 'dream', 'restructure', 'protect', 'counter']),
  }),
  z.object({ type: z.enum(['buy', 'sell']), index: z.int().nonnegative() }),
  z.object({ type: z.literal('repay'), debt: z.enum(['education', 'vehicle', 'credit']) }),
  z.object({ type: z.literal('borrow'), amount: z.int().positive().max(6000).multipleOf(500) }),
])
export type Move = z.infer<typeof moveSchema>
export type Random = (limit: number) => number
const random: Random = (limit) => Math.floor(Math.random() * limit)
export const loanRate = 2
export const creditRate = 5
export const service = (principal: number) => (principal * loanRate) / 100
export const creditCost = (principal: number) => (principal * creditRate) / 100
export const net = (a: Holding) => a.income - service(a.mortgage)
export const debts = { education: 'Student loan', vehicle: 'Vehicle loan', credit: 'Bank credit' }
export const goal = 5000
export const qualifyingPaydays = 2
export const childCost = 240
export function accounts(p: Player): Accounts {
  const j = jobs[p.job]
  const working = p.freeAt === null
  const rows: Accounts = {
    income: { Salary: working ? j.salary : 0 },
    expenses: {
      Taxes: working ? j.tax : 0,
      'Living costs': j.living,
      Childcare: p.children * childCost,
    },
    assets: { Cash: p.cash },
    liabilities: {},
  }
  for (const key of Object.keys(debts) as (keyof typeof debts)[]) {
    rows.liabilities[debts[key]] = p[key]
    rows.expenses[`${debts[key]} interest`] =
      key === 'credit' ? creditCost(p[key]) : service(p[key])
  }
  // Combine repeat purchases by name. The full property and its loan go on opposite sides.
  const add = (side: keyof Accounts, label: string, amount: number) => {
    rows[side][label] = (rows[side][label] ?? 0) + amount
  }
  for (const a of p.assets) {
    const source = a.kind === 'Property' ? 'rent' : a.kind === 'Shares' ? 'dividend' : 'payout'
    add('income', `${a.name} ${source}`, a.income)
    add('assets', a.name, a.price + a.mortgage)
    if (a.mortgage) {
      add('expenses', `${a.name} interest`, service(a.mortgage))
      add('liabilities', `${a.name} mortgage`, a.mortgage)
    }
  }
  return rows
}
export function total(rows: Record<string, number>) {
  return Object.values(rows).reduce((sum, n) => sum + n, 0)
}
export function finances(p: Player) {
  const rows = accounts(p)
  const income = total(rows.income) - rows.income.Salary
  const mortgages = p.assets.reduce((sum, a) => sum + a.mortgage, 0)
  const expenses = total(rows.expenses)
  const base = expenses - service(mortgages)
  const flow = total(rows.income) - expenses
  const assets = total(rows.assets)
  const liabilities = total(rows.liabilities)
  return {
    income,
    expenses,
    flow,
    mortgages,
    assets,
    liabilities,
    worth: assets - liabilities,
    passive: income - service(mortgages),
    base,
  }
}
export function changes(before: Accounts, after: Accounts) {
  const entries: Accounts = { income: {}, expenses: {}, assets: {}, liabilities: {} }
  for (const side of Object.keys(entries) as (keyof Accounts)[]) {
    for (const label of Object.keys({ ...before[side], ...after[side] })) {
      const delta = (after[side][label] ?? 0) - (before[side][label] ?? 0)
      if (delta) entries[side][label] = delta
    }
  }
  return entries
}
export function createGame(profiles: Profile[], bot = false): Game {
  if (profiles.length < 1 || profiles.length > 4) throw Error('Choose one to four players.')
  const players = profiles.map((profile, i) => {
    const parsed = profileSchema.parse(profile)
    const { savings, education, vehicle } = jobs[parsed.job]
    return {
      ...parsed,
      education,
      vehicle,
      bot: bot && i > 0,
      cash: savings,
      position: 0,
      assets: [],
      credit: 0,
      children: 0,
      bonus: 0,
      freeAt: null,
      coveredPaydays: 0,
      clubPayouts: 0,
    }
  })
  return {
    players,
    active: 0,
    turn: 1,
    roll: 0,
    offers: [],
    news: '',
    market: 100,
    winner: null,
    reason: '',
    log: ['Your first day in Capital Bay.'],
  }
}
export function activeBid(g: Game) {
  return g.bid?.status === 'open' || g.bid?.status === 'raised' ? g.bid : undefined
}
export function saleQuote(g: Game, index: number) {
  const bid = activeBid(g)
  return quote(g.players[g.active].assets[index], g.market, bid?.index === index ? bid.premium : 0)
}
export function saleBuyer(g: Game, index: number) {
  const asset = g.players[g.active].assets[index]
  const local = owners[asset.name]
  const bid = g.bid
  if (!bid || bid.index !== index || bid.status === 'sold') return local
  if (bid.status === 'withdrawn') return undefined
  return bid.buyer === local?.name ? local : buyers[asset.kind].find((b) => b.name === bid.buyer)
}
export function disruptionCost(p: Player) {
  const affected = p.assets.filter((a) => a.kind === p.disruption)
  const loss = Math.round(affected.reduce((sum, a) => sum + a.income, 0) / 2)
  return { loss, protection: Math.ceil(loss / 2) }
}
export function milestones(p: Player) {
  const f = finances(p)
  const reserve = f.expenses + p.credit
  const covered = f.income >= f.expenses
  const ready = covered && p.coveredPaydays >= qualifyingPaydays && p.cash >= reserve
  const hasVenture = p.assets.some((a) => a.club)
  const dreamShortfall = Math.max(0, dreams[p.dream].price + reserve - p.cash)
  return {
    reserve,
    covered,
    ready,
    hasVenture,
    dreamShortfall,
    canFund:
      p.freeAt !== null &&
      covered &&
      hasVenture &&
      p.clubPayouts >= qualifyingPaydays &&
      !dreamShortfall,
  }
}
// Switch tracks only between turns. A live offer must never move onto the other board.
export function phaseAfter(p: Player, ending: boolean) {
  const { covered, ready } = milestones(p)
  if (p.freeAt !== null && !covered) return null
  if (p.freeAt === null && ending && ready) return finances(p).passive
  return p.freeAt
}
function requireMove(ok: unknown, message = 'That move is not available.'): asserts ok {
  if (!ok) throw Error(message)
}
export function play(state: Game, move: Move | { type: 'timeout' }, rng: Random = random): Game {
  requireMove(state.winner === null, 'This game has finished.')
  const g = structuredClone(state)
  const p = g.players[g.active]
  const space = currentSpace(p)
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
    log(reason)
  }
  let end = false
  let title = ''
  let closing: string | undefined
  switch (move.type) {
    case 'roll': {
      requireMove(!g.roll && p.cash >= 0)
      g.roll = 1 + rng(6)
      const { interval, spaces } = track(p)
      const paydays = Math.floor(((p.position % interval) + g.roll) / interval)
      p.position = (p.position + g.roll) % spaces.length
      const landing = drawLanding(p, rng)
      g.story = landing.story
      g.offers = landing.offers ?? []
      g.bid = landing.bid
      p.recent = [
        ...(p.recent ?? []),
        g.story.title,
        ...g.offers.map((a) => a.name),
        ...(g.bid ? [g.bid.buyer] : []),
      ].slice(-10)
      const messages = [`Rolled ${g.roll} · ${currentSpace(p)}. ${g.story.title}.`]
      const f = finances(p)
      // Freeze the roll before any same-turn trades change the player's statement.
      const receipt: NonNullable<Game['receipt']> = {
        opening: p.cash,
        paydays,
        flow: f.flow,
        bonus: Math.min(p.bonus, paydays) * 500,
        childAdded: false,
        closing: p.cash,
      }
      if (paydays) {
        if (p.disruption) receipt.loss = rng(2) === 0 ? disruptionCost(p).loss : 0
        const loss = receipt.loss ?? 0
        delete p.disruption
        // A disruption lasts one payday, even if the same roll crosses a second one.
        if (p.freeAt === null) {
          for (let i = 0; i < paydays; i++) {
            const covered = f.income - (i === 0 ? loss : 0) >= f.expenses
            p.coveredPaydays = covered
              ? Math.min(qualifyingPaydays, (p.coveredPaydays ?? 0) + 1)
              : 0
          }
        } else if (p.assets.some((a) => a.club)) {
          p.clubPayouts = Math.min(qualifyingPaydays, (p.clubPayouts ?? 0) + paydays)
        }
        const pay = paydays * receipt.flow + receipt.bonus - loss
        p.bonus = Math.max(0, p.bonus - paydays)
        p.cash += pay
        messages.push(
          `Payday ${money(pay)}${loss ? ` after a ${money(loss)} disruption` : receipt.loss === 0 ? ' with no loss' : ''}.`,
        )
      }
      if (landing.event) {
        receipt.event = landing.event
        p.cash += landing.event.delta
        messages.push(`One time: ${money(landing.event.delta)}.`)
      } else if (currentSpace(p) === 'Family' && p.children < 3) {
        p.children++
        receipt.childAdded = true
        messages.push(`Childcare rises ${money(childCost)}/month.`)
      } else if (landing.risk) {
        p.disruption = landing.risk
        messages.push(`${p.disruption} income at risk for one payday.`)
      } else if (g.bid) {
        messages.push(`${g.bid.buyer} offered ${money(saleQuote(g, g.bid.index).offer)}.`)
      }
      g.news = messages.join(' ')
      receipt.closing = p.cash
      g.receipt = receipt
      title = [paydays ? 'Payday' : '', receipt.event?.name, receipt.childAdded ? 'New child' : '']
        .filter(Boolean)
        .join(' + ')
      log(`${g.news} ${g.story.text}`)
      break
    }
    case 'buy': {
      const a = g.offers[move.index]
      requireMove(g.roll && a)
      charge(a.price)
      p.assets.push({ ...a, boughtAt: g.market, club: p.freeAt !== null })
      title = `Bought ${a.name}`
      log(`Bought ${a.name} for ${money(a.price)}. +${money(net(a))}/month.`)
      end = true
      break
    }
    case 'sell': {
      const a = p.assets[move.index]
      requireMove(a)
      const { proceeds, profit } = saleQuote(g, move.index)
      requireMove(
        proceeds >= 0 || p.cash + proceeds >= 0,
        'Not enough cash to close this mortgage.',
      )
      const buyer = saleBuyer(g, move.index)
      closing = buyer?.closing
      if (g.bid && g.bid.status !== 'sold') {
        if (move.index === g.bid.index) {
          g.bid.status = 'sold'
          g.bid.closing = closing
        } else if (move.index < g.bid.index) g.bid.index--
      }
      p.assets.splice(move.index, 1)
      if (!p.assets.some((item) => item.club)) p.clubPayouts = 0
      p.cash += proceeds
      if (!disruptionCost(p).loss) delete p.disruption
      title = `Sold ${a.name}`
      log(
        `Sold ${a.name}${buyer ? ` to ${buyer.name}` : ''}. Cash ${money(proceeds)}. ${profit < 0 ? 'Loss' : 'Gain'} ${money(Math.abs(profit))}.${closing ? ` ${closing}` : ''}`,
      )
      break
    }
    case 'counter': {
      const bid = g.bid
      requireMove(g.roll && bid?.status === 'open', 'This buyer is no longer negotiating.')
      if (rng(2) === 0) {
        bid.premium += counterPoints
        bid.status = 'raised'
        log(`${bid.buyer} agreed to ${money(saleQuote(g, bid.index).offer)}. No sale yet.`)
      } else {
        bid.status = 'withdrawn'
        log(`${bid.buyer} walked away. The ordinary market price still applies.`)
      }
      break
    }
    case 'protect': {
      const { protection } = disruptionCost(p)
      requireMove(g.roll && space === 'Risk' && protection > 0)
      charge(protection)
      title = 'Protected the next payday'
      delete p.disruption
      log(`Paid ${money(protection)} to keep the next payout in full.`)
      end = true
      break
    }
    case 'borrow':
      requireMove(
        Number.isInteger(move.amount) && move.amount > 0 && move.amount % 500 === 0,
        'Choose a multiple of $500.',
      )
      requireMove(p.credit + move.amount <= 6000 && p.freeAt === null, 'Credit unavailable.')
      p.credit += move.amount
      p.cash += move.amount
      title = 'Borrowed from the bank'
      log(`Borrowed ${money(move.amount)} at 5% per month.`)
      break
    case 'repay':
      requireMove(p[move.debt] > 0)
      charge(p[move.debt])
      title = `Repaid ${debts[move.debt].toLowerCase()}`
      log(`Repaid ${debts[move.debt]}: ${money(p[move.debt])}.`)
      p[move.debt] = 0
      break
    case 'give':
      requireMove(g.roll && space === 'Community' && !p.bonus)
      charge(600)
      title = 'Sponsored a workshop'
      p.bonus = 2
      log('Sponsored a workshop for $600. Next two paydays earn $500 extra each.')
      end = true
      break
    case 'dream': {
      requireMove(
        milestones(p).canFund,
        'Collect two payouts with a Club investment and leave the reserve intact.',
      )
      const dream = dreams[p.dream]
      charge(dream.price)
      title = `Funded: ${dream.name}`
      win(`${dream.name} funded for ${money(dream.price)}.`)
      break
    }
    case 'restructure':
      requireMove(p.cash < 0 && !p.assets.length)
      p.credit = 0
      title = 'Restructured debt'
      p.cash = 0
      p.bonus = 0
      delete p.disruption
      log('Restructured after liquidation. Bank credit cleared; lost this turn.')
      end = true
      break
    case 'timeout':
      log('Turn skipped after inactivity.')
      end = true
      break
    case 'pass':
      requireMove(g.roll && p.cash >= 0)
      log('Ended turn.')
      end = true
  }
  const previousPhase = p.freeAt
  p.freeAt = phaseAfter(p, end && move.type !== 'timeout')
  const transition =
    previousPhase === p.freeAt ? undefined : p.freeAt === null ? 'returned' : 'entered'
  if (transition) {
    const message =
      transition === 'entered'
        ? 'Escaped the Rat Race! Welcome to the Harbor Club.'
        : 'Income no longer covers expenses. Back to the Rat Race.'
    log(message)
    if (!title)
      title =
        transition === 'entered'
          ? 'Salary and salary tax stopped'
          : 'Salary and salary tax restarted'
    p.position = 0
    p.coveredPaydays = 0
    p.clubPayouts = 0
    end = true
  }
  const { passive, base } = finances(p)
  if (passive < base) p.coveredPaydays = 0
  if (title && move.type !== 'timeout') {
    const entries = changes(accounts(state.players[state.active]), accounts(p))
    p.lastChange = {
      turn: state.turn,
      title,
      action: move.type,
      entries,
      cash: entries.assets.Cash ?? 0,
      flow: total(entries.income) - total(entries.expenses),
      worth: total(entries.assets) - total(entries.liabilities),
      transition,
      closing,
    }
  }
  if (p.freeAt !== null && passive >= p.freeAt + goal && g.winner === null)
    win(
      `Grew monthly income after mortgage interest by ${money(passive - p.freeAt)} in the Harbor Club. The goal was ${money(goal)}.`,
    )
  if (end && g.winner === null) {
    g.turn++
    g.active = (g.active + 1) % g.players.length
    g.offers = []
    g.news = ''
    delete g.receipt
    delete g.story
    delete g.bid
    g.roll = 0
    if ((g.turn - 1) % (4 * g.players.length) === 0) {
      g.market = marketLevels[rng(marketLevels.length)]
      g.log.unshift(`Market update: resale index ${g.market}. Check sale prices in Finances.`)
    }
  }
  return g
}

export function botMove(g: Game): Move {
  const p = g.players[g.active]
  if (p.cash < 0) return p.assets.length ? { type: 'sell', index: 0 } : { type: 'restructure' }
  const progress = milestones(p)
  if (progress.canFund) return { type: 'dream' }
  if (!g.roll) return { type: 'roll' }
  if (currentSpace(p) === 'Risk' && p.disruption && p.cash >= disruptionCost(p).protection)
    return { type: 'protect' }
  if (p.freeAt === null && progress.ready) return { type: 'pass' }
  const f = finances(p)
  const bid = activeBid(g)
  if (bid) {
    const a = p.assets[bid.index]
    const { profit, proceeds } = saleQuote(g, bid.index)
    const keepsCoverage = f.passive - net(a) >= f.base
    const fundsDream =
      p.freeAt !== null &&
      keepsCoverage &&
      !a.club &&
      progress.hasVenture &&
      proceeds >= progress.dreamShortfall
    if (fundsDream || (!progress.covered && profit > 6 * net(a)))
      return { type: 'sell', index: bid.index }
  }
  const best = g.offers
    .filter((a) => {
      if (a.price > p.cash) return false
      if (p.freeAt === null)
        return !progress.covered || p.cash - a.price >= progress.reserve + service(a.mortgage)
      // Save for the dream rather than buying small ventures forever.
      return (
        !progress.hasVenture ||
        f.passive + net(a) >= p.freeAt + goal ||
        progress.dreamShortfall > 2 * f.flow
      )
    })
    .sort((a, b) => net(b) - net(a))[0]
  if (best) return { type: 'buy', index: g.offers.indexOf(best) }
  if (currentSpace(p) === 'Community' && !p.bonus && p.cash >= 900) return { type: 'give' }
  return { type: 'pass' }
}
