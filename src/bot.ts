import { dreams } from './dreams.ts'
import {
  availableCredit, creditCost, debtCost, diceChoices, disruptionCost, dreamPaid, dreamTotal, finances, gift, interest,
  loanStep, net, quitting, roundLoan, taxRate, yearMonths,
} from './economy.ts'
import { issuers, position } from './exchange.ts'
import { activeBid, dreamReady, saleQuote, transferable } from './game.ts'
import type { Game, Move, Player } from './game.ts'
import { currentSpace } from './landing.ts'
import { trading } from './world.ts'

// Quitting on a few dollars a month is possible, but slow.
const quitAbove = 250

function tradeOrder(g: Game, p: Player): Move {
  const security = g.featured!
  const q = g.quotes[security]
  const { units, cost } = position(p, security)
  if (units && (units * q.price >= cost * 1.4 || p.cash < 750 || p.credit > 0))
    return { type: 'trade', security, quantity: -units }
  const quantity = Math.floor(Math.min((p.cash - 1300) * 0.55, 9000) / q.price)
  // Only the player who drew the card may buy, and only below the middle of the range.
  if (g.active === g.roller && quantity > 0 && q.price * (q.split ? 2 : 1) / issuers[security].prices[2] < 0.87)
    return { type: 'trade', security, quantity }
  return { type: 'pass' }
}

// How much one more roll is worth, for a given number of dice.
const perRoll = (flow: number, dice: number) => flow * yearMonths * dice * 3.5 / 5

function manage(p: Player): Move | undefined {
  const { flow } = finances(p)
  const kept = (100 - taxRate) / 100
  const current = p.assets.findIndex((a) => a.name === p.runs)
  const wage = current < 0 ? 0 : p.assets[current].wage! * kept
  const options = p.assets.flatMap((a, index) => a.wage ? [{ index, flow: flow - wage + a.wage * kept }] : [])
  const best = options.sort((a, b) => b.flow - a.flow)[0]
  if (!best) return
  const alone = perRoll(best.flow, 1) > perRoll(flow - wage, 2)
  if (!alone) return p.runs ? { type: 'hire' } : undefined
  if (p.assets[best.index].name !== p.runs) return { type: 'run', index: best.index }
}

function worldMove(g: Game, p: Player): Move {
  const { flow } = finances(p)
  const { monthly } = dreams[p.dream]
  const left = dreamTotal(p) - dreamPaid(p)
  const yearly = flow * yearMonths
  const { price, ready } = dreamReady(g, p)
  // Grow first. Pay for the dream once the income is there, or once the whole of it is within reach.
  if (ready && (p.cash >= left || (flow > monthly * 1.3 && yearly * 2 > left) || p.cash - price > yearly * 3)) return { type: 'dream' }
  if (!g.roll) {
    if (flow < 0 && !p.assets.some((a) => a.wage) && p.cash < -yearly) return { type: 'return' }
    return manage(p) ?? { type: 'roll', dice: Math.max(...diceChoices(p)) }
  }
  if (g.exchange) return tradeOrder(g, p)
  if (g.choice) return !g.choice.monthly && p.cash > (g.choice.cost ?? 0) * 6 ? { type: 'agree' } : { type: 'pass' }
  const bid = activeBid(g)
  if (bid) {
    const { proceeds } = saleQuote(g, bid.index)
    // Sell only for more than three payouts of what it brings in.
    if (proceeds > Math.max(0, net(p.assets[bid.index]) * yearMonths * 3)) return { type: 'sell', index: bid.index }
  }
  const a = g.offers[0]
  if (a && a.price <= p.cash) {
    const worst = trading(g, a, -12).profit - interest(a) + (p.runs ? 0 : a.wage!)
    const reserve = Math.max(0, -worst - flow) * yearMonths
    const funding = p.funded > 0 && flow > monthly * 1.3
    if (!funding && net(a) * yearMonths > a.price * 0.3 && p.cash - a.price >= reserve) return { type: 'buy', index: 0 }
  }
  return { type: 'pass' }
}

export function botMove(g: Game): Move {
  const p = g.players[g.active]
  const f = finances(p)
  const a = g.offers[0]
  if (g.referral) {
    if (g.referral.counter) return { type: 'accept' }
    if (p.cash >= a.price + g.referral.fee && net(a) > g.referral.fee / 3)
      return { type: 'buy', index: 0 }
    if (p.cash >= a.price && g.referral.fee > 0 && net(a) > 0)
      return { type: 'revise', fee: Math.min(p.cash - a.price, Math.floor(g.referral.fee / 2)) }
    return { type: 'pass' }
  }
  if (p.cash < 0) {
    const loan = roundLoan(-p.cash)
    if (p.freeAt !== null && !p.assets.length) return { type: 'return' }
    const affordable = loan <= availableCredit(p) && f.flow > creditCost(loan)
    // A small bank loan can be repaid in steps. Store and card balances must be cleared in full.
    if (g.finance && !(affordable && creditCost(loan) <= debtCost(g.finance.debt, g.finance.cost)))
      return { type: 'finance' }
    if (affordable) return { type: 'borrow', amount: loan }
    if (!p.assets.length) return { type: 'restructure' }
    const index = p.assets.findIndex((item) => item.special === 'deposit' || net(item) <= 0)
    return { type: 'sell', index: Math.max(0, index) }
  }
  if (p.freeAt !== null) return worldMove(g, p)
  if (!g.roll) {
    if (quitting(p).ready && quitting(p).flow > quitAbove) return { type: 'quit' }
    const spare = Math.floor((p.cash - 1200) / loanStep) * loanStep
    if (p.credit && spare > 0) return { type: 'repay', debt: 'credit', amount: Math.min(p.credit, spare) }
    for (const debt of ['card', 'store', 'consumer'] as const)
      if (p[debt] && p[debt] + 1200 <= p.cash) return { type: 'repay', debt }
    return { type: 'roll', dice: Math.max(...diceChoices(p)) }
  }
  if (g.exchange) return tradeOrder(g, p)
  const space = currentSpace(g.players[g.roller])
  if (space === 'Deal' && !g.chosen)
    // With a few small investments in place, stop buying more and save or borrow for a big deal.
    return { type: 'draw', size: p.cash >= 6000 + (g.active % 3) * 1000 || (p.assets.length >= 3 && p.cash >= 3500) ? 'large' : 'small' }
  if (g.risk && p.disruption) {
    const { protection } = disruptionCost(p)
    if (protection > 0 && p.cash >= protection) return { type: 'protect' }
  }
  if (space === 'Charity' && !p.pass && p.cash >= gift(p) + 400) return { type: 'give' }
  const bid = activeBid(g)
  if (bid) {
    const { profit, proceeds } = saleQuote(g, bid.index)
    const income = net(p.assets[bid.index])
    if (proceeds > 0 && (profit > Math.max(0, 6 * income) || f.flow < 0))
      return { type: 'sell', index: bid.index }
  }
  // Land earns nothing until a builder calls, so only buy it with a few months of bills left over.
  if (a && a.price <= p.cash && (a.remaining || net(a) > 0 || (a.special === 'land' && p.cash - a.price > f.expenses)))
    return { type: 'buy', index: 0 }
  if (a && a.price > p.cash) {
    const loan = roundLoan(a.price - p.cash)
    if (!p.credit && loan <= availableCredit(p) && net(a) > creditCost(loan) * 2)
      return { type: 'borrow', amount: loan }
    if (transferable(g) && net(a) > 0) {
      const fee = net(a)
      const to = g.players.findIndex((other) => other !== p && !other.out &&
        other.freeAt === null && other.cash >= a.price + fee)
      if (to >= 0) return { type: 'refer', to, fee }
    }
  }
  return { type: 'pass' }
}
