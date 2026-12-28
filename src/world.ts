import { interest, money } from './economy.ts'
import { note } from './events.ts'
import type { Game, Player } from './game.ts'
import type { Holding } from './listings.ts'
import { tale } from './tales.ts'
import type { Story } from './tales.ts'

export const sectors = {
  food: 'Food', space: 'Space', leisure: 'Leisure', care: 'Care', goods: 'Goods', energy: 'Energy',
} as const
export type Sector = keyof typeof sectors

// Costs already include the manager. Run the place yourself and that wage is yours.
const site = (name: string, sector: Sector, price: number, mortgage: number, sales: number, costs: number, wage: number): Holding => ({
  name, kind: 'Business', price, mortgage, rate: 1, income: sales - costs, sector, sales, costs, wage,
})
// Three addresses in each part of town, in the order you walk past them.
export const businesses = [
  site('Corner bakery', 'food', 14000, 26000, 14500, 13300, 2800),
  site('Co-working floor', 'space', 38000, 82000, 15000, 12000, 3000),
  site('Boutique hotel', 'leisure', 95000, 260000, 58000, 50200, 6000),
  site('Nursery school', 'care', 30000, 60000, 24000, 21900, 3600),
  site('Climbing gym', 'leisure', 20000, 45000, 13000, 11250, 3000),
  site('Dental practice', 'care', 70000, 130000, 38000, 33300, 5400),
  site('Self-storage park', 'space', 80000, 120000, 8200, 3800, 2200),
  site('Courier depot', 'goods', 24000, 50000, 32000, 30000, 3400),
  site('Packaging plant', 'goods', 110000, 240000, 74000, 65400, 6800),
  site('Solar farm', 'energy', 60000, 90000, 4200, 900, 0),
  site('Farm restaurant', 'food', 26000, 48000, 21000, 18900, 3200),
  site('Forest campsite', 'leisure', 17000, 28000, 6400, 5050, 2400),
]
export const branches = 2

export const swing = (g: Pick<Game, 'market' | 'trends'>, sector: Sector) =>
  Math.round((g.market - 100) / 2) + (g.trends?.[sector] ?? 0)
// Rent and wages do not shrink with the queue: costs move half as far as sales.
export function trading(g: Pick<Game, 'market' | 'trends'>, a: Holding, extra = 0) {
  const percent = swing(g, a.sector!) + extra
  const sales = Math.round(a.sales! * (100 + percent) / 100)
  const costs = Math.round(a.costs! * (100 + percent / 2) / 100)
  return { percent, sales, costs, profit: sales - costs }
}
// Only one branch saves a manager's wage, even after selling the first branch.
export function pricedAssets(g: Game, assets: Holding[], runs?: string) {
  return assets.map(a => {
    if (!a.sector) return a
    const mine = runs === a.name
    if (mine) runs = undefined
    return { ...a, income: trading(g, a).profit + (mine ? a.wage! : 0) }
  })
}
export function reprice(g: Game) {
  for (const p of g.players) p.assets = pricedAssets(g, p.assets, p.runs)
}

type Buyers = 'food' | 'leisure' | 'care' | 'goods' | 'any'
export type News = { story: Story } & (
  { sector: Sector; percent: number } | { economy: number } | { buyer: Buyers; premium: number }
)
export const headlines: News[] = [
  { sector: 'food', percent: -15, story: tale('bakery', 'Flour doubles in price', 'A failed harvest sends flour, butter and oil up. Everyone who sells food keeps less of each sale.') },
  { sector: 'food', percent: 15, story: tale('dining', 'Everyone eats out again', 'Tables are booked for weeks. Anyone who can cook is turning people away.') },
  { sector: 'space', percent: 15, story: tale('cowork', 'Firms hand back their leases', 'Small companies are giving up offices. They want a desk by the day and a lock-up for the rest.') },
  { sector: 'space', percent: -15, story: tale('cowork', 'Back to head office', 'The big employers want everyone at their own desk again. Shared floors go quiet by Thursday.') },
  { sector: 'leisure', percent: 20, story: tale('campsite', 'A summer that won’t end', 'It is warm in October. Beds, tents and climbing walls are full every weekend.') },
  { sector: 'leisure', percent: -20, story: tale('travel', 'Cheap flights are back', 'A fare war fills the airport. Families swap a weekend nearby for a week abroad.') },
  { sector: 'care', percent: 15, story: tale('clinic', 'The waiting list doubles', 'Public waiting lists have doubled. People who can pay are ringing round.') },
  { sector: 'care', percent: -10, story: tale('nursery', 'New rules on staffing', 'Each carer may look after fewer people from today. The rule is a good one, and it costs money.') },
  { sector: 'goods', percent: 20, story: tale('delivery', 'Online orders break the record', 'Every doorstep has a parcel on it. Vans go out twice a day and boxes run short.') },
  { sector: 'goods', percent: -20, story: tale('delivery', 'Fuel jumps overnight', 'Diesel is up by a third. The contracts were signed at the old price.') },
  { sector: 'energy', percent: 25, story: tale('solar', 'Power prices soar', 'A cold snap and a broken pipeline. Anyone selling electricity is having a very good year.') },
  { sector: 'energy', percent: -20, story: tale('solar', 'The grid caps what it pays', 'The regulator limits what small producers can charge. The sun is still free. The cable is not.') },
  { economy: 78, story: tale('bank', 'Rates go up again', 'Loans cost more, so people spend less. Trade slows for every business in the country.') },
  { economy: 122, story: tale('shops', 'People are spending', 'Wages are up and so is confidence. Tills are busy from one end of the country to the other.') },
  { buyer: 'food', premium: 40, story: tale('bakery', 'A food chain comes shopping', '') },
  { buyer: 'leisure', premium: 35, story: tale('hotel', 'A holiday group wants more places', '') },
  { buyer: 'care', premium: 35, story: tale('clinic', 'A care group is expanding', '') },
  { buyer: 'goods', premium: 40, story: tale('factory', 'A rival wants your round', '') },
  { buyer: 'any', premium: 25, story: tale('bank', 'An investor with cash to spend', '') },
]

export const favours = 3
export type Life = { story: Story; cost?: number; gain?: number; monthly?: number; rest?: true; offer?: { cost?: number; monthly?: number } }
export const lifeCards: Life[] = [
  { story: tale('house', 'The bigger house', 'Everyone says you have earned it. A longer drive, a second bathroom and bills to match, every month from now on.'), offer: { monthly: 900 } },
  { story: tale('travel', 'A summer without an alarm', 'You could take the whole summer off with the people you love. It costs money now, and you come back rested.'), offer: { cost: 6000 } },
  { story: tale('charity', 'The night shelter needs a roof', 'One more storm and it closes. Pay for the roof and half the town will owe you a favour.'), offer: { cost: 5000 } },
  { story: tale('clinic', 'Flat on your back', 'You lift one box too many. The doctor says six months of rest, and she means it.'), rest: true },
  { story: tale('clinic', 'A call from your mother', 'She needs an operation and does not want to wait a year for it. You pay before she finishes the sentence.'), cost: 7000 },
  { story: tale('party', 'Your best friend gets married', 'You said you would pay for the band. You did not know there were eleven of them.'), cost: 3200 },
  { story: tale('school', 'Somebody has to pay for college', 'The offer letter is on the fridge. The first year’s fees are due on Friday.'), cost: 5500 },
  { story: tale('lawsuit', 'A wet floor and no sign', 'Someone slipped, and someone has a lawyer. You settle before it gets to court.'), cost: 8000 },
  { story: tale('moving', 'Dad moves in', 'He cannot manage the stairs any more. He takes the back room, the good chair and the remote.'), monthly: 350 },
  { story: tale('partnership', 'Paid back, years late', 'An old colleague repays the money you had written off. There is a very long letter with it.'), gain: 5000 },
  { story: tale('payday', 'A letter from the tax office', 'You open it with one eye closed. You paid too much last year.'), gain: 4000 },
]

export const homesFor: Record<string, [Story, Story]> = {
  'Corner bakery': [tale('bakery', 'The baker wants to sleep in', 'After thirty years of four o’clock starts the baker is done. The queue is loyal, the ovens are old and the margins are thin.'), tale('bakery', 'A second oven', 'The shop across town is empty and the queue here is out of the door.')],
  'Co-working floor': [tale('cowork', 'Forty desks and good coffee', 'A software firm outgrew this floor and left the furniture. Freelancers already pay by the month.'), tale('cowork', 'The floor above', 'The accountants upstairs are moving out. There is a waiting list for desks.')],
  'Boutique hotel': [tale('hotel', 'Twenty-two rooms by the station', 'The family who built it cannot agree on anything except the price. The loan is large and so is the payroll.'), tale('hotel', 'The building next door', 'Knock through one wall and you have twice the rooms.')],
  'Nursery school': [tale('nursery', 'A garden full of wellies', 'The head teacher is retiring and wants someone who will keep the staff. Every place is taken until next year.'), tale('nursery', 'A second gate', 'There are sixty names on the waiting list and an empty hall down the road.')],
  'Climbing gym': [tale('climbing', 'Chalk on everything', 'Two friends built a climbing wall in an old bus garage. One of them is having twins.'), tale('climbing', 'A second wall', 'Saturday mornings are full by nine. There is another garage across the yard.')],
  'Dental practice': [tale('clinic', 'Two chairs, one long list', 'The dentists want to be dentists, not landlords. They will stay on if someone else runs the business.'), tale('clinic', 'Two more chairs', 'The surgery next door is free and the diary is full until spring.')],
  'Self-storage park': [tale('garages', 'Three hundred locked doors', 'People pay every month to keep what they cannot throw away. It costs a lot to buy and very little to run.'), tale('garages', 'The field behind the fence', 'Every unit is let. The planners have already said yes to the next row.')],
  'Courier depot': [tale('delivery', 'Twelve vans and a tight margin', 'The round is busy and the contracts are signed. Almost every dollar that comes in goes back out on wages and fuel.'), tale('delivery', 'A depot in the next town', 'A retailer wants the same service thirty miles away.')],
  'Packaging plant': [tale('factory', 'The factory that makes boxes', 'Nobody thinks about boxes, which is why nobody else has made an offer. Ninety people work here.'), tale('factory', 'A second line', 'The order book is full until next year. Another line would double it.')],
  'Solar farm': [tale('solar', 'A field that sells sunshine', 'The panels are up and the grid has signed. There is no manager, no queue and nothing to do but clean the glass.'), tale('solar', 'The next field over', 'The neighbour is tired of sheep. The cable is already there.')],
  'Farm restaurant': [tale('farm', 'Lunch in the barn', 'People drive an hour for the pie. The chef would like someone else to do the paperwork.'), tale('farm', 'The barn next door', 'Sundays are booked for two months. There is a second barn and a second chef.')],
  'Forest campsite': [tale('campsite', 'Thirty pitches under the pines', 'It is full all summer and silent all winter. The owner wants to see Lisbon.'), tale('campsite', 'The far side of the lake', 'Thirty more pitches, the same warden and the same sunset.')],
}

const pays = (n: number) => `${n < 0 ? 'costs' : 'makes'} ${money(Math.abs(n))} a month after its loan.`
export const afterLoan = (g: Game, a: Holding) => {
  const text = pays(trading(g, a).profit - interest(a))
  return text[0].toUpperCase() + text.slice(1)
}
export const income = (p: Player, sector?: Sector) => p.assets.filter((a) => a.sector && (!sector || a.sector === sector))
  .map((a) => `${a.name} now ${pays(a.income - interest(a))}`)

export function shift(g: Game, sector: Sector, percent: number) {
  const before = g.trends?.[sector] ?? 0
  const after = Math.max(-30, Math.min(30, before + percent))
  if (before === after) return 0
  g.trends = { ...g.trends, [sector]: after }
  note(g, after > before ? 'boom' : 'slump')
  reprice(g)
  return after - before
}
