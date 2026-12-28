import assert from 'node:assert/strict'
import test from 'node:test'
import { gameEvents } from '../src/events.ts'
import type { GameEvent } from '../src/events.ts'
import { stockLot } from '../src/exchange.ts'
import { botMove, createGame, moveSchema, play } from '../src/game.ts'
import type { Game, Move, Random } from '../src/game.ts'
import { loop, world } from '../src/landing.ts'
import { large, small } from '../src/listings.ts'
import { businesses, headlines, lifeCards } from '../src/world.ts'

const ana = { name: 'Ana', job: 0, dream: 0 }
const first: Random = () => 0
const seen = new Set<GameEvent>()
function act(g: Game, move: Move | { type: 'timeout' }, rng: Random = first) {
  const next = play(g, move, rng)
  for (const event of next.last!.events) seen.add(event)
  return next
}
const solo = (change: (g: Game) => void = () => {}) => {
  const g = createGame([ana])
  change(g)
  return g
}
const events = (g: Game) => g.last!.events

test('the move timeline starts on an older save, keeps card results after handoff and stays bounded', () => {
  let g = solo()
  g = act(g, { type: 'roll' })
  delete g.moments
  g = act(g, { type: 'draw', size: 'small' })
  g = act(g, { type: 'buy', index: 0 })
  assert.equal(g.moments?.[0].scene, 'vending')
  const purchase = g.moments!.at(-1)!
  assert.deepEqual([purchase.turn, purchase.cash, purchase.flow], [1, -1200, 75])
  for (let i = 0; i < 30; i++) g = act(g, botMove(g))
  assert.equal(g.moments!.length, 24)
  assert.equal(g.moments![0].n, g.last!.n - 23)
})

test('every move reports who made it and what happened, counting one step each', () => {
  const g = createGame([ana, { ...ana, name: 'Ben' }], 0, first)
  assert.equal(g.last, undefined)
  const rolled = act(g, { type: 'roll' })
  assert.deepEqual(rolled.last, { n: 1, seat: 0, events: ['rolled', 'deal'] })
  const drawn = act(rolled, { type: 'draw', size: 'small' })
  assert.deepEqual(drawn.last, { n: 2, seat: 0, events: ['drew', 'business'] })
  const offered = act(drawn, { type: 'refer', to: 1, fee: 300 })
  assert.deepEqual(events(offered), ['offered'])
  const countered = act(offered, { type: 'revise', fee: 100 })
  assert.deepEqual(countered.last, { n: 4, seat: 1, events: ['countered'] })
  assert.deepEqual(events(act(countered, { type: 'accept' })), ['bought'])
  assert.deepEqual(events(act(drawn, { type: 'pass' })), ['passed'])
  assert.deepEqual(events(act(drawn, { type: 'timeout' })), ['timeout'])
  // A saved game from before this field still plays.
  const old = structuredClone(rolled)
  delete old.last
  assert.equal(act(old, { type: 'draw', size: 'small' }).last?.n, 1)
})

test('each space on both boards reports its own landing', () => {
  const landings: Record<string, GameEvent[]> = {
    Payday: ['rolled', 'payday'], Deal: ['rolled', 'deal'], Spending: ['rolled', 'bill'], Charity: ['rolled', 'charity'],
    Baby: ['rolled', 'baby'], Downsized: ['rolled', 'downsized', 'shortfall'], Market: ['rolled', 'shares'],
    Year: ['rolled', 'yearEnd', 'headline', 'slump'], Business: ['rolled', 'forSale'], News: ['rolled', 'headline', 'slump'],
    Life: ['rolled', 'life'],
  }
  for (const board of [loop, world]) {
    for (const [i, space] of board.spaces.entries()) {
      const g = solo((g) => {
        Object.assign(g.players[0], { position: (i + board.spaces.length - 1) % board.spaces.length, pass: 1 })
        if (board === world) Object.assign(g.players[0], { freeAt: 1, assets: large.slice(0, 9) })
        g.decks.shares = [1]
      })
      assert.deepEqual(events(act(g, { type: 'roll', dice: 1 })), landings[space], `${board.name} ${i}: ${space}`)
    }
  }
  const full = solo((g) => Object.assign(g.players[0], { position: 19, children: 3 }))
  assert.deepEqual(events(act(full, { type: 'roll' })), ['rolled', 'fullHouse'])
})

test('Market cards, share cards and each kind of deal are told apart', () => {
  const market = (card: number, change: (g: Game) => void = () => {}) => events(act(solo((g) => {
    g.players[0].position = 5
    g.decks.market = [card]
    change(g)
  }), { type: 'roll' }))
  const own = (...assets: Game['players'][0]['assets']) => (g: Game) => { g.players[0].assets = assets }
  assert.deepEqual(market(0, own(small[5])), ['rolled', 'buyer'])
  assert.deepEqual(market(1, own(small[5])), ['rolled', 'risk'])
  assert.deepEqual(market(2, own(small[5])), ['rolled', 'repair'])
  assert.deepEqual(market(4, own(small[4])), ['rolled', 'buyer'])
  assert.deepEqual(market(5, own(small[13])), ['rolled', 'buyout'])
  assert.deepEqual(market(9, own(small[5])), ['rolled', 'storm'])
  assert.deepEqual(market(12, own(small[2])), ['rolled', 'boom'])
  assert.deepEqual(market(39, own(small[0])), ['rolled', 'growth'])
  assert.deepEqual(market(0, (g) => { g.decks.shares = [3] }), ['rolled', 'gold'])

  const kinds: [typeof small, number, GameEvent][] = [
    [small, 0, 'business'], [small, 1, 'deposit'], [small, 2, 'startup'], [small, 4, 'land'], [small, 5, 'property'],
    [small, 12, 'fixer'], [small, 13, 'partner'], [large, 0, 'property'], [large, 7, 'business'], [large, 10, 'land'],
  ]
  for (const [deck, card, kind] of kinds) {
    const g = solo((g) => { g.decks[deck === small ? 'small' : 'large'] = [card] })
    assert.deepEqual(events(act(act(g, { type: 'roll' }), { type: 'draw', size: deck === small ? 'small' : 'large' })), ['drew', kind])
  }
  const share = (card: number, security: number) => events(act(act(solo((g) => {
    g.decks.small = [card]
    g.decks.shares = [security]
  }), { type: 'roll' }), { type: 'draw', size: 'small' }, (n) => n === 5 ? 1 : 0))
  assert.deepEqual(share(small.length, 1), ['drew', 'shares'])
  assert.deepEqual(share(small.length, 3), ['drew', 'gold'])
  assert.deepEqual(share(small.length + 22, 1), ['drew', 'shares', 'split'])
})

test('money decisions, paydays, life outside and endings each report themselves', () => {
  const loan = act(solo(), { type: 'borrow', amount: 1000 })
  assert.deepEqual(events(loan), ['borrowed'])
  assert.deepEqual(events(act(loan, { type: 'repay', debt: 'credit', amount: 1000 })), ['repaid'])

  const bill = act(solo((g) => { g.players[0].position = 9; g.decks.spending = [3] }), { type: 'roll' })
  assert.deepEqual(events(bill), ['rolled', 'bill', 'shortfall'])
  assert.deepEqual(events(act(bill, { type: 'finance' })), ['financed'])

  const charity = act(solo((g) => { g.players[0].position = 3 }), { type: 'roll' })
  assert.deepEqual(events(act(charity, { type: 'give' })), ['donated'])

  const owner = (g: Game) => { g.players[0].assets = [small[5]]; g.players[0].position = 5 }
  const buyer = act(solo(owner), { type: 'roll' })
  assert.deepEqual(events(act(buyer, { type: 'counter' })), ['raised'])
  assert.deepEqual(events(act(buyer, { type: 'counter' }, () => 1)), ['withdrawn'])
  assert.deepEqual(events(act(buyer, { type: 'sell', index: 0 })), ['sold'])
  const risk = act(solo((g) => { owner(g); g.decks.market = [1] }), { type: 'roll' })
  assert.deepEqual(events(act(risk, { type: 'protect' })), ['protected'])
  const waited = act(risk, { type: 'pass' })
  waited.players[0].position = 7
  assert.deepEqual(events(act(waited, { type: 'roll' })), ['rolled', 'riskHit', 'payday'])
  assert.deepEqual(events(act(waited, { type: 'roll' }, (n) => n === 2 ? 1 : 0)), ['rolled', 'riskMissed', 'payday'])

  const projects = (rng: (n: number) => number) => events(act(solo((g) => {
    Object.assign(g.players[0], { position: 14, pass: 1, assets: [small[2], small[12]] })
  }), { type: 'roll', dice: 2 }, rng))
  assert.deepEqual(projects((n) => n === 6 ? 4 : 1), ['rolled', 'payday', 'payday', 'opened', 'opened'])
  assert.deepEqual(projects((n) => n === 6 ? 4 : 0), ['rolled', 'payday', 'payday', 'closed', 'opened'])

  const lab = solo((g) => { g.lab = true; g.decks.small = [small.length]; g.decks.shares = [1]; g.players[0].assets = [stockLot(1, g.quotes[1], 4)] })
  const card = act(act(lab, { type: 'roll' }), { type: 'draw', size: 'small' })
  assert.deepEqual(events(act(card, { type: 'trade', security: 1, quantity: 2 })), ['tradeBuy'])
  assert.deepEqual(events(act(card, { type: 'trade', security: 1, quantity: -2 })), ['tradeSell'])
  const hedged = act(card, { type: 'contract', security: 1, kind: 'Put' })
  assert.deepEqual(events(hedged), ['contract'])
  hedged.decks.small = [small.length]
  hedged.players[0].position = 0
  assert.deepEqual(events(act(act(hedged, { type: 'roll' }), { type: 'draw', size: 'small' })), ['drew', 'shares', 'settled'])
  const swap = act(solo((g) => { g.lab = true; owner(g) }), { type: 'roll' })
  assert.deepEqual(events(act(swap, { type: 'swap', index: 0 })), ['sold', 'bought'])

  const rich = solo((g) => Object.assign(g.players[0], { cash: 30000, assets: large.slice(0, 9) }))
  const free = act(rich, { type: 'quit' })
  assert.deepEqual(events(free), ['quit'])
  free.decks.life = [0]
  const life = act(free, { type: 'roll' })
  assert.deepEqual(events(life), ['rolled', 'life'])
  assert.deepEqual(events(act(life, { type: 'agree' })), ['agreed'])
  const news = (match: (card: typeof headlines[number]) => boolean, extra = {}) => {
    const g = structuredClone(free)
    Object.assign(g.players[0], { position: 5, ...extra })
    g.decks.news = [headlines.findIndex(match)]
    return events(act(g, { type: 'roll' }))
  }
  assert.deepEqual(news((c) => 'economy' in c && c.economy > 100), ['rolled', 'headline', 'boom'])
  assert.deepEqual(news((c) => 'buyer' in c && c.buyer === 'food'), ['rolled', 'headline', 'boom'])
  assert.deepEqual(news((c) => 'buyer' in c && c.buyer === 'food', { assets: [businesses[0]] }), ['rolled', 'buyer'])
  const operator = act(solo((g) => Object.assign(g.players[0], { cash: 900000, freeAt: 1, position: 19, assets: [...large, businesses[0]] })), { type: 'run', index: large.length })
  assert.deepEqual(events(operator), ['hired'])
  assert.deepEqual(events(act(operator, { type: 'roll' })), ['rolled', 'yearEnd', 'headline', 'slump'])
  assert.deepEqual(events(act(operator, { type: 'hire' })), ['hired'])
  assert.deepEqual(events(act(operator, { type: 'dream' })), ['stage'])
  const last = act(solo((g) => Object.assign(g.players[0], { cash: 900000, freeAt: 1, funded: 2, assets: large })), { type: 'dream' })
  assert.deepEqual(events(last), ['stage', 'won'])
  const two = createGame([ana, { ...ana, name: 'Ben', dream: 2 }], 0, first)
  for (const p of two.players) Object.assign(p, { cash: 50000, freeAt: 1, position: 18, assets: large.slice(0, 9) })
  two.players[1].assets.push(businesses[0])
  two.players[0].position = 19
  assert.deepEqual(events(act(two, { type: 'roll' })), ['rolled', 'yearEnd', 'taken'])
  two.active = two.roller = 1
  two.players[1].position = 19
  assert.deepEqual(events(act(two, { type: 'roll' })), ['rolled', 'yearEnd', 'owned'])
  const lost = solo((g) => Object.assign(g.players[0], { cash: -1, freeAt: 1 }))
  assert.deepEqual(events(act(lost, { type: 'return' })), ['returned'])
  assert.ok(lifeCards.length > 8)

  const broke = (card: number) => solo((g) => Object.assign(g.players[0], { cash: -3000, card }))
  assert.deepEqual(events(act(broke(2000), { type: 'restructure' })), ['bankrupt', 'skipped', 'skipped', 'skipped', 'news'])
  assert.deepEqual(events(act(broke(80000), { type: 'restructure' })), ['retired'])
  const rivals = createGame([ana, { ...ana, name: 'Ben' }], 0, first)
  Object.assign(rivals.players[0], { cash: -3000, card: 80000 })
  assert.deepEqual(events(act(rivals, { type: 'restructure' })), ['retired', 'won'])
})

test('a seeded table of bots only reports known events, and every event can happen', () => {
  let seed = 4242
  const rng = (limit: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % limit
  }
  for (let run = 0; run < 12; run++) {
    let g = createGame([{ ...ana, job: -1 }], run % 6, rng, run % 2 === 1)
    for (let i = 0; i < 4000 && g.winner === null; i++) {
      const before = g.last?.n ?? 0
      g = act(g, moveSchema.parse(botMove(g)), rng)
      assert.equal(g.last?.n, before + 1)
      for (const event of events(g)) assert.ok(gameEvents.includes(event), event)
    }
  }
  assert.deepEqual(gameEvents.filter((event) => !seen.has(event)), [])
})
