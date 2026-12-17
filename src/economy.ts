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
  job('Architect', 5400, 950, 1800, 2100, 8000, 6000, 60000, 2000, 500, 270),
  job('Chef', 3600, 480, 1440, 1600, 2000, 3000, 32000, 1800, 1100, 210),
  job('Nurse', 4900, 820, 1520, 1700, 6000, 5000, 58000, 2300, 0, 260),
  job('Mechanic', 4100, 620, 1600, 2400, 0, 4500, 39000, 800, 1900, 240),
  job('Teacher', 3800, 540, 1530, 1850, 5000, 0, 41000, 1500, 400, 220),
  job('Physician', 9200, 2400, 2460, 1800, 24000, 13000, 134000, 3600, 1600, 470),
  job('Photographer', 3200, 390, 1520, 3100, 0, 2000, 0, 3000, 1800, 195),
  job('Engineer', 6300, 1360, 1900, 2150, 10000, 6000, 82000, 1300, 850, 300),
  job('Pilot', 7400, 1600, 2220, 2000, 15000, 7000, 98000, 2900, 1200, 395),
  job('Designer', 4400, 700, 1570, 1900, 4000, 3000, 52000, 2500, 600, 235),
  job('Attorney', 7800, 1800, 2250, 1750, 16000, 8000, 110000, 4100, 1000, 410),
  job('Florist', 3000, 320, 1350, 1850, 0, 1500, 27000, 1400, 1200, 185),
  job('Caretaker', 2450, 240, 1150, 1450, 0, 0, 23000, 1000, 600, 160),
  job('Office assistant', 3350, 390, 1420, 1550, 1500, 0, 32000, 1200, 1750, 200),
  job('Truck driver', 4250, 615, 1740, 2400, 0, 8500, 36000, 800, 1200, 275),
  job('Patrol officer', 5100, 870, 1590, 2100, 2500, 6000, 67000, 1600, 750, 285),
  job('Business manager', 5900, 1140, 1810, 2300, 5000, 6500, 76000, 2800, 2100, 325),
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
export const creditRate = 8
export const loanStep = 500
export const rates = {
  credit: creditRate, card: 6, store: 4, consumer: 3, education: loanRate, vehicle: loanRate, home: 1,
}
export const debtCost = (key: Debt, n: number) => Math.round(n * rates[key] / 100)
export const service = (principal: number) => Math.round(principal * loanRate / 100)
export const creditCost = (principal: number) => debtCost('credit', principal)
export const roundLoan = (short: number) => Math.ceil(short / loanStep) * loanStep
export const net = (a: Holding) => a.income - service(a.mortgage)
export const total = (rows: Record<string, number>) => Object.values(rows).reduce((sum, n) => sum + n, 0)
export const goal = 36000
export const ventureFee = 6500
export const rescueRate = 60
export const sponsorPrice = 45000
export const trustRoutes = 8

export function availableCredit(p: Player) {
  if (p.freeAt !== null || p.probation || p.out) return 0
  return Math.max(0, roundLoan(jobs[p.job].salary * 3) - p.credit)
}

export function accounts(p: Player): Accounts {
  const j = jobs[p.job]
  const working = p.freeAt === null && !p.layoff && !p.out
  const rows: Accounts = {
    income: { Salary: working ? j.salary : 0 },
    expenses: { Taxes: working ? j.tax : 0 },
    assets: { Cash: p.cash },
    liabilities: {},
  }
  if (p.freeAt === null) {
    rows.assets.Home = j.home
    rows.assets.Vehicle = j.vehicle
    rows.expenses['Living costs'] = j.living
    rows.expenses.Childcare = p.children * j.child
    for (const key of debtKeys) {
      rows.liabilities[debts[key]] = p[key]
      rows.expenses[`${debts[key]} interest`] = debtCost(key, p[key])
    }
  } else {
    rows.income['Harbor trust payout'] = p.freeAt
    if (p.trust) {
      rows.assets['Assets in trust'] = total(p.trust.assets) - p.trust.assets.Cash
      rows.liabilities['Trust debts'] = total(p.trust.liabilities)
    }
  }
  const add = (side: keyof Accounts, label: string, amount: number) => {
    rows[side][label] = (rows[side][label] ?? 0) + amount
  }
  for (const a of p.assets) {
    const source = a.special === 'deposit' ? 'interest' : a.kind === 'Property' ? 'rent'
      : a.kind === 'Shares' ? 'dividend' : 'payout'
    add('income', `${a.name} ${source}`, a.income)
    add('assets', a.name, a.price + a.mortgage)
    if (a.mortgage) {
      add('expenses', `${a.name} interest`, service(a.mortgage))
      add('liabilities', `${a.name} ${a.kind === 'Business' ? 'business loan' : 'mortgage'}`, a.mortgage)
    }
  }
  if (p.contract) add('assets', 'Market contract', p.contract.cost)
  return rows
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
  return { income, expenses, flow, mortgages, assets, liabilities, worth: assets - liabilities,
    passive: income - service(mortgages), base }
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

export function milestones(p: Player) {
  const f = finances(p)
  const covered = f.income > f.expenses
  return {
    covered,
    ready: p.freeAt === null && covered && !p.layoff && !p.contract && !p.out && !p.probation && p.cash >= 0,
    // The cooperative finances eight routes, each earning the net rate of the original portfolio.
    distribution: trustRoutes * (f.passive - creditCost(p.credit)),
  }
}

export function gift(p: Player) {
  return p.freeAt !== null ? 28000 : Math.ceil(total(accounts(p).income) / 12)
}

export function diceChoices(p: Player) {
  if (p.freeAt !== null) return p.pass ? [1, 2, 3] : [2]
  return p.pass ? [1, 2] : [1]
}

export function disruptionCost(p: Player) {
  const affected = p.assets.filter((a) => a.kind === p.disruption && a.special !== 'deposit')
  const loss = Math.round(affected.reduce((sum, a) => sum + a.income, 0) / 2)
  return { loss, protection: Math.ceil(loss / 2) }
}

export function recovery(p: Player): Player {
  // Home and education debt survive the workout. A second failed plan retires the seat.
  const restored = { ...p, cash: 0, credit: 0, pass: 0, layoff: 0, skip: 2, probation: 2,
    disruption: undefined, workouts: p.workouts + 1 }
  for (const key of ['card', 'store', 'consumer', 'vehicle'] as const)
    restored[key] = Math.floor(p[key] / 2)
  restored.out = restored.workouts > 1 && finances(restored).flow <= 0
  // Two missed turns are paid work at the port, not another loan against next payday.
  if (!restored.out) restored.cash = jobs[p.job].living * 2
  return restored
}

export function shiftPay(p: Player) {
  return Math.max(1500, Math.round(jobs[p.job].salary * 0.4))
}

export function canShift(p: Player, rolled: boolean) {
  if (p.shiftWait || p.freeAt !== null || p.out) return false
  return p.cash < 0 || (!rolled && p.cash < jobs[p.job].living && finances(p).flow < 600)
}
