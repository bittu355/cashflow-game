import { availableCredit, creditCost, finances, net, roundLoan } from './economy.ts'
import type { Accounts, Game, Move, Player } from './game.ts'
import type { Holding } from './listings.ts'

export function regularOffer(g: Game) {
  const a = g.offers[0]
  return !!(g.chosen && a && !a.special && !a.trial && !a.remaining && a.kind !== 'Shares'
    && g.players[g.roller].freeAt === null)
}

export function balance(p: Player) {
  const { flow, worth, income, expenses, liabilities } = finances(p)
  return { cash: p.cash, credit: p.credit, flow, worth, income, expenses, liabilities }
}

export function funding(asset: Holding, available: number, limit: number, fee: number, requestedLoan?: number) {
  const shortfall = Math.max(0, asset.price + fee - available)
  const loan = requestedLoan ?? roundLoan(shortfall)
  const canFinance = loan > 0 && loan === roundLoan(loan) && loan <= limit
  const used = canFinance ? loan : 0
  return {
    shortfall, loan, canFinance,
    cash: available + used - asset.price - fee,
    increase: net(asset) - creditCost(used),
  }
}

export type Balance = ReturnType<typeof balance>
export type DealSide = { seat: number; before: Balance; entries: Accounts }
export type OpenDeal = { id: number; sides: DealSide[] }
export type Decision = {
  id: number
  asset: Holding
  buyer: number
  fee: number
  declinedTerms?: { fee: number; limit: number }
  outcome: 'bought' | 'passed' | 'declined' | 'timeout'
  sides: (DealSide & { after: Balance })[]
}

export function openingSide(player: Player, seat: number): DealSide {
  return { seat, before: balance(player), entries: { income: {}, expenses: {}, assets: {}, liabilities: {} } }
}

// Keep the net postings, not a copy of the player or an unbounded list of bank visits.
export function combinedEntries(previous: Accounts | undefined, next: Accounts) {
  if (!previous) return next
  const result = structuredClone(previous)
  for (const side of Object.keys(next) as (keyof Accounts)[]) {
    for (const [label, delta] of Object.entries(next[side])) {
      const sum = (result[side][label] ?? 0) + delta
      if (sum) result[side][label] = sum
      else delete result[side][label]
    }
  }
  return result
}

export function emptyReport() {
  return { bought: 0, passed: 0, borrowed: 0, lowReserve: 0, negative: 0, fees: 0,
    sales: 0, losses: 0, gain: 0 }
}

export type Report = ReturnType<typeof emptyReport>

export function recordSale(report: Report | undefined, profit: number) {
  if (!report) return
  report.sales++
  if (profit < 0) report.losses++
  report.gain += profit
}

export function resolveDeal(g: Game, action: Move['type'] | 'timeout'): Decision | undefined {
  if (!g.deal) return
  const { id, sides } = g.deal
  const buyer = g.referral?.to ?? g.roller
  const bought = action === 'buy' || action === 'accept'
  const fee = bought ? g.referral?.fee ?? 0 : 0
  const result: Decision = {
    id, asset: g.offers[0], buyer, fee,
    declinedTerms: action === 'pass' ? { fee: g.referral?.fee ?? 0, limit: availableCredit(g.players[buyer]) } : undefined,
    outcome: bought ? 'bought' : action === 'timeout' ? 'timeout' : g.referral ? 'declined' : 'passed',
    sides: sides.map(side => ({ ...side, after: balance(g.players[side.seat]) })),
  }
  for (const { seat, before, after } of result.sides) {
    const report = g.reports?.[seat]
    if (!report) continue
    if (!bought) {
      if (action === 'pass' && g.active === seat) report.passed++
    } else if (seat !== buyer) {
      report.fees += fee
    } else {
      report.bought++
      if (after.credit > before.credit) report.borrowed++
      if (after.cash < after.expenses) report.lowReserve++
      if (after.flow < before.flow) report.negative++
    }
  }
  delete g.deal
  return result
}
