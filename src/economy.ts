import { dreams, stages } from './dreams.ts'
import type { Accounts, Player } from './game.ts'
import type { Holding } from './listings.ts'

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
export const money = (n: number) => dollars.format(n || 0)

function job(
  name: string,
  salary: number,
  tax: number,
  living: number,
  savings: number,
  education: number,
  vehicle: number,
  home: number,
  card: number,
  store: number,
  child: number,
) {
  return { name, salary, tax, living, savings, education, vehicle, home, card, store, child }
}

export const jobs = [
  job('Architect', 5400, 950, 1800, 2100, 8000, 6000, 60000, 2000, 500, 205),
  job('Chef', 3600, 480, 1440, 1600, 2000, 3000, 32000, 1800, 1100, 160),
  job('Nurse', 4900, 820, 1520, 1700, 6000, 5000, 58000, 2300, 0, 195),
  job('Mechanic', 4100, 620, 1600, 2400, 0, 4500, 39000, 800, 1900, 180),
  job('Teacher', 3800, 540, 1530, 1850, 5000, 0, 41000, 1500, 400, 165),
  job('Physician', 9200, 2400, 2460, 1800, 24000, 13000, 134000, 3600, 1600, 355),
  job('Photographer', 3200, 390, 1520, 3100, 0, 2000, 0, 3000, 1800, 145),
  job('Engineer', 6300, 1360, 1900, 2150, 10000, 6000, 82000, 1300, 850, 225),
  job('Pilot', 7400, 1600, 2220, 2000, 15000, 7000, 98000, 2900, 1200, 295),
  job('Designer', 4400, 700, 1570, 1900, 4000, 3000, 52000, 2500, 600, 175),
  job('Attorney', 7800, 1800, 2250, 1750, 16000, 8000, 110000, 4100, 1000, 310),
  job('Florist', 3000, 320, 1350, 1850, 0, 1500, 27000, 1400, 1200, 140),
  job('Caretaker', 2450, 240, 1150, 1450, 0, 0, 23000, 1000, 600, 120),
  job('Office assistant', 3350, 390, 1420, 1550, 1500, 0, 32000, 1200, 1750, 150),
  job('Truck driver', 4250, 615, 1740, 2400, 0, 8500, 36000, 800, 1200, 205),
  job('Patrol officer', 5100, 870, 1590, 2100, 2500, 6000, 67000, 1600, 750, 215),
  job('Business manager', 5900, 1140, 1810, 2300, 5000, 6500, 76000, 2800, 2100, 245),
]

export const debts = {
  credit: 'Bank credit',
  card: 'Credit card',
  store: 'Store credit',
  consumer: 'Consumer loan',
  education: 'Student loan',
  vehicle: 'Vehicle loan',
  home: 'Home mortgage',
}
export type Debt = keyof typeof debts
export const debtKeys = Object.keys(debts) as Debt[]
export const loanRate = 2
export const creditRate = 10
export const loanStep = 1000
export const rates = {
  credit: creditRate, card: 6, store: 4, consumer: 3, education: loanRate, vehicle: loanRate, home: 1,
}
export const debtCost = (key: Debt, n: number) => Math.round(n * rates[key] / 100)
export const interest = (a: Holding) => Math.round(a.mortgage * (a.rate ?? loanRate) / 100)
export const creditCost = (principal: number) => debtCost('credit', principal)
export const roundLoan = (short: number) => Math.ceil(short / loanStep) * loanStep
export const repayableCredit = ({ cash, credit }: Pick<Player, 'cash' | 'credit'>) =>
  Math.min(credit, Math.floor(Math.max(0, cash) / loanStep) * loanStep)
export const net = (a: Holding) => a.income - interest(a)
export const total = (rows: Record<string, number>) => Object.values(rows).reduce((sum, n) => sum + n, 0)
export const rescueRate = 50
// Outside the Matrix there is no payroll tax. Profits are taxed instead, and money arrives twelve months at a time.
export const taxRate = 10
export const yearMonths = 12
export const payMonths = (p: Player) => p.freeAt === null ? 1 : yearMonths

export function availableCredit(p: Player) {
  if (p.freeAt !== null || p.out) return 0
  return Math.max(0, Math.floor((jobs[p.job].salary * 3 - p.credit) / loanStep) * loanStep)
}

export function accounts(p: Player): Accounts {
  const j = jobs[p.job]
  const working = p.freeAt === null && !p.out
  const rows: Accounts = {
    income: { Salary: working ? j.salary : 0 },
    expenses: { Taxes: working ? j.tax : 0 },
    assets: { Cash: p.cash },
    liabilities: {},
  }
  // The home and the car are not assets: they pay nothing. Only their loans are listed.
  rows.expenses['Living costs'] = j.living + (p.extra ?? 0)
  rows.expenses.Childcare = p.children * j.child
  for (const key of debtKeys) {
    rows.liabilities[debts[key]] = p[key]
    rows.expenses[`${debts[key]} interest`] = debtCost(key, p[key])
  }
  if (p.funded === stages) rows.expenses[dreams[p.dream].name] = dreams[p.dream].monthly
  const add = (side: keyof Accounts, label: string, amount: number) => {
    rows[side][label] = (rows[side][label] ?? 0) + amount
  }
  for (const a of p.assets) {
    const source = a.special === 'deposit' ? 'interest' : a.kind === 'Property' ? 'rent'
      : a.kind === 'Shares' ? 'dividend' : a.sector ? 'profit' : 'payout'
    add('income', `${a.name} ${source}`, a.income)
    add('assets', a.name, a.price + a.mortgage)
    if (a.mortgage) {
      add('expenses', `${a.name} interest`, interest(a))
      add('liabilities', `${a.name} ${a.kind === 'Business' ? 'business loan' : 'mortgage'}`, a.mortgage)
    }
  }
  if (p.contract) add('assets', 'Market contract', p.contract.cost)
  if (p.freeAt !== null) rows.expenses.Taxes = Math.round(Math.max(0, p.assets.reduce((sum, a) => sum + net(a), 0)) * taxRate / 100)
  return rows
}

export function finances(p: Player) {
  const rows = accounts(p)
  const income = total(rows.income) - rows.income.Salary
  const mortgages = p.assets.reduce((sum, a) => sum + a.mortgage, 0)
  const expenses = total(rows.expenses)
  const flow = total(rows.income) - expenses
  const assets = total(rows.assets)
  const liabilities = total(rows.liabilities)
  return { income, expenses, flow, mortgages, assets, liabilities, worth: assets - liabilities,
    passive: p.assets.reduce((sum, a) => sum + net(a), 0) }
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

// One question decides when you can leave: what would each month look like without the job?
export function quitting(p: Player) {
  const after = finances({ ...p, freeAt: p.freeAt ?? 0 })
  const bills = after.income - after.flow
  const covered = after.flow > 0
  return {
    ...after, bills, covered,
    share: Math.max(0, Math.min(1, after.income / bills)),
    ready: p.freeAt === null && covered && !p.credit && !p.contract && !p.out && p.cash >= 0,
  }
}

export const dreamStage = (p: Player) => {
  const { price } = dreams[p.dream]
  const total = p.quick ? price / 2 : price
  const each = Math.round(total / stages / 1000) * 1000
  return p.funded === stages - 1 ? total - each * (stages - 1) : each
}
export const dreamTotal = (p: Player) => dreams[p.dream].price / (p.quick ? 2 : 1)
export const dreamPaid = (p: Player) => p.funded === stages ? dreamTotal(p) : p.funded * dreamStage({ ...p, funded: 0 })

// How many payouts the rest of the dream takes if nothing about your income changes.
export function dreamPayouts(p: Player, flow: number) {
  const need = Math.max(0, dreamTotal(p) - dreamPaid(p) - p.cash)
  if (!need) return 0
  return flow > 0 ? Math.ceil(need / (flow * yearMonths)) : Infinity
}
// In simulated games, quitting further away than this made the whole game longer.
export const farPayouts = 25

export function gift(p: Player) {
  return Math.ceil(total(accounts(p).income) / 10)
}

export function diceChoices(p: Player) {
  // A job costs you a die. So does running a business yourself.
  const usual = p.freeAt === null ? (p.quick ? 2 : 1) : p.runs ? 1 : 2
  return p.pass ? Array.from({ length: usual + 1 }, (_, i) => i + 1) : [usual]
}

export function disruptionCost(p: Player) {
  const affected = p.assets.filter((a) => a.kind === p.disruption && a.special !== 'deposit' && a.income > 0)
  const loss = Math.round(affected.reduce((sum, a) => sum + a.income, 0) / 2)
  return { loss, protection: Math.ceil(loss / 2) }
}

export function recovery(p: Player): Player {
  // Home and education debt survive. The unpaid balance is written off with half of the rest.
  const restored = { ...p, cash: 0, pass: 0, skip: 3, disruption: undefined }
  for (const key of ['card', 'store', 'consumer', 'vehicle'] as const)
    restored[key] = Math.floor(p[key] / 2)
  // Keep the bank loan repayable in whole steps.
  restored.credit = Math.floor(p.credit / 2 / loanStep) * loanStep
  restored.out = finances(restored).flow <= 0
  return restored
}
