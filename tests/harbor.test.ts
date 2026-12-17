import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accounts,
  activeBid,
  canSell,
  createGame,
  disruptionCost,
  dreamPrice,
  finances,
  milestones,
  play,
  saleQuote,
} from '../src/game.ts'
import { salePreview } from '../src/investments.ts'
import { currentSpace, harbor, ownerOf, track } from '../src/landing.ts'
import { concessions, developments, large, small, ventures } from '../src/listings.ts'

const kit = { name: 'Kit', job: 0, dream: 0 }
const first = () => 0
const rent = {
  name: 'Garden flat',
  kind: 'Property' as const,
  price: 2700,
  mortgage: 5000,
  income: 4200,
}
function covered() {
  const g = createGame([kit])
  g.players[0].assets = [rent]
  g.players[0].position = 4
  return g
}

test('entry is a choice before rolling, requires more than break-even and transfers the old accounts once', () => {
  const g = play(covered(), { type: 'borrow', amount: 500 })
  const before = g.players[0]
  before.assets = [{ ...rent, income: finances(before).expenses }]
  assert.equal(milestones(before).covered, false)
  assert.throws(() => play(g, { type: 'enter' }))
  before.assets = [rent]
  assert.ok(milestones(before).ready)
  assert.throws(() => play(play(g, { type: 'roll' }, first), { type: 'enter' }))
  const next = play(g, { type: 'enter' })
  const p = next.players[0]
  assert.equal(p.freeAt, 32480)
  assert.equal(p.cash, before.cash + 32480)
  assert.deepEqual(p.trust, accounts(before))
  assert.equal(finances(p).worth, finances(before).worth + 32480)
  assert.equal(finances(p).flow, 32480)
  assert.equal(p.position, 0)
  assert.equal(p.lastChange?.transition, 'entered')
  assert.equal(track(p), harbor)
  assert.equal(accounts(p).income.Salary, 0)
  assert.equal(accounts(p).expenses.Taxes, 0)
  assert.throws(() => play(next, { type: 'enter' }))
  assert.throws(() => play(next, { type: 'borrow', amount: 500 }))
  assert.throws(() => play(next, { type: 'repay', debt: 'credit' }))
  assert.throws(() => play(next, { type: 'sell', index: 0 }))
  assert.throws(() => play(next, { type: 'roll', dice: 1 }))
})

test('crossing two paydays handles a disruption only once and protection cannot be charged twice', () => {
  const g = covered()
  const p = g.players[0]
  p.position = 8
  p.pass = 2
  const risk = play(g, { type: 'roll' }, first)
  assert.equal(risk.players[0].disruption, 'Property')
  assert.deepEqual(disruptionCost(risk.players[0]), { loss: 2100, protection: 1050 })
  const protectedGame = play(risk, { type: 'protect' })
  assert.equal(protectedGame.players[0].cash, p.cash - 1050)
  assert.equal(protectedGame.players[0].disruption, undefined)
  assert.throws(() => play(protectedGame, { type: 'protect' }))
  const wait = play(risk, { type: 'pass' })
  const lucky = play(wait, { type: 'roll', dice: 2 }, (n) => n - 1)
  assert.equal(lucky.receipt?.loss, 0)
  const next = play(wait, { type: 'roll', dice: 2 }, (n) => (n === 2 ? 0 : n - 1))
  assert.equal(next.receipt?.loss, 2100)
  assert.equal(next.receipt?.paydays, 2)
  assert.equal(next.players[0].cash, p.cash + 2 * finances(p).flow - 2100)
  assert.equal(next.players[0].disruption, undefined)
  assert.equal(play(protectedGame, { type: 'roll', dice: 2 }, (n) => n - 1).receipt?.loss, undefined)
})

test('a buyer targets matching lots only; a failed negotiation closes the window', () => {
  const g = createGame([kit])
  g.players[0].assets = [small[1], small[5], small[5], small[7]]
  g.players[0].position = 5
  const market = play(g, { type: 'roll' }, first)
  assert.equal(currentSpace(market.players[0]), 'Buyer')
  assert.equal(market.bid?.index, 1)
  assert.equal(saleQuote(market, 2).premium, 6)
  assert.equal(canSell(market, 3), false)
  const adjusted = play(market, { type: 'sell', index: 0 })
  assert.equal(adjusted.bid?.index, 0)
  const refused = play(adjusted, { type: 'counter' }, () => 1)
  assert.equal(refused.bid?.status, 'withdrawn')
  assert.throws(() => play(refused, { type: 'sell', index: 1 }))
  assert.throws(() => play(refused, { type: 'counter' }))
  const raised = play(adjusted, { type: 'counter' }, first)
  assert.equal(raised.bid?.status, 'raised')
  assert.throws(() => play(raised, { type: 'counter' }))
  const preview = salePreview(raised, 1)
  assert.equal(preview.offer, 8778)
  assert.equal(preview.fee, 176)
  assert.equal(preview.proceeds, 3602)
  assert.equal(preview.profit, 902)
  const sold = play(raised, { type: 'sell', index: 1 })
  assert.deepEqual(finances(sold.players[0]), preview.after)
  assert.equal(activeBid(sold)?.index, 0)
  assert.equal(play(sold, { type: 'sell', index: 0 }).bid?.status, 'sold')
  assert.match(sold.players[0].lastChange?.closing ?? '', /tomatoes/)
  assert.equal(play(market, { type: 'pass' }).bid, undefined)
  assert.equal(play(market, { type: 'timeout' }).story, undefined)
})

test('matching owners negotiate independently even if the roller owns nothing', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }, { ...kit, name: 'Jo' }], 0, first)
  g.players[0].position = 5
  g.players[1].assets = [small[5]]
  g.players[2].assets = [small[5], small[7]]
  const roll = play(g, { type: 'roll' }, first)
  assert.equal(activeBid(roll), undefined)
  assert.deepEqual(roll.queue, [1, 2])
  const firstBid = play(roll, { type: 'pass' })
  const refused = play(firstBid, { type: 'counter' }, () => 1)
  const second = play(refused, { type: 'pass' })
  assert.equal(second.active, 2)
  assert.equal(activeBid(second)?.premium, 6)
  const sold = play(second, { type: 'sell', index: 0 })
  assert.throws(() => play(sold, { type: 'sell', index: 0 }))
  const next = play(sold, { type: 'pass' })
  assert.deepEqual([next.turn, next.active, next.roller], [2, 1, 1])
  assert.equal(next.players[1].assets.length, 1)
  assert.equal(next.players[2].assets[0].name, 'Parking spaces')
})

test('a downturn can put a property underwater, but an emergency handback still releases cash', () => {
  const g = createGame([kit])
  g.market = 122
  g.players[0].cash = 11000
  g.decks.large = [12]
  const deal = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
  const bought = play(deal, { type: 'buy', index: 0 })
  assert.equal(saleQuote(bought, 0).marketValue, 53000)
  bought.market = 78
  const low = play(bought, { type: 'roll' }, n => n === 6 ? 4 : 0)
  assert.ok(saleQuote(low, 0).proceeds < 0)
  assert.throws(() => play(low, { type: 'sell', index: 0 }))
  assert.equal(low.players[0].assets.length, 1)
  low.players[0].cash = -500
  const surrendered = play(low, { type: 'sell', index: 0 })
  assert.equal(surrendered.players[0].cash, 6100)
  assert.equal(surrendered.players[0].assets.length, 0)
  assert.equal(finances(surrendered.players[0]).mortgages, 0)
})

test('a low buyer offer cannot displace a better emergency handback after a negative payday', () => {
  const g = createGame([kit])
  g.market = 89
  Object.assign(g.players[0], {
    position: 19, pass: 1, children: 3, credit: 16000, store: 1500, consumer: 5800, cash: 0,
    assets: [{ ...large[0], boughtAt: 122 }],
  })
  const dice = [2, 3]
  const roll = play(g, { type: 'roll', dice: 2 }, () => dice.shift() ?? 0)
  assert.equal(roll.players[0].cash, -164)
  assert.equal(roll.bid?.target, 'Market hall')
  const preview = salePreview(roll, 0)
  assert.equal(preview.proceeds, 3840)
  assert.equal(preview.premium, 0)
  const sold = play(roll, { type: 'sell', index: 0 })
  assert.equal(sold.players[0].cash, 3676)
  assert.equal(sold.players[0].lastChange?.worth, -2560)
  assert.deepEqual(finances(sold.players[0]), preview.after)
  const solvent = play(roll, { type: 'borrow', amount: 500 })
  assert.equal(saleQuote(solvent, 0).proceeds, 975)
})

test('both circuits have a repeatable story for every landing and pay on the correct spaces', () => {
  for (const club of [false, true]) {
    const g = covered()
    const p = g.players[0]
    if (club) Object.assign(p, { freeAt: 35000, pass: 1, assets: [] })
    const board = track(p)
    const sites = new Set<string>()
    for (let i = 0; i < board.spaces.length; i++) {
      p.position = i
      const move = { type: 'roll', dice: 1 } as const
      const rolled = play(g, move, first)
      const index = (i + 1) % board.spaces.length
      const space = board.spaces[index]
      assert.equal(rolled.players[0].position, index)
      assert.ok(rolled.story?.title && rolled.story?.text, space)
      assert.deepEqual(rolled.story, play(g, move, first).story)
      assert.equal(rolled.receipt?.paydays, Number(space === 'Payday' || space === 'Port'))
      if (space === 'Venture') {
        assert.ok(rolled.offers[0].price >= 32000)
        sites.add(rolled.offers[0].name)
      }
    }
    if (club) assert.equal(sites.size, concessions.length)
  }
})

test('different player tracks stay independent at an exchange opening', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  Object.assign(g.players[0], { assets: [rent], cash: 30000 })
  g.players[1].position = 4
  const joined = play(g, { type: 'enter' })
  const rolled = play(joined, { type: 'roll' }, first)
  const bought = play(rolled, { type: 'give' })
  assert.equal(bought.active, 1)
  assert.equal(bought.players[1].freeAt, null)
  const other = play(bought, { type: 'roll' }, first)
  assert.equal(currentSpace(other.players[1]), 'Exchange')
  assert.deepEqual(other.queue, [])
  const club = play(play(other, { type: 'pass' }), { type: 'roll' }, first)
  assert.equal(currentSpace(club.players[0]), 'Venture')
  assert.equal(club.players[1].position, 5)
})

test('sites have one owner, rival fees transfer cash, and expansions increase only that owner’s income', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  for (const p of g.players) Object.assign(p, { cash: 100000, freeAt: 30000, position: 19 })
  const claimed = play(play(g, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.equal(ownerOf(claimed, 'Offshore wind farm'), 0)
  const rival = play(claimed, { type: 'roll' }, first)
  assert.equal(rival.players[1].cash, 130000 - 6500)
  assert.equal(rival.players[0].cash, 88000 + 6500)
  assert.equal(rival.players[0].lastChange?.cash, 6500)
  assert.throws(() => play(rival, { type: 'buy', index: 0 }))
  const again = play(rival, { type: 'pass' })
  again.players[0].position = 19
  const expanded = play(play(again, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.equal(expanded.players[0].assets.length, 1)
  assert.equal(expanded.players[0].assets[0].level, 2)
  assert.equal(finances(expanded.players[0]).flow, 40600)
  assert.equal(finances(expanded.players[1]).flow, 30000)
})

test('permit failure loses the outlay, not an existing site, and leaves the address open', () => {
  const g = createGame([kit])
  Object.assign(g.players[0], { cash: 100000, position: 1, freeAt: 25000 })
  const trial = play(g, { type: 'roll' }, first)
  assert.ok(trial.offers[0].trial)
  const failed = play(trial, { type: 'buy', index: 0 }, first)
  const success = play(trial, { type: 'buy', index: 0 }, () => 2)
  assert.equal(failed.players[0].cash, 56000)
  assert.equal(ownerOf(failed, 'Clifftop lodge'), -1)
  assert.equal(failed.players[0].lastChange?.worth, -44000)
  assert.equal(success.players[0].lastChange?.worth, 0)
  assert.equal(ownerOf(success, 'Clifftop lodge'), 0)
})

test('Club setbacks take a share of cash after every crossed port, never the business', () => {
  for (const [position, cash] of [[7, 90000], [12, 60000], [17, 30000]]) {
    const g = createGame([kit])
    Object.assign(g.players[0], { cash: 90000, position: position - 7, freeAt: 24700,
      assets: [{ ...ventures[0], club: true }] })
    const dice = [2, 3]
    const next = play(g, { type: 'roll' }, () => dice.shift()!)
    assert.equal(next.receipt?.paydays, 1)
    assert.equal(next.players[0].cash, cash)
    assert.equal(finances(next.players[0]).flow, 30000)
    assert.equal(next.players[0].assets.length, 1)
  }
})

test('sponsorship raises the price but a rival can still win by funding their dream at the correct port', () => {
  const g = createGame([kit, { ...kit, name: 'Bea', dream: 2 }], 0, first)
  for (const p of g.players) Object.assign(p, { cash: 214999, position: 3, freeAt: 30000 })
  const dream = { type: 'dream', index: 2 } as const
  assert.throws(() => play(g, dream))
  const port = play(g, { type: 'roll' }, first)
  assert.throws(() => play(port, { type: 'dream', index: 0 }))
  const sponsored = play(port, dream)
  assert.equal(sponsored.players[0].cash, 199999)
  assert.equal(sponsored.players[0].pass, 1)
  assert.equal(sponsored.winner, null)
  assert.equal(dreamPrice(sponsored, 2), 245000)
  const arrived = play(sponsored, { type: 'roll' }, first)
  assert.throws(() => play(arrived, dream))
  arrived.players[1].cash++
  const win = play(arrived, dream)
  assert.equal(win.winner, 1)
  assert.equal(win.players[1].cash, 0)
  assert.throws(() => play(win, { type: 'pass' }))
})

test('the project-income goal wins immediately without handing off or counting the trust payout', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  Object.assign(g.players[0], {
    cash: 60000, freeAt: 45000, position: 19,
    assets: [ventures[4], ventures[5], developments[1]].map(a => ({ ...a, club: true })),
  })
  const roll = play(g, { type: 'roll' }, first)
  assert.equal(roll.winner, null)
  const win = play(roll, { type: 'buy', index: 0 })
  assert.equal(win.winner, 0)
  assert.equal(win.turn, 1)
  assert.match(win.reason, /38,100/)
})
