import { accounts, changes, creditCost, finances, net, salePrice, service } from './game.ts'
import type { Game, Holding, Player } from './game.ts'

// Keep the stories out of saved games and multiplayer snapshots.
export const stories: Record<string, [string, string]> = {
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
    'Guests book rooms at your financed coastal lodge.',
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
}

export function purchasePreview(player: Player, asset: Holding) {
  const shortfall = Math.max(0, asset.price - player.cash)
  const loan = Math.ceil(shortfall / 500) * 500
  const canFinance = loan > 0 && player.freeAt === null && player.credit + loan <= 6000
  const cash = player.cash + (canFinance ? loan : 0) - asset.price
  const projected = {
    ...player,
    cash,
    credit: player.credit + (canFinance ? loan : 0),
    assets: [...player.assets, asset],
  }
  return {
    cash,
    after: finances(projected),
    entries: changes(accounts(player), accounts(projected)),
    shortfall,
    canFinance,
    loan,
    increase: net(asset) - (canFinance ? creditCost(loan) : 0),
  }
}

export function salePreview(game: Game, index: number) {
  const player = game.players[game.active]
  const asset = player.assets[index]
  const proceeds = salePrice(game, asset)
  const cash = player.cash + proceeds
  const projected = { ...player, cash, assets: player.assets.filter((_, i) => i !== index) }
  return {
    proceeds,
    cash,
    after: finances(projected),
    profit: proceeds - asset.price,
    entries: changes(accounts(player), accounts(projected)),
  }
}

export function incomeScenario(asset: Holding, lossPercent: number) {
  const received = Math.round((asset.income * (100 - lossPercent)) / 100)
  return { received, remaining: received - service(asset.mortgage) }
}
