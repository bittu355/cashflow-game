import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accounts,
  activeBid,
  canSell,
  createGame,
  disruptionCost,
  dreams,
  finances,
  play,
  saleQuote,
} from '../src/game.ts'
import { managementChange, salePreview } from '../src/investments.ts'
import { hash, transition } from '../server/room-core.ts'
import { dreamPayouts, dreamStage, quitting } from '../src/economy.ts'
import { currentSpace, ownerOf, spaceName, track, world } from '../src/landing.ts'
import { large, small } from '../src/listings.ts'
import { businesses, headlines, lifeCards, trading } from '../src/world.ts'

const kit = { name: 'Kit', job: 0, dream: 0 }
const first = () => 0
const rent = {
  name: 'Two-bed condo',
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

// Someone who has already left: a small portfolio, no salary and a place on the outer track.
function outside(change: object = {}) {
  const g = createGame([kit])
  Object.assign(g.players[0], { cash: 50000, assets: [rent], freeAt: 1, position: 0, ...change })
  return g
}
const card = <T>(deck: readonly T[], match: (item: T) => unknown) => [deck.findIndex(match)]

test('quitting asks one question: what is left each month without the job, once the bank is repaid', () => {
  const g = play(covered(), { type: 'borrow', amount: 1000 })
  assert.equal(quitting(g.players[0]).covered, true)
  assert.throws(() => play(g, { type: 'quit' }))
  const clear = play(g, { type: 'repay', debt: 'credit', amount: 1000 })
  const before = clear.players[0]
  assert.throws(() => play(play(clear, { type: 'roll' }, first), { type: 'quit' }))
  const thin = structuredClone(clear)
  // $3,133 of profit after interest leaves $2,820 after tax, which is exactly the bills.
  thin.players[0].assets = [{ ...rent, income: 3233 }]
  assert.equal(quitting(thin.players[0]).flow, 0)
  assert.throws(() => play(thin, { type: 'quit' }))
  const next = play(clear, { type: 'quit' })
  const p = next.players[0]
  assert.deepEqual([p.cash, p.assets, p.position, p.freeAt], [before.cash, before.assets, 0, 1])
  const rows = accounts(p)
  assert.deepEqual([rows.income.Salary, rows.expenses.Taxes, rows.expenses['Living costs']], [0, 410, 1800])
  // 4,200 rent less 100 interest, 410 tax and 2,820 household bills.
  assert.equal(finances(p).flow, 870)
  assert.equal(finances(p).flow, quitting(before).flow)
  assert.equal(p.lastChange?.transition, 'quit')
  assert.equal(track(p), world)
  assert.deepEqual(p.journey.map((x) => x.title), ['Quit the job'])
  assert.throws(() => play(next, { type: 'quit' }))
  assert.throws(() => play(next, { type: 'borrow', amount: 1000 }))
  assert.throws(() => play(next, { type: 'return' }))
  assert.throws(() => play(next, { type: 'roll', dice: 1 }))
  assert.equal(play(next, { type: 'repay', debt: 'card' }).players[0].card, 0)
})

test('crossing two paydays handles a disruption only once and protection cannot be charged twice', () => {
  const g = covered()
  const p = g.players[0]
  p.position = 5
  p.pass = 2
  g.decks.market = [1]
  // Five and six pass both remaining paydays and stop on a deal.
  const dice = (rest: (n: number) => number) => {
    const values = [4, 5]
    return (n: number) => values.shift() ?? rest(n)
  }
  const risk = play(g, { type: 'roll' }, first)
  assert.equal(currentSpace(risk.players[0]), 'Market')
  assert.equal(risk.risk, true)
  assert.equal(risk.players[0].disruption, 'Property')
  assert.deepEqual(disruptionCost(risk.players[0]), { loss: 2100, protection: 1050 })
  const protectedGame = play(risk, { type: 'protect' })
  assert.equal(protectedGame.players[0].cash, p.cash - 1050)
  assert.equal(protectedGame.players[0].disruption, undefined)
  assert.throws(() => play(protectedGame, { type: 'protect' }))
  const wait = play(risk, { type: 'pass' })
  assert.equal(wait.risk, undefined)
  assert.throws(() => play(wait, { type: 'protect' }))
  const lucky = play(wait, { type: 'roll', dice: 2 }, dice((n) => n - 1))
  assert.equal(lucky.receipt?.loss, 0)
  const next = play(wait, { type: 'roll', dice: 2 }, dice((n) => (n === 2 ? 0 : n - 1)))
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
  assert.equal(currentSpace(market.players[0]), 'Market')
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
  assert.equal(surrendered.players[0].cash, 5000)
  assert.equal(surrendered.players[0].assets.length, 0)
  assert.equal(finances(surrendered.players[0]).mortgages, 0)
})

test('a low buyer offer cannot displace a better emergency handback after a negative payday', () => {
  const g = createGame([kit])
  g.market = 89
  Object.assign(g.players[0], {
    position: 23, pass: 1, children: 3, credit: 15000, store: 1500, consumer: 5800, cash: 0,
    assets: [{ ...large[0], boughtAt: 122 }],
  })
  const dice = [2, 3]
  const roll = play(g, { type: 'roll', dice: 2 }, () => dice.shift() ?? 0)
  assert.equal(roll.players[0].cash, -149)
  assert.equal(roll.bid?.target, 'Fourplex')
  const preview = salePreview(roll, 0)
  assert.equal(preview.proceeds, 4200)
  assert.equal(preview.premium, 0)
  const sold = play(roll, { type: 'sell', index: 0 })
  assert.equal(sold.players[0].cash, 4051)
  assert.equal(sold.players[0].lastChange?.worth, -4200)
  assert.deepEqual(finances(sold.players[0]), preview.after)
  const solvent = play(roll, { type: 'borrow', amount: 1000 })
  assert.equal(saleQuote(solvent, 0).proceeds, 2975)
})

test('both tracks have a repeatable story for every landing and pay on the correct spaces', () => {
  for (const free of [false, true]) {
    const g = free ? outside({ pass: 1, assets: [] }) : covered()
    const p = g.players[0]
    const board = track(p)
    const places = new Set<string>()
    for (let i = 0; i < board.spaces.length; i++) {
      p.position = i
      const move = { type: 'roll', dice: 1 } as const
      const rolled = play(g, move, first)
      const index = (i + 1) % board.spaces.length
      const space = board.spaces[index]
      assert.equal(rolled.players[0].position, index)
      assert.ok(rolled.story?.title && rolled.story?.text, space)
      assert.deepEqual(rolled.story, play(g, move, first).story)
      assert.equal(rolled.receipt?.paydays, Number(space === 'Payday' || space === 'Year'))
      if (space === 'Business') places.add(rolled.offers[0].name)
    }
    if (free) assert.deepEqual([...places].sort(), businesses.map((a) => a.name).sort())
  }
})

test('a payout pays twelve months of cashflow, or takes twelve months of loss', () => {
  const g = outside({ position: 18, extra: 0 })
  const flow = finances(g.players[0]).flow
  const paid = play(g, { type: 'roll' }, first)
  assert.deepEqual([paid.receipt?.paydays, paid.receipt?.months, paid.receipt?.flow], [1, 12, flow])
  assert.equal(paid.players[0].cash, 50000 + 12 * flow)
  assert.equal(paid.players[0].years, 1)
  g.players[0].extra = 2000
  const short = play(g, { type: 'roll' }, first)
  assert.equal(short.players[0].cash, 50000 + 12 * (flow - 2000))
})

test('sales move twice as far as costs, so a thin margin turns a small slump into a loss', () => {
  const bakery = businesses[0]
  const storage = businesses.find((a) => a.name === 'Self-storage park')!
  const at = (trends: object, a = bakery) => trading({ market: 100, trends }, a).profit
  assert.equal(at({}), 1200)
  assert.equal(at({ food: -15 }), 12325 - 12303)
  assert.equal(at({ space: -15 }, storage), 6970 - 3515)
  assert.equal(trading({ market: 78, trends: { food: -15 } }, bakery).percent, -26)
  const g = outside({ position: 5, assets: [rent, bakery, storage] })
  g.decks.news = card(headlines, (c) => 'sector' in c && c.sector === 'food' && c.percent < 0)
  const news = play(g, { type: 'roll' }, first)
  assert.equal(spaceName(currentSpace(news.players[0])), 'News')
  assert.deepEqual(news.trends, { food: -15 })
  assert.deepEqual(news.players[0].assets.map((a) => a.income), [4200, 22, 4400])
  assert.deepEqual(news.receipt?.updates, ['Food sales fall 15%.', 'Corner bakery now costs $238 a month after its loan.'])
  // The next player to land there is offered the business on today's trade.
  const site = structuredClone(news)
  site.players[0].assets = [rent]
  site.roll = 0
  site.players[0].position = 19
  assert.equal(play(site, { type: 'roll' }, first).offers[0].income, 22)
})

test('a risk on a loss-making business cannot pay a bonus or block bot cover', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  const business = { ...businesses[7], income: -3270 }
  Object.assign(g.players[0], { assets: [business], disruption: 'Business', position: 6 })
  g.risk = true
  g.roll = 6
  assert.deepEqual(disruptionCost(g.players[0]), { loss: 0, protection: 0 })
  const room = { game: g, version: 1, code: 'ABCD1234', seats: [hash('a'), hash('b')],
    updated: 1, profiles: g.players, listed: false, lab: false }
  const next = transition({ action: 'cover', code: room.code, version: 1, bots: 0 }, room.code, room, 'Bearer b', 200000, first)
  assert.ok('room' in next)
  assert.equal(next.room.game?.active, 1)
  g.players[0].assets.push(businesses[0])
  assert.equal(disruptionCost(g.players[0]).loss, 600)
})

test('management and sale previews agree with actual after-tax cashflow, including a second branch', () => {
  const [bakery, office] = businesses
  const g = play(outside({ assets: [bakery, office, bakery] }), { type: 'run', index: 1 })
  const before = finances(g.players[0]).flow
  const switched = play(g, { type: 'run', index: 0 })
  const flow = finances(switched.players[0]).flow
  assert.equal(managementChange(g, bakery.name), flow - before)
  assert.equal(flow - before, -180)
  switched.roll = 2
  switched.bid = { target: bakery.name, index: 0, status: 'open', premium: 40, initial: 40, buyer: 'Buyer' }
  const preview = salePreview(switched, 0)
  const sold = play(switched, { type: 'sell', index: 0 })
  assert.equal(preview.after.flow, finances(sold.players[0]).flow)
  assert.equal(preview.after.flow - flow, -846)
})

test('news reports only the sales movement left before the sector limit', () => {
  const g = outside({ position: 5 })
  g.decks.news = card(headlines, c => 'sector' in c && c.sector === 'energy' && c.percent > 0)
  g.trends = { energy: 25 }
  assert.equal(play(g, { type: 'roll' }, first).receipt?.updates[0], 'Energy sales rise 5%.')
  g.trends.energy = 30
  assert.match(play(g, { type: 'roll' }, first).receipt!.updates[0], /unchanged/)
})

test('going back to work closes the old business or life offer before borrowing', () => {
  for (const steps of [2, 3]) {
    const g = outside({ cash: 0, position: 19, assets: [{ ...rent, income: 3100 }] })
    const dice = [0, steps - 2]
    const rolled = play(g, { type: 'roll' }, () => dice.shift() ?? 0)
    assert.ok(rolled.offers.length || rolled.choice)
    const back = play(rolled, { type: 'return' })
    const funded = play(back, { type: 'borrow', amount: 16000 })
    assert.ok(funded.players[0].cash >= 14000)
    assert.throws(() => play(funded, { type: 'buy', index: 0 }))
    assert.throws(() => play(funded, { type: 'agree' }))
    assert.equal(play(funded, { type: 'pass' }).turn, 2)
  }
})

test('a business has one owner, who can open one more branch and nobody else can buy in', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  for (const p of g.players) Object.assign(p, { cash: 100000, assets: [rent], freeAt: 1, position: 19 })
  const bought = play(play(g, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.equal(ownerOf(bought, 'Corner bakery'), 0)
  const rival = play(bought, { type: 'roll' }, first)
  assert.deepEqual(rival.offers, [])
  assert.match(rival.story!.title, /Kit got here first/)
  assert.throws(() => play(rival, { type: 'buy', index: 0 }))
  const back = play(rival, { type: 'pass' })
  back.players[0].position = 19
  const second = play(play(back, { type: 'roll' }, first), { type: 'buy', index: 0 })
  assert.equal(second.players[0].assets.filter((a) => a.name === 'Corner bakery').length, 2)
  assert.equal(accounts(second.players[0]).income['Corner bakery profit'], 2400)
  second.active = second.roller = 0
  second.players[0].position = 19
  assert.deepEqual(play(second, { type: 'roll' }, first).offers, [])
})

test('running a business yourself saves the wage and costs a die, until you hire or sell', () => {
  const g = outside({ assets: [rent, { ...businesses[0] }, { ...businesses[0] }] })
  const flow = finances(g.players[0]).flow
  const run = play(g, { type: 'run', index: 1 })
  assert.equal(run.turn, g.turn)
  // Only one branch gets you. A tenth of the saved wage goes in tax.
  assert.deepEqual(run.players[0].assets.map((a) => a.income), [4200, 4000, 1200])
  assert.equal(finances(run.players[0]).flow, flow + 2520)
  assert.throws(() => play(run, { type: 'roll', dice: 2 }))
  assert.throws(() => play(run, { type: 'run', index: 1 }))
  assert.throws(() => play(run, { type: 'run', index: 0 }))
  const rolled = play(run, { type: 'roll' }, first)
  assert.equal(rolled.dice.length, 1)
  assert.throws(() => play(rolled, { type: 'hire' }))
  const hired = play(run, { type: 'hire' })
  assert.equal(finances(hired.players[0]).flow, flow)
  assert.equal(play(hired, { type: 'roll' }, first).dice.length, 2)
  // Illness only costs you the business that needs you there.
  const ill = card(lifeCards, (c) => c.rest)
  for (const [state, bill] of [[run, 6 * 2800], [hired, 0]] as const) {
    const sick = structuredClone(state)
    Object.assign(sick.players[0], { position: 1 + Number(!bill) * 9 })
    sick.decks.life = ill
    const next = play(sick, { type: 'roll' }, first)
    assert.equal(spaceName(currentSpace(next.players[0])), 'Life')
    assert.equal(sick.players[0].cash - next.players[0].cash, bill)
  }
  const short = structuredClone(run)
  short.players[0].cash = -10000
  const sold = play(play(short, { type: 'sell', index: 1 }), { type: 'sell', index: 1 })
  assert.equal(sold.players[0].runs, undefined)
  assert.deepEqual(sold.players[0].assets.map((a) => a.name), [rent.name])
})

test('a life offer can be refused; accepting costs money or raises bills and buys three choices of dice', () => {
  const offer = (match: (c: typeof lifeCards[number]) => unknown) => {
    const g = outside({ position: 10 })
    g.decks.life = card(lifeCards, match)
    return play(g, { type: 'roll' }, first)
  }
  const house = offer((c) => c.offer?.monthly)
  assert.equal(play(house, { type: 'pass' }).players[0].cash, house.players[0].cash)
  const moved = play(house, { type: 'agree' }).players[0]
  assert.deepEqual([moved.cash, moved.extra, moved.pass], [house.players[0].cash, 900, 3])
  assert.equal(finances(moved).flow, finances(house.players[0]).flow - 900)
  const summer = offer((c) => c.offer?.cost)
  const rested = play(summer, { type: 'agree' })
  assert.equal(rested.players[0].cash, summer.players[0].cash - 6000)
  assert.throws(() => play(rested, { type: 'agree' }))
  assert.equal(play(rested, { type: 'roll', dice: 3 }, first).dice.length, 3)
  summer.players[0].cash = 5999
  assert.throws(() => play(summer, { type: 'agree' }), /Not enough cash/)
})

test('selling everything and buying again never repeats a first, and turns count only your own rolls', () => {
  const own = (assets: object[], journey: object[] = []) => {
    const g = outside({ position: 19, cash: 100000, assets, journey, turns: 0 })
    return play(play(g, { type: 'roll' }, first), { type: 'buy', index: 0 }).players[0]
  }
  const p = own([rent])
  assert.deepEqual(p.journey.map((x) => [x.title, x.turn]), [['First business: corner bakery', 1]])
  assert.equal(own([rent], p.journey).journey.length, 1)
  assert.equal(own([], p.journey).journey.length, 1)
  const full = Array.from({ length: 20 }, (_, i) => ({ months: 0, years: 0, title: i ? 'Went back to work' : 'First investment: x' }))
  assert.deepEqual(own([rent], full).journey.map((x) => x.title).filter((t) => t.startsWith('First')), ['First investment: x', 'First business: corner bakery'])
  const old = outside({ turns: undefined })
  assert.equal(play(old, { type: 'roll' }, first).players[0].turns, undefined)
})

test('the forecast before quitting counts the payouts left to the dream', () => {
  const p = outside({ cash: 20000 }).players[0]
  assert.equal(dreamPayouts(p, 1000), Math.ceil(150000 / 12000))
  assert.equal(dreamPayouts({ ...p, cash: 170000 }, -5), 0)
  assert.equal(dreamPayouts(p, -5), Infinity)
})

test('a dream is paid in three stages, one a turn, and the last must be affordable every month', () => {
  const g = outside({ cash: 1000000, assets: [rent] })
  const dream = dreams[0]
  assert.equal(dreamStage(g.players[0]) * 2 + dreamStage({ ...g.players[0], funded: 2 }), dream.price)
  const one = play(g, { type: 'dream' })
  assert.deepEqual([one.players[0].funded, one.players[0].cash, one.turn], [1, 1000000 - 57000, 1])
  assert.throws(() => play(one, { type: 'dream' }))
  one.staged = false
  const two = play(one, { type: 'dream' })
  two.staged = false
  // $870 a month cannot carry $2,200 a month, however much cash there is.
  assert.throws(() => play(two, { type: 'dream' }))
  two.players[0].assets = [rent, { ...rent, income: 1700 }]
  const won = play(two, { type: 'dream' })
  assert.equal(won.winner, 0)
  assert.equal(won.reason, 'Your parents, retired, paid in full: $170,000.')
  assert.equal(won.players[0].cash, 1000000 - dream.price)
  assert.equal(accounts(won.players[0]).expenses[dream.name], dream.monthly)
  assert.deepEqual(won.players[0].journey.map((x) => x.title), [...dream.stages])
  assert.throws(() => play(createGame([kit]), { type: 'dream' }))
})

test('losing money outside can end in a sale or a return to work, never in a dead end', () => {
  const g = outside({ cash: -100, assets: [], years: 2, funded: 1, card: 0 })
  assert.throws(() => play(g, { type: 'roll' }))
  assert.throws(() => play(g, { type: 'restructure' }))
  assert.throws(() => play(g, { type: 'borrow', amount: 1000 }))
  const back = play(g, { type: 'return' })
  const p = back.players[0]
  assert.deepEqual([p.freeAt, p.position, p.funded, p.cash], [null, 0, 1, -100])
  assert.equal(accounts(p).income.Salary, 5400)
  assert.equal(p.lastChange?.transition, 'returned')
  const solvent = play(back, { type: 'borrow', amount: 1000 })
  assert.equal(play(solvent, { type: 'roll' }, first).dice.length, 1)
  assert.throws(() => play(outside(), { type: 'return' }))
})

test('people on either track can sell into a share card or a buyer drawn on the other', () => {
  const g = createGame([kit, { ...kit, name: 'Bea' }], 0, first)
  Object.assign(g.players[0], { cash: 30000, assets: [rent, small[0]], freeAt: 1, position: 5 })
  g.active = g.roller = 1
  g.players[1].position = 5
  g.decks.market = [3]
  const market = play(g, { type: 'roll' }, first)
  assert.deepEqual([market.bid?.target, market.queue], ['Two-bed condo', [0]])
  const answer = play(market, { type: 'pass' })
  assert.equal(answer.active, 0)
  assert.throws(() => play(answer, { type: 'dream' }))
  assert.equal(play(answer, { type: 'sell', index: 0 }).players[0].assets.length, 1)
})

test('a quick game starts with savings and two dice, and halves every dream', () => {
  const g = createGame([kit], 0, first, false, true)
  const slow = createGame([kit], 0, first)
  assert.equal(g.players[0].cash - slow.players[0].cash, 15000)
  assert.equal(play(g, { type: 'roll' }, first).dice.length, 2)
  assert.throws(() => play(slow, { type: 'roll', dice: 2 }))
  assert.equal(dreamStage(g.players[0]), 28000)
  assert.equal(dreamStage({ ...g.players[0], funded: 2 }), 85000 - 56000)
})
