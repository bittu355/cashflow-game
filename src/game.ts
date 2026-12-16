import { z } from 'zod'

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
  { name: 'Sail around the world', price: 24000 },
  { name: 'Restore the lighthouse', price: 28000 },
  { name: 'Open a music school', price: 20000 },
  { name: 'Create a marine sanctuary', price: 32000 },
  { name: 'Build a hillside retreat', price: 26000 },
  { name: 'Fund a scholarship', price: 18000 },
  { name: 'Launch a film festival', price: 22000 },
  { name: 'Rewild the riverbank', price: 30000 },
]

function asset(
  name: string,
  kind: 'Property' | 'Business' | 'Shares',
  price: number,
  income: number,
  mortgage = 0,
) {
  return { name, kind, price, income, mortgage }
}
const small = [
  asset('Pier lockers', 'Business', 1200, 120),
  asset('Harbor index fund', 'Shares', 800, 55),
  asset('Solar cooperative', 'Shares', 1600, 140),
  asset('Kayak rentals', 'Business', 2200, 230),
  asset('Ferry dividends', 'Shares', 1100, 85),
  asset('Garden flat', 'Property', 2700, 430, 5000),
  asset('Photo booth', 'Business', 1800, 180),
  asset('Parking spaces', 'Property', 2400, 350, 3000),
]
const large = [
  asset('Market hall', 'Property', 6400, 1200, 16000),
  asset('Old town duplex', 'Property', 4800, 900, 12000),
  asset('Coffee roastery', 'Business', 5200, 630),
  asset('Tidal energy trust', 'Shares', 3800, 340),
  asset('Waterfront loft', 'Property', 5500, 1060, 15000),
  asset('Bike share network', 'Business', 7600, 980),
  asset('Fish market stalls', 'Property', 4100, 740, 9000),
  asset('Harbor ferry line', 'Business', 9200, 1220),
]
const venture = [
  asset('Offshore wind farm', 'Business', 11500, 1600),
  asset('Clifftop lodge', 'Property', 12500, 2300, 20000),
  asset('City tram trust', 'Shares', 8500, 900),
  asset('Shipyard studios', 'Property', 9800, 1720, 14000),
]
const events = [
  { name: 'Repair the roof', delta: -850 },
  { name: 'Weekend commission', delta: 650 },
  { name: 'Unexpected dental bill', delta: -480 },
  { name: 'Storm damage', delta: -1050 },
  { name: 'Festival bonus', delta: 750 },
  { name: 'Replace your phone', delta: -390 },
  { name: 'Royalty cheque', delta: 520 },
  { name: 'Unpaid leave', delta: -1500 },
]
export const route = [
  'Payday',
  'Deal',
  'Life',
  'Deal',
  'Market',
  'Payday',
  'Deal',
  'Community',
  'Deal',
  'Life',
  'Payday',
  'Market',
  'Deal',
  'Family',
  'Deal',
  'Payday',
  'Life',
  'Deal',
  'Community',
  'Deal',
] as const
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
export type Holding = ReturnType<typeof asset>
export type Accounts = Record<'income' | 'expenses' | 'assets' | 'liabilities', Record<string, number>>
export type StatementChange = {
  turn: number
  title: string
  action: Move['type']
  entries: Accounts
  cash: number
  flow: number
  worth: number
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
  lastChange?: StatementChange
}
export type Game = {
  players: Player[]
  active: number
  turn: number
  roll: number
  offers: Holding[]
  news: string
  receipt?: {
    opening: number
    paydays: number
    flow: number
    bonus: number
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
  z.object({ type: z.enum(['roll', 'pass', 'give', 'dream', 'restructure']) }),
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
export const goal = 3000
export const childCost = 240
export function accounts(p: Player): Accounts {
  const j = jobs[p.job]
  const rows: Accounts = {
    income: { Salary: j.salary },
    expenses: { Taxes: j.tax, 'Living costs': j.living, Childcare: p.children * childCost },
    assets: { Cash: p.cash },
    liabilities: {},
  }
  for (const key of Object.keys(debts) as (keyof typeof debts)[]) {
    rows.liabilities[debts[key]] = p[key]
    rows.expenses[`${debts[key]} interest`] = key === 'credit' ? creditCost(p[key]) : service(p[key])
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
export function saleRate(g: Game) {
  return g.market + (g.roll && route[g.players[g.active].position] === 'Market' ? 25 : 0)
}
export function salePrice(g: Game, a: Holding) {
  return Math.round((a.price * saleRate(g)) / 100)
}
function requireMove(ok: unknown, message = 'That move is not available.'): asserts ok {
  if (!ok) throw Error(message)
}
export function play(state: Game, move: Move | { type: 'timeout' }, rng: Random = random): Game {
  requireMove(state.winner === null, 'This game has finished.')
  const g = structuredClone(state)
  const p = g.players[g.active]
  const space = route[p.position]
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
  switch (move.type) {
    case 'roll': {
      requireMove(!g.roll && p.cash >= 0)
      g.roll = 1 + rng(6)
      const paydays = Math.floor(((p.position % 5) + g.roll) / 5)
      p.position = (p.position + g.roll) % route.length
      const landed = route[p.position]
      const pick = <T>(list: T[]) => list[rng(list.length)]
      const messages = [`Rolled ${g.roll}.`]
      // Freeze the roll before any same-turn trades change the player's statement.
      const receipt: NonNullable<Game['receipt']> = {
        opening: p.cash,
        paydays,
        flow: finances(p).flow,
        bonus: Math.min(p.bonus, paydays) * 500,
        childAdded: false,
        closing: p.cash,
      }
      if (paydays) {
        const pay = paydays * receipt.flow + receipt.bonus
        p.bonus = Math.max(0, p.bonus - paydays)
        p.cash += pay
        messages.push(`Payday ${money(pay)}.`)
      }
      if (landed === 'Deal' || landed === 'Payday') {
        g.offers = [pick(small), pick(large)]
        if (p.freeAt !== null) g.offers.push(pick(venture))
      } else if (landed === 'Life') {
        const event = pick(events)
        receipt.event = event
        p.cash += event.delta
        messages.push(`${event.name}: ${money(event.delta)}.`)
      } else if (landed === 'Family' && p.children < 3) {
        p.children++
        receipt.childAdded = true
        messages.push('Family grows! Expenses rise $240/month.')
      } else if (landed === 'Market') {
        messages.push('Buyers offer a 25-point premium this turn.')
      }
      g.news = messages.join(' ')
      receipt.closing = p.cash
      g.receipt = receipt
      title = [paydays ? 'Payday' : '', receipt.event?.name, receipt.childAdded ? 'New child' : '']
        .filter(Boolean)
        .join(' + ')
      log(g.news)
      break
    }
    case 'buy': {
      const a = g.offers[move.index]
      requireMove(g.roll && a)
      charge(a.price)
      p.assets.push(a)
      title = `Bought ${a.name}`
      log(`Bought ${a.name} for ${money(a.price)}. +${money(net(a))}/month.`)
      end = true
      break
    }
    case 'sell': {
      const a = p.assets[move.index]
      requireMove(a)
      const proceeds = salePrice(g, a)
      p.assets.splice(move.index, 1)
      p.cash += proceeds
      title = `Sold ${a.name}`
      log(`Sold ${a.name} for ${money(proceeds)} net.`)
      break
    }
    case 'borrow':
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
      requireMove(p.freeAt !== null)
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
      p.freeAt = null
      p.bonus = 0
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
    }
  }
  const { passive, base } = finances(p)
  if (passive < base && p.freeAt !== null) {
    p.freeAt = null
    log('Income no longer covers expenses. Back to the Rat Race.')
  }
  if (p.freeAt === null && passive >= base) {
    p.freeAt = passive
    log('Reached financial freedom! Welcome to the Harbor Club.')
  }
  if (p.freeAt !== null && passive >= p.freeAt + goal && g.winner === null)
    win('Added $3,000 in monthly income after reaching freedom.')
  if (end && g.winner === null) {
    g.turn++
    g.active = (g.active + 1) % g.players.length
    g.offers = []
    g.news = ''
    delete g.receipt
    g.roll = 0
    if ((g.turn - 1) % (4 * g.players.length) === 0) {
      g.market = [75, 90, 100, 115, 135][rng(5)]
      g.log.unshift(`Market update: buyers now offer ${g.market}% of the cash you invested.`)
    }
  }
  return g
}

export function botMove(g: Game): Move {
  const p = g.players[g.active]
  if (p.cash < 0) return p.assets.length ? { type: 'sell', index: 0 } : { type: 'restructure' }
  if (p.freeAt !== null && p.cash >= dreams[p.dream].price) return { type: 'dream' }
  if (!g.roll) return { type: 'roll' }
  const best = g.offers.filter((a) => a.price <= p.cash).sort((a, b) => net(b) - net(a))[0]
  if (best) return { type: 'buy', index: g.offers.indexOf(best) }
  if (route[p.position] === 'Community' && !p.bonus && p.cash >= 900) return { type: 'give' }
  return { type: 'pass' }
}
