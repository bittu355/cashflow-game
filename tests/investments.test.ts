import assert from 'node:assert/strict'
import test from 'node:test'
import { botMove, createGame, finances, play } from '../src/game.ts'
import { incomeScenario, purchasePreview, salePreview, stories } from '../src/investments.ts'
import { marketDeck, smallDeck } from '../src/landing.ts'
import { groups, large, small } from '../src/listings.ts'
import { businesses, headlines, homesFor, lifeCards } from '../src/world.ts'
import { existsSync } from 'node:fs'
import { issuers } from '../src/exchange.ts'
import * as tales from '../src/tales.ts'
import { leads, owners } from '../src/tales.ts'
import { pictureKey, pictureName } from '../src/pictures.ts'

const game = () => createGame([{ name: 'Ana', job: 0, dream: 0 }])
const first = () => 0

test('the size must be chosen before the reveal and both decks cycle without replacement', () => {
  assert.deepEqual([smallDeck.length, large.length, marketDeck.length, tales.spending.length], [56, 42, 42, 42])
  for (const size of ['small', 'large'] as const) {
    let g = game()
    const cards = size === 'small' ? small : large
    const seen = new Set<string>()
    const terms = new Set<string>()
    const told = new Set<string>()
    let openings = 0
    for (let i = 0; i < (size === 'small' ? smallDeck : large).length; i++) {
      g.players[0].position = 0
      const rolled = play(g, { type: 'roll' }, first)
      assert.deepEqual(rolled.offers, [])
      assert.throws(() => play(rolled, { type: 'buy', index: 0 }))
      const reveal = play(rolled, { type: 'draw', size }, first)
      assert.ok(reveal.story?.text && reveal.story?.title)
      assert.throws(() => play(reveal, { type: 'draw', size: 'large' }))
      if (reveal.exchange) openings++
      else {
        assert.equal(reveal.offers.length, 1)
        const a = reveal.offers[0]
        seen.add(a.name)
        terms.add(`${a.name} ${a.price} ${a.mortgage} ${a.income}`)
        told.add(reveal.story!.title)
        // Every card of one kind shares its picture, and tells its own story.
        assert.equal(reveal.story!.scene, leads[a.name].scene, a.name)
      }
      g = play(reveal, { type: 'pass' }, first)
    }
    assert.deepEqual(seen, new Set(cards.map((a) => a.name)))
    assert.equal(terms.size, cards.length)
    assert.equal(told.size, cards.length)
    assert.equal(openings, size === 'small' ? 24 : 0)
  }
})

test('preview includes bank interest and rounds the gap up to a permitted credit amount', () => {
  const rolled = play(play(game(), { type: 'roll' }, first), { type: 'draw', size: 'large' }, first)
  const estimate = purchasePreview(rolled.players[0], rolled.offers[0])
  assert.equal(rolled.offers[0].price, 8400)
  assert.equal(estimate.shortfall, 4670)
  assert.equal(estimate.loan, 5000)
  assert.equal(estimate.increase, 50)
  assert.throws(() => play(rolled, { type: 'buy', index: 0 }))
  const funded = play(rolled, { type: 'borrow', amount: estimate.loan })
  const bought = play(funded, { type: 'buy', index: 0 })
  assert.deepEqual(estimate.after, finances(bought.players[0]))
  assert.equal(estimate.cash, bought.players[0].cash)
  assert.equal(rolled.players[0].credit, 0)
  assert.equal(incomeScenario(rolled.offers[0], 100).remaining, -280)
  assert.throws(() => play(bought, { type: 'sell', index: 0 }))
  const market = play(bought, { type: 'roll' }, (limit) => limit === 6 ? 4 : 0)
  const preview = salePreview(market, 0)
  assert.equal(preview.profit, 869)
  const sold = play(market, { type: 'sell', index: 0 })
  assert.deepEqual(preview.after, finances(sold.players[0]))
  assert.equal(preview.cash, sold.players[0].cash)
  assert.equal(sold.players[0].credit, 5000)
})

test('receipt keeps the original payday and one-off bill after borrowing and resets at handoff', () => {
  const g = game()
  g.players[0].position = 23
  g.decks.spending = [12]
  const rolled = play(g, { type: 'roll' }, (limit) => (limit === 6 ? 2 : 0))
  const borrowed = play(rolled, { type: 'borrow', amount: 1000 })
  assert.deepEqual(borrowed.receipt, {
    opening: 3730,
    flow: 1630,
    months: 1,
    paydays: 1,
    extra: 0,
    updates: [],
    event: { name: 'Repair the roof', delta: -600 },
    childAdded: false,
    closing: 4760,
  })
  assert.equal(borrowed.players[0].cash, 5760)
  assert.equal(play(borrowed, { type: 'pass' }).receipt, undefined)
})

test('the half-rent scenario and the actual disruption round the same way', () => {
  const g = game()
  const flat = small[5]
  Object.assign(g.players[0], { assets: [flat], position: 5 })
  g.decks.market = [1]
  const risk = play(g, { type: 'roll' }, () => 0)
  const payday = play(play(risk, { type: 'pass' }), { type: 'roll' }, (n) => n === 6 ? 1 : 0)
  const preview = incomeScenario(flat, 50)
  assert.equal(preview.received, flat.income - payday.receipt!.loss!)
  assert.equal(
    payday.players[0].cash - g.players[0].cash,
    finances(game().players[0]).flow + preview.remaining,
  )
})

test('interest runs during restoration; a startup can close and never pay a dividend', () => {
  const g = game()
  const p = g.players[0]
  const base = finances(p)
  Object.assign(p, { position: 6, pass: 1, assets: [small[12], small[2]] })
  assert.equal(finances(p).flow, base.flow - 96)
  const missed = play(g, { type: 'roll', dice: 2 }, (n) => n === 6 ? 4 : 0)
  const opened = play(g, { type: 'roll', dice: 2 }, (n) => n === 6 ? 4 : 1)
  assert.equal(missed.receipt?.paydays, 2)
  assert.equal(missed.players[0].cash, p.cash + 2 * (base.flow - 96))
  assert.equal(opened.players[0].cash, missed.players[0].cash)
  assert.equal(missed.players[0].assets.length, 1)
  assert.equal(finances(missed.players[0]).flow, base.flow + 219)
  assert.equal(finances(opened.players[0]).flow, base.flow + 219 + 225)
  assert.equal(finances(opened.players[0]).worth - finances(missed.players[0]).worth, 900)
  assert.equal(p.assets[0].remaining, 2)
})

test('a deposit is redeemable at face value and a partnership buyout settles for all owners', () => {
  const g = createGame([{ name: 'A', job: 0, dream: 1 }, { name: 'B', job: 1, dream: 2 }], 0, first)
  g.market = 122
  g.players[0].position = 5
  g.players[0].assets = [small[1], small[13]]
  g.players[1].assets = [small[13]]
  g.decks.market = [5]
  const redeemed = play(g, { type: 'sell', index: 0 })
  assert.equal(redeemed.players[0].lastChange?.cash, 1500)
  assert.equal(redeemed.players[0].lastChange?.worth, 0)
  const buyout = play(redeemed, { type: 'roll' }, first)
  for (const p of buyout.players) {
    assert.deepEqual(p.assets, [])
    assert.equal(p.lastChange?.cash, 1690)
    assert.equal(p.lastChange?.worth, -910)
    assert.equal(p.lastChange?.flow, -215)
  }
})

test('both boards have a story and downside for every listing, and local buyers for every property', () => {
  for (const asset of [...small, ...large, ...businesses]) {
    assert.ok(stories[asset.name]?.every(Boolean), asset.name)
    assert.ok(asset.sector ? homesFor[asset.name].every((s) => s.text) : leads[asset.name]?.text, asset.name)
    if (asset.kind === 'Property') assert.ok(owners[asset.name]?.motive, asset.name)
  }
})

test('every card shows a picture of its own subject, and the picture exists', () => {
  const decks = {
    payday: ['payday'], choices: ['deals'], exchangeStories: ['shares'], layoffs: ['downsized'], community: ['charity'],
    family: ['baby'],
    spending: ['shopping', 'motorbike', 'travel', 'dining', 'renovation', 'clinic', 'carrepair', 'school', 'moving',
      'pet', 'sport', 'party', 'showroom'],
  } as const
  assert.equal(tales.coinShop.scene, 'gold')
  const used = new Set<string>(['gold', 'partnership', 'market', ...[...headlines, ...lifeCards].map((c) => c.story.scene), ...Object.values(homesFor).flat().map((s) => s.scene)])
  for (const [deck, scenes] of Object.entries(decks)) {
    for (const story of tales[deck as keyof typeof decks]) {
      assert.ok((scenes as readonly string[]).includes(story.scene), `${deck}: ${story.title}`)
      used.add(story.scene)
    }
  }
  for (const story of Object.values(tales.disruption).flat()) used.add(story.scene)
  for (const a of [...small, ...large]) {
    const { scene } = leads[a.name]
    used.add(scene)
    const expected = a.special === 'land' ? ['land'] : a.special === 'deposit' ? ['bank'] : a.special === 'startup' ? ['startup']
      : a.special === 'restoration' ? ['renovation'] : a.kind === 'Property' ? ['house', 'townhomes', 'apartments', 'garages', 'shops']
      : ['vending', 'foodcart', 'shops', 'laundromat', 'carwash', 'inn', 'clinic', 'delivery']
    assert.ok(expected.includes(scene), `${a.name}: ${scene}`)
  }
  for (const scene of used) assert.ok(existsSync(new URL(`../public/${scene}.webp`, import.meta.url)), scene)
  for (const [security, issuer] of issuers.entries()) {
    const g = game()
    g.decks.small = [small.length]
    g.decks.shares = [security]
    const card = play(play(g, { type: 'roll' }, first), { type: 'draw', size: 'small' }, first)
    assert.equal(card.featured, security)
    assert.equal(card.story?.scene, issuer.type === 'Metal' ? 'gold' : 'shares', issuer.symbol)
  }
  for (const a of small) assert.ok(a.price > 0 && a.price <= 5000, a.name)
  for (const a of large) assert.ok(a.price >= 6000, a.name)
  // A split halves the price, so every quote must stay in whole dollars.
  for (const issuer of issuers) assert.ok(issuer.prices.every((price) => price % 2 === 0) && issuer.dividend % 2 === 0, issuer.symbol)
})

test('a buyer pays the card’s premium for the kind they want and less for anything else', () => {
  const land = (assets: typeof small, card: number) => {
    const g = game()
    Object.assign(g.players[0], { position: 5, assets })
    g.decks.market = [card]
    return play(g, { type: 'roll' }, first)
  }
  const wants = (card: number) => marketDeck[card] as { kind: 'buyer'; group: keyof typeof groups; premium: number }
  // Card 22 wants apartment blocks at 40% over market.
  assert.deepEqual(wants(22), { kind: 'buyer', group: 'apartments', premium: 40 })
  const block = land([small[5], large[3]], 22)
  assert.equal(block.bid?.target, 'Eight-unit apartments')
  assert.equal(block.bid?.premium, 40)
  const settled = land([small[5]], 22)
  assert.equal(settled.bid?.target, 'Two-bed condo')
  assert.equal(settled.bid?.premium, 12)
  // Planning approval only pays its premium for land.
  assert.equal(land([small[4], small[5]], 4).bid?.premium, 160)
  assert.equal(land([small[5]], 4).bid?.premium, 12)
  // Every kind of buyer has something in the decks to buy, and every non-share card suits a buyer.
  for (const [group, wanted] of Object.entries(groups))
    assert.ok([...small, ...large, ...businesses].some(wanted), group)
  for (const a of [...small, ...large].filter((a) => a.kind !== 'Shares' && !a.special))
    assert.ok(Object.entries(groups).some(([group, wanted]) => group !== 'any' && wanted(a)), a.name)
  // Two cards of one kind with different terms can both be sold to the same buyer.
  const pair = land([small[5], small[17]], 3)
  assert.equal(pair.bid?.target, 'Two-bed condo')
  const once = play(pair, { type: 'sell', index: 0 })
  assert.equal(once.bid?.status, 'open')
  const twice = play(once, { type: 'sell', index: 0 })
  assert.equal(twice.bid?.status, 'sold')
  assert.deepEqual(twice.players[0].assets, [])
})

test('repairs bill the landlord who draws them and a good season lifts every running business', () => {
  const g = createGame([{ name: 'A', job: 0, dream: 1 }, { name: 'B', job: 1, dream: 2 }], 0, first)
  g.players[0].position = 5
  g.players[0].assets = [small[0], small[2], small[13]]
  g.players[1].assets = [large[7]]
  const bills = [2, 33, 34, 35].map((card) => {
    const landlord = structuredClone(g)
    landlord.players[0].assets = [small[5]]
    landlord.decks.market = [card]
    return play(landlord, { type: 'roll' }, first).receipt?.event
  })
  assert.deepEqual(bills, [
    { name: 'Emergency repairs', delta: -900 }, { name: 'Tenant damage', delta: -1000 },
    { name: 'New boiler', delta: -600 }, { name: 'Roof repairs', delta: -1400 },
  ])
  g.decks.market = [41]
  const lifted = play(g, { type: 'roll' }, first)
  assert.deepEqual(lifted.last?.events, ['rolled', 'growth'])
  assert.match(lifted.story!.text, /25% more/)
  // Vending machines $75 → $95, the car wash $1,305 → $1,635. A start-up on trial and a partnership are unchanged.
  assert.deepEqual(lifted.players[0].assets.map((a) => a.income), [95, 0, 215])
  assert.equal(lifted.players[1].assets[0].income, 1635)
  assert.equal(lifted.players[1].lastChange?.flow, 330)
  // With no business in town the card brings an ordinary buyer instead.
  const none = structuredClone(g)
  none.players[0].assets = [small[5]]
  none.players[1].assets = []
  none.decks.market = [41]
  assert.equal(play(none, { type: 'roll' }, first).bid?.premium, 12)
})

test('every story in the game has its own picture', () => {
  const titles = new Set<string>()
  const walk = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    if ('title' in value && typeof value.title === 'string') titles.add(value.title)
    else Object.values(value).forEach(walk)
  }
  Object.values(tales).forEach(walk)
  ;[headlines, homesFor, lifeCards].forEach(walk)
  assert.ok(titles.size > 200)
  const missing = [...titles].map(pictureName).concat('buyer-home', 'buyer-flats', 'buyer-business', 'buyer-land', 'split',
    'the-storm-takes-a-corner', 'the-partners-buy-you-out', 'a-big-order-lands')
    .filter((name) => !existsSync(new URL(`../public/stories/${name}.webp`, import.meta.url)))
  assert.deepEqual(missing, [])
})

test('no landing in whole games is ever without its picture', () => {
  const missing = new Set<string>()
  for (let run = 1; run <= 60; run++) {
    let seed = run * 7919
    const rng = (n: number) => (seed = (seed * 16807) % 2147483647) % n
    let g = createGame([{ name: 'Ana', job: run % 17, dream: run % 8 }], run % 6, rng, run % 4 === 0, run % 2 === 0)
    for (let i = 0; i < 2500 && g.winner === null; i++) {
      g = play(g, botMove(g), rng)
      const name = pictureKey(g)
      if (name && !existsSync(new URL(`../public/stories/${name}.webp`, import.meta.url))) missing.add(name)
    }
  }
  assert.deepEqual([...missing], [])
})
