import {
  availableCredit, creditCost, debtCost, disruptionCost, finances, gift, goal, loanStep, milestones, net, roundLoan,
} from './economy.ts'
import { issuers, position } from './exchange.ts'
import { activeBid, dreamPrice, saleQuote, transferable } from './game.ts'
import type { Game, Move, Player } from './game.ts'
import { currentSpace, dreamPort, harbor } from './landing.ts'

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

function clubMove(g: Game, p: Player): Move {
  const target = dreamPort(p.dream)
  const price = dreamPrice(g, p.dream)
  if (!g.roll) {
    const distance = (target - p.position + harbor.spaces.length) % harbor.spaces.length
    const dice = p.pass ? (p.cash >= price && distance > 0 && distance <= 5 ? 1 : 3) : 2
    return { type: 'roll', dice }
  }
  if (target === p.position && p.cash >= price) return { type: 'dream', index: p.dream }
  if (currentSpace(p) === 'Charity' && !p.pass && p.cash >= gift(p)) return { type: 'give' }
  const f = finances(p)
  const a = g.offers[0]
  if (a && a.price <= p.cash && (f.flow + net(a) >= p.freeAt! + goal ||
    p.cash - a.price >= price || p.cash < price - f.flow || !p.assets.length))
    return { type: 'buy', index: 0 }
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
    const affordable = loan <= availableCredit(p) && f.flow > creditCost(loan)
    // A small bank loan can be repaid in steps. Store and card balances must be cleared in full.
    if (g.finance && !(affordable && creditCost(loan) <= debtCost(g.finance.debt, g.finance.cost)))
      return { type: 'finance' }
    if (affordable) return { type: 'borrow', amount: loan }
    if (!p.assets.length) return { type: 'restructure' }
    const index = p.assets.findIndex((item) => item.special === 'deposit' || net(item) <= 0)
    return { type: 'sell', index: Math.max(0, index) }
  }
  if (p.freeAt !== null) return clubMove(g, p)
  if (!g.roll) {
    if (milestones(p).ready) return { type: 'enter' }
    const spare = Math.floor((p.cash - 1200) / loanStep) * loanStep
    if (p.credit && spare > 0) return { type: 'repay', debt: 'credit', amount: Math.min(p.credit, spare) }
    for (const debt of ['card', 'store', 'consumer'] as const)
      if (p[debt] && p[debt] + 1200 <= p.cash) return { type: 'repay', debt }
    return { type: 'roll', dice: p.pass ? 2 : 1 }
  }
  if (g.exchange) return tradeOrder(g, p)
  const space = currentSpace(g.players[g.roller])
  if (space === 'Deal' && !g.chosen)
    // With a few small investments in place, stop buying more and save or borrow for a big deal.
    return { type: 'draw', size: p.cash >= 6000 + (g.active % 3) * 1000 || (p.assets.length >= 3 && p.cash >= 3500) ? 'large' : 'small' }
  if (g.risk && p.disruption && disruptionCost(p).loss && p.cash >= disruptionCost(p).protection)
    return { type: 'protect' }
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
