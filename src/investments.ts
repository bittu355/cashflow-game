import {
  accounts,
  availableCredit,
  changes,
  creditCost,
  finances,
  milestones,
  net,
  roundLoan,
  saleQuote,
  service,
} from './game.ts'
import type { Game, Holding, Player } from './game.ts'

// Keep the stories out of saved games and multiplayer snapshots.
export const stories: Record<string, [string, string]> = {
  'Lighthouse deposit': [
    'A certificate of deposit pays interest each month. Redeem it at face value in Finances.',
    'This is liquid but pays less than most operating businesses.',
  ],
  'Oyster nursery': [
    'New beds need two paydays to mature. If successful they generate a monthly payout.',
    'There is a one in four chance of losing the entire investment at the trial.',
  ],
  'Tidepool maps': [
    'The ferry operator is testing a navigation app. A successful trial earns a licensing fee.',
    'A failed trial leaves nothing to sell. You can lose all the cash invested.',
  ],
  'Salt marsh plot': [
    'The marsh pays no rent. A planning decision may bring a buyer willing to pay more.',
    'You could wait a long time, and selling land still incurs closing costs.',
  ],
  'North pier land': [
    'The vacant plot generates no rent. A change in land use may attract a rail operator.',
    'The project may never receive permission while you own the site.',
  ],
  'Slipway workshop': [
    'Pay interest through two paydays of repairs. Once open the workshop collects $315 in rent.',
    'A forced sale before opening means paying interest without collecting any rent.',
  ],
  'Tea bar share': [
    'A limited partnership pays a share of profits without a day job.',
    'The family can buy you out at a gain or a loss, ending your income.',
  ],
  'Ice plant stake': [
    'A limited partnership earns a share of the ice plant’s income.',
    'You cannot block a buyout by the other partners.',
  ],
  'Cedar apartments': [
    'Eight apartments bring a combined rent and a single large loan.',
    'Repairs can interrupt rent while interest remains due.',
  ],
  'Dockyard rentals': [
    'Twelve workers rent flats close to the yard. The lender takes interest each month.',
    'A slowdown at the yard can hurt many tenants at once.',
  ],
  'Laundry network': [
    'Four self-service laundries share technicians and collect cash around the clock.',
    'Loan payments continue during outages.',
  ],
  'Boardwalk arcade': [
    'The arcade collects game fees. The seller finances the equipment.',
    'Quiet weather can hurt foot traffic while equipment interest still comes due.',
  ],
  'Pier lockers': [
    'Visitors pay to store luggage while exploring the waterfront.',
    'A quiet tourist season can leave lockers empty while you still owe pier rent.',
  ],
  'Harbor index fund': [
    'One purchase gives you a stake in a group of companies. Their distributions pay you.',
    'A fund spreads company risk but cannot prevent a market-wide decline. Distributions can fall.',
  ],
  'Solar cooperative': [
    'Members own rooftop panels together and share proceeds from selling electricity.',
    'A change in utility prices or an inverter failure can reduce the payout.',
  ],
  'Kayak rentals': [
    'A beach kiosk earns rental fees from visitors who want to paddle the bay.',
    'Rough weather cuts rental days. Storage, insurance and equipment replacement still cost money.',
  ],
  'Ferry dividends': [
    'You own shares in the ferry operator, not a boat. Your income is a share of its profits.',
    'Fuel prices or a costly refit could lead the operator to suspend dividends.',
  ],
  'Garden flat': [
    'A tenant rents a small apartment. You put down cash and finance the rest.',
    'An empty month means no rent, but the lender still expects interest.',
  ],
  'Photo booth': [
    'An automated booth sells souvenir prints to visitors on the promenade.',
    'A broken printer can stop sales altogether until a technician arrives.',
  ],
  'Parking spaces': [
    'Commuters lease reserved spaces near the ferry terminal.',
    'New transit routes could cut demand while maintenance and loan costs continue.',
  ],
  'Market hall': [
    'Local vendors rent covered stalls. You collect rent and pay interest on the building.',
    'Several tenants could leave at once if customer traffic shifts to another neighborhood.',
  ],
  'Old town duplex': [
    'Two households rent separate units in one financed building.',
    'A vacancy in one unit can cut rent in half. Both units depend on the same roof.',
  ],
  'Coffee roastery': [
    'The roastery buys green beans, roasts them and supplies local cafés.',
    'Bean prices can rise faster than wholesale contracts allow you to raise prices.',
  ],
  'Tidal energy trust': [
    'You buy units in a trust that distributes income from power projects.',
    'Turbine repairs and changing electricity contracts can reduce distributions.',
  ],
  'Waterfront loft': [
    'You rent out a loft near the marina. The tenant pays rent; you cover the mortgage interest.',
    'Flood insurance, repairs and time between tenants can eat into rental income.',
  ],
  'Bike share network': [
    'Riders pay for short trips between docking stations across town.',
    'Bikes need repairs and redistribution. A second network also exposes you to the same weather risk.',
  ],
  'Fish market stalls': [
    'Seafood merchants lease your refrigerated space at the docks.',
    'A refrigeration failure could cost you rent and create a large repair bill.',
  ],
  'Harbor ferry line': [
    'You own an operating business that sells tickets on a commuter route.',
    'Crew, fuel and inspections cost money even when passenger numbers fall.',
  ],
  'Offshore wind farm': [
    'A coastal turbine project earns money by supplying electricity to the grid.',
    'A damaged turbine can be expensive to reach and slow to repair.',
  ],
  'Clifftop lodge': [
    'A successful licence hearing lets guests book rooms at your coastal lodge.',
    'Off-season vacancies can leave too little income to cover interest and staffing.',
  ],
  'City tram trust': [
    'Your units receive distributions from a portfolio of tram concessions.',
    'Fare limits, maintenance costs and contract renewals affect what the trust can distribute.',
  ],
  'Shipyard studios': [
    'Artists rent converted workshops in a former shipyard.',
    'Renovation overruns and safety upgrades can delay the first rent payment.',
  ],
  'Station kiosk': [
    'A breakfast vendor rents your counter by the ticket office.',
    'Station construction could divert commuters away from the kiosk.',
  ],
  Boathouse: [
    'A rowing club pays to store boats and use the slipway.',
    'If the club loses its members you may wait months for a replacement tenant.',
  ],
  'Canal cottages': [
    'The hospital rents a row of small homes for staff working shifts.',
    'One lease covers every cottage. Losing it means losing all the rent at once.',
  ],
  'Bakery block': [
    'Three street-level tenants pay rent on the same corner.',
    'A change in foot traffic could hurt all three tenants together.',
  ],
  'Reef ferry fleet': [
    'Connecting five islands brings in monthly passes and tourist fares.',
    'One closed channel can disrupt transfers across the entire fleet.',
  ],
  'Cold storage network': [
    'Exporters pay for refrigerated space across a network of ports.',
    'An energy price spike can eat through fixed-price storage contracts.',
  ],
  'Island air service': [
    'You take over regional routes, selling seats and cargo capacity.',
    'Grounded aircraft still need crews, storage and expensive service.',
  ],
  'Drydock works': [
    'Shipowners pay for hull inspections and scheduled overhauls.',
    'One delayed repair can block the dock and push back several jobs.',
  ],
  'Marine cable company': [
    'Network operators lease capacity on your island internet links.',
    'An undersea cable break needs a specialist vessel before service can resume.',
  ],
  'Marina hotel': [
    'A hotel operator leases the whole property, including the restaurant.',
    'A quiet season could put the operator behind on rent.',
  ],
  'Freight terminal': [
    'Carriers lease loading bays, cranes and storage space along the east pier.',
    'A shipping slowdown can leave loading bays empty.',
  ],
  'Estuary rail fund': [
    'Freight trains pay for track access. The fund distributes its share of those fees.',
    'A bridge closure can cut access fees while repairs absorb the reserve.',
  ],
}

export function purchasePreview(player: Player, asset: Holding, fee = 0) {
  const shortfall = Math.max(0, asset.price + fee - player.cash)
  const loan = roundLoan(shortfall)
  const canFinance = loan > 0 && loan <= availableCredit(player)
  const cash = player.cash + (canFinance ? loan : 0) - asset.price - fee
  const projected = {
    ...player,
    cash,
    credit: player.credit + (canFinance ? loan : 0),
    assets: [...player.assets, asset],
  }
  const progress = milestones(projected)
  return {
    cash,
    progress,
    after: finances(projected),
    entries: changes(accounts(player), accounts(projected)),
    shortfall,
    canFinance,
    loan,
    increase: net(asset) - (canFinance ? creditCost(loan) : 0),
  }
}

export function salePreview(game: Game, index: number, exchange = false) {
  const player = game.players[game.active]
  const sale = saleQuote(game, index)
  const replacement = exchange ? game.swap : undefined
  const cash = player.cash + sale.proceeds - (replacement?.price ?? 0)
  const projected = { ...player, cash, assets: player.assets.filter((_, i) => i !== index) }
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
  return { received, remaining: received - service(asset.mortgage) }
}
