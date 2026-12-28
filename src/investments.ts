import {
  accounts,
  availableCredit,
  changes,
  creditCost,
  finances,
  interest,
  quitting,
  saleQuote,
} from './game.ts'
import type { Game, Holding, Player } from './game.ts'
import { balance, combinedEntries, funding } from './deals.ts'
import { pricedAssets } from './world.ts'

// Keep the stories out of saved games and multiplayer snapshots.
export const stories: Record<string, [string, string]> = {
  'Vending machines': [
    'Snack and drink machines earn a little from every sale. A supplier restocks them for you.',
    'A quiet month or a broken machine means no sales until it is fixed.',
  ],
  'Certificate of deposit': [
    'A certificate of deposit pays interest each month. Redeem it at face value in Finances.',
    'This is liquid but pays less than most operating businesses.',
  ],
  'Online shop': [
    'A new online shop needs two paydays to find customers. If it does, it pays you every month.',
    'There is a one in four chance of losing the entire investment at the trial.',
  ],
  'Mobile app': [
    'The city is testing a timetable app. A successful trial earns a licensing fee each month.',
    'A failed trial leaves nothing to sell. You can lose all the cash invested.',
  ],
  'Ten acres of land': [
    'Empty land pays no rent. A planning decision may bring a builder willing to pay far more.',
    'You could wait a long time, and selling land still incurs closing costs.',
  ],
  'Twenty acres of land': [
    'The vacant plot generates no rent. A change in land use may attract a rail operator.',
    'The project may never receive permission while you own the site.',
  ],
  'Fixer-upper house': [
    'Pay interest through two paydays of repairs. Once finished the house collects $315 in rent.',
    'A forced sale before the work is done means paying interest without collecting any rent.',
  ],
  'Café partnership': [
    'A limited partnership pays a share of the café’s profits without a day job.',
    'The family can buy you out at a gain or a loss, ending your income.',
  ],
  'Clinic partnership': [
    'A limited partnership earns a share of the rent the clinic pays for its building.',
    'You cannot block a buyout by the other partners.',
  ],
  'Eight-unit apartments': [
    'Eight apartments bring a combined rent and a single large loan.',
    'Repairs can interrupt rent while interest remains due.',
  ],
  'Twelve-unit apartments': [
    'Twelve workers rent flats close to the factory. The lender takes interest each month.',
    'A slowdown at the factory can hurt many tenants at once.',
  ],
  'Apartment complex': [
    'Twenty-four households pay rent on one site with a manager on the premises.',
    'The loan is large. A few empty flats can take most of what is left after interest.',
  ],
  Laundromat: [
    'A self-service laundromat collects coins around the clock. The seller finances the machines.',
    'Loan payments continue when machines are out of order.',
  ],
  'Game arcade': [
    'The arcade collects game fees. The seller finances the equipment.',
    'A wet summer keeps people at home while equipment interest still comes due.',
  ],
  'Whole market fund': [
    'One purchase gives you a stake in a group of companies. Their distributions pay you.',
    'A fund spreads company risk but cannot prevent a market-wide decline. Distributions can fall.',
  ],
  'Solar cooperative': [
    'Members own rooftop panels together and share proceeds from selling electricity.',
    'A change in utility prices or an inverter failure can reduce the payout.',
  ],
  'Food cart': [
    'A food cart with a regular pitch sells lunches to park visitors and office workers.',
    'Rain cuts trading days. The pitch fee, insurance and equipment loan still cost money.',
  ],
  'Two-bed condo': [
    'A tenant rents a two-bedroom condo. You put down cash and finance the rest.',
    'An empty month means no rent, but the lender still expects interest.',
  ],
  'Coffee kiosk': [
    'A small kiosk sells coffee to commuters and pays you a share of each morning’s takings.',
    'A broken machine can stop sales altogether until a technician arrives.',
  ],
  'Parking spaces': [
    'Commuters lease reserved spaces near the station.',
    'New transit routes could cut demand while maintenance and loan costs continue.',
  ],
  'Starter house': [
    'A family rents an older three-bedroom house. The rent covers the mortgage interest with some to spare.',
    'An old boiler or roof can take several months of rent in one bill.',
  ],
  'Studio flat': [
    'A single tenant rents a one-room flat near the shops and the college.',
    'Tenants move often. Each gap is a month of interest with no rent.',
  ],
  'One-bed condo': [
    'A single tenant rents a one-bedroom condo. You put down cash and finance the rest.',
    'A small flat lets quickly but tenants move on often, leaving gaps with no rent.',
  ],
  'Ice cream van': [
    'An ice cream van works a regular round of streets, parks and school gates.',
    'A cool summer melts the takings while the freezer loan stays the same.',
  ],
  Triplex: [
    'Three households rent separate homes in one converted house.',
    'One staircase and one roof serve all three. A repair to either affects every tenant.',
  ],
  'Courier franchise': [
    'A delivery franchise is paid per parcel. A manager runs the depot and the drivers.',
    'Fuel, vans and wages rise with the workload, and the franchise fee comes first.',
  ],
  'Family house': [
    'A three-bedroom house with a garden rents to a family on a long lease.',
    'One tenant pays all the rent. If they leave, the whole income stops.',
  ],
  Fourplex: [
    'Four households rent separate homes in one financed building.',
    'Shared plumbing and one roof mean a single repair can affect every tenant.',
  ],
  Duplex: [
    'Two households rent separate units in one financed building.',
    'A vacancy in one unit can cut rent in half. Both units depend on the same roof.',
  ],
  'Sandwich shop': [
    'The shop sells lunches to nearby offices. A manager runs it day to day.',
    'Food prices can rise faster than you can raise the price of a sandwich.',
  ],
  'Three-bed house': [
    'You rent out a three-bedroom house near the school. The tenant pays rent and you cover the mortgage interest.',
    'Insurance, repairs and time between tenants can eat into rental income.',
  ],
  'Pizza franchise': [
    'You own a franchise. The brand supplies the recipes and advertising and takes a fee.',
    'Staff, ingredients and the franchise fee are due even in a slow month.',
  ],
  'Lock-up garages': [
    'Tradespeople and car owners rent garages by the month.',
    'A break-in or a leaking roof could cost you rent and a repair bill.',
  ],
  'Car wash': [
    'An automatic car wash earns a fee from every driver, with one attendant on site.',
    'Water, power and machine repairs cost money even when it rains all week.',
  ],
  'Rental cottages': [
    'The hospital rents a row of small homes for staff working shifts.',
    'One lease covers every cottage. Losing it means losing all the rent at once.',
  ],
  'Row of shops': [
    'Three street-level tenants pay rent on the same corner.',
    'A change in foot traffic could hurt all three tenants together.',
  ],
  'Bed and breakfast': [
    'Six guest rooms earn nightly rates. A manager handles bookings and breakfast.',
    'Rooms stand empty out of season while the loan and the manager still need paying.',
  ],
  'Self-storage units': [
    'Households and small firms rent lockable units by the month.',
    'A new competitor nearby can empty units faster than you can fill them.',
  ],
  'Corner bakery': [
    'Bread and cakes sell every morning. Most of the takings go on flour, wages and rent.',
    'Margins are thin. If sales fall by a tenth, more than half the profit goes.',
  ],
  'Co-working floor': [
    'Freelancers and small firms pay by the month for a desk.',
    'The rent is due whether the desks are taken or not.',
  ],
  'Boutique hotel': [
    'Twenty-two rooms earn a lot when they are full, and a large loan pays for them.',
    'A quiet season still has a full payroll and a full interest bill.',
  ],
  'Nursery school': [
    'Parents pay fees by the month and places are booked a year ahead.',
    'The law sets how many carers you need, so costs can rise overnight.',
  ],
  'Climbing gym': [
    'Members pay monthly and visitors pay at the door.',
    'People cancel the gym before they cancel anything else.',
  ],
  'Dental practice': [
    'Patients come back twice a year for life. The dentists stay on the payroll.',
    'If a dentist leaves, the patients often follow.',
  ],
  'Self-storage park': [
    'Hundreds of small rents and almost no staff.',
    'It costs a lot for what it earns, but it takes a very bad year to hurt it.',
  ],
  'Courier depot': [
    'Huge sales, and nearly all of them go on drivers, vans and fuel.',
    'The thinnest margin in town. A small dip in orders wipes out the profit.',
  ],
  'Packaging plant': [
    'Ninety people make boxes for every shop in the region.',
    'The biggest loan and the biggest wage bill you can take on.',
  ],
  'Solar farm': [
    'Panels sell power to the grid. There is nobody to manage.',
    'You sell at the price you are given.',
  ],
  'Farm restaurant': [
    'A busy barn with a good cook and a long drive.',
    'One bad winter for food prices and the profit is gone.',
  ],
  'Forest campsite': [
    'Pitches fill all summer. The warden lives on site.',
    'Nobody camps in the rain.',
  ],
}

export function purchasePreview(player: Player, asset: Holding, fee = 0, requestedLoan?: number) {
  const terms = funding(asset, player.cash, availableCredit(player), fee, requestedLoan)
  const projected = {
    ...player,
    cash: terms.cash,
    credit: player.credit + (terms.canFinance ? terms.loan : 0),
    assets: [...player.assets, asset],
  }
  return {
    ...terms,
    progress: quitting(projected),
    after: finances(projected),
    entries: changes(accounts(player), accounts(projected)),
  }
}

// The loan may already be on the books. Compare balances rather than subtracting interest twice.
export function dealPreview(game: Game, options: { seat?: number; fee?: number; loan?: number } = {}) {
  const seat = options.seat ?? game.referral?.to ?? game.active
  const player = game.players[seat]
  const asset = game.offers[0]
  const fee = options.fee ?? game.referral?.fee ?? 0
  const side = game.deal?.sides.find(s => s.seat === seat)
  const before = side?.before ?? balance(player)
  const preview = purchasePreview(player, asset, fee, options.loan)
  const credit = player.credit + (preview.canFinance ? preview.loan : 0)
  return {
    ...preview, asset, player, fee, before, credit,
    fromStart: !!side,
    possible: preview.cash >= 0 && (!options.loan || preview.canFinance),
    interest: creditCost(credit) - creditCost(before.credit),
    combined: preview.after.flow - before.flow,
    entries: combinedEntries(side?.entries, preview.entries),
  }
}

export type DealPreview = ReturnType<typeof dealPreview>

export function managementChange(game: Game, runs?: string) {
  const p = game.players[game.active]
  return finances({ ...p, runs, assets: pricedAssets(game, p.assets, runs) }).flow - finances(p).flow
}

export function salePreview(game: Game, index: number, exchange = false) {
  const player = game.players[game.active]
  const sale = saleQuote(game, index)
  const replacement = exchange ? game.swap : undefined
  const cash = player.cash + sale.proceeds - (replacement?.price ?? 0)
  const projected = { ...player, cash, assets: player.assets.filter((_, i) => i !== index) }
  if (player.assets[index].sector) projected.assets = pricedAssets(game, projected.assets, player.runs)
  if (replacement) projected.assets.push(replacement)
  return {
    ...sale,
    cash,
    after: finances(projected),
    entries: changes(accounts(player), accounts(projected)),
  }
}

export function incomeScenario(asset: Holding, lossPercent: number) {
  const received = asset.income - Math.round((asset.income * lossPercent) / 100)
  return { received, remaining: received - interest(asset) }
}
