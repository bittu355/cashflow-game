import { createGame, finances, interest, play, quitting } from './game.ts'
import type { Game, Holding } from './game.ts'
import { incomeScenario } from './investments.ts'
import { large, small } from './listings.ts'
import { businesses, trading } from './world.ts'

const first = () => 0
const ana = { name: 'Ana', job: 0, dream: 4 }
const ben = { name: 'Ben', job: 1, dream: 1 }

function startCase(game: Game) {
  // The exercise supplies a starting balance, not a gain or loss on the first turn.
  for (const p of game.players) {
    const { flow, worth } = finances(p)
    p.history = [{ turn: 0, flow, worth }]
  }
  return game
}

export function practiceDeal(start: number | 'referral' | 'debt') {
  const game = createGame(start === 'referral' ? [ana, ben] : [ana], 0, first)
  const size = start === 'debt' ? 'small' : 'large'
  if (start === 'debt') {
    Object.assign(game.players[0], { cash: 1500, credit: 1000 })
    game.decks.small = [small.indexOf(platform)]
  } else {
    game.players[0].cash = start === 'referral' ? 3000 : start
    if (start === 'referral') game.players[1].cash = 4200
    game.decks.large = [large.findIndex(a => a.name === 'Three-bed house' && a.price === 8000)]
  }
  const rolled = play(startCase(game), { type: 'roll' }, first)
  const deal = play(rolled, { type: 'draw', size }, first)
  return start === 'referral' ? play(deal, { type: 'refer', to: 1, fee: 250 }) : deal
}

export const kiosk = small.find(a => a.name === 'Coffee kiosk')!
export const [platform, sports] = small.filter(a => a.name === 'Vending machines')

// These are temporary offers in the practice story, not multipliers on the deck.
export const permit = 80
export const perCup = 2
export const earlyDelivery = 40
export type StationPlan = 'permit' | 'split' | 'daytime' | 'restock' | 'sports' | 'wait'

export function firstTrain(plan: StationPlan, cash: number, open: boolean, days: number, units: number) {
  const early = plan === 'permit' || plan === 'split'
  const purchase = early || plan === 'daytime' ? kiosk : plan === 'sports' ? sports : undefined
  const cost = plan === 'permit' ? permit : plan === 'restock' ? earlyDelivery : 0
  const margin = plan === 'permit' ? perCup : plan === 'split' ? perCup / 2 : plan === 'restock' ? 1 : 0
  const due = (purchase?.price ?? 0) + cost
  const possible = cash >= due && (!early || open)
  const sales = days * units
  const upfront = possible ? cash - due : cash
  const takings = possible ? sales * margin : 0
  return {
    possible, due, cost, margin, sales, takings,
    cash: upfront,
    closing: upfront + takings,
    monthly: possible ? purchase?.income ?? 0 : 0,
    extra: possible ? takings - cost : 0,
    operator: possible && plan === 'split' ? takings - permit : 0,
  }
}

export const shiftIncome = 500
export const managerPay = 250
export const exitPrice = 1500
export const months = 3

export function partnership(share: number) {
  const income = shiftIncome - managerPay
  const firstPayout = Math.round(income * share / 100)
  const firstSale = Math.round(exitPrice * share / 100)
  return [
    { monthly: firstPayout, proceeds: firstSale },
    { monthly: income - firstPayout, proceeds: exitPrice - firstSale },
  ].map(side => ({ ...side, result: side.monthly * months + side.proceeds - kiosk.price / 2 }))
}

// Ana before she quits. The two blocks pay her bills, but only just without the car wash.
export function exitCase() {
  const game = createGame([ana])
  const block = large.find(a => a.name === 'Eight-unit apartments' && a.price === 13500)!
  const wash = large.find(a => a.name === 'Car wash' && a.price === 9200)!
  Object.assign(game.players[0], { cash: 24000, assets: [block, block, wash] })
  const player = startCase(game).players[0]
  const month = (lost: number) => quitting({ ...player,
    assets: [block, block, { ...wash, income: incomeScenario(wash, lost).received }] }).flow
  return { player, wash, month }
}

// Two businesses that cost about the same and earn about the same, until sales fall.
export const rivals = ['Courier depot', 'Climbing gym'].map(name => businesses.find(a => a.name === name)!)
export const badYear = -10
export function businessMonth(a: Holding, change = 0) {
  const month = trading({ market: 100, trends: {} }, a, change)
  return { ...month, left: month.profit - interest(a) }
}
