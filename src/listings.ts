export type Holding = {
  name: string
  kind: 'Property' | 'Business' | 'Shares'
  price: number
  income: number
  mortgage: number
  boughtAt?: number
  club?: boolean
}

// price is cash due at closing, not the full value of a financed building.
function asset(
  name: string,
  kind: Holding['kind'],
  price: number,
  income: number,
  mortgage = 0,
): Holding {
  return { name, kind, price, income, mortgage }
}

export const small = [
  asset('Pier lockers', 'Business', 1200, 75),
  asset('Harbor index fund', 'Shares', 800, 30),
  asset('Solar cooperative', 'Shares', 1600, 80),
  asset('Kayak rentals', 'Business', 2200, 150),
  asset('Ferry dividends', 'Shares', 1100, 50),
  asset('Garden flat', 'Property', 2700, 295, 5000),
  asset('Photo booth', 'Business', 1800, 105),
  asset('Parking spaces', 'Property', 2400, 190, 3000),
  asset('Station kiosk', 'Property', 3100, 310, 4600),
  asset('Boathouse', 'Property', 1900, 190, 3900),
]
export const large = [
  asset('Market hall', 'Property', 6400, 830, 16000),
  asset('Old town duplex', 'Property', 4800, 580, 12000),
  asset('Coffee roastery', 'Business', 5200, 345),
  asset('Tidal energy trust', 'Shares', 3800, 175),
  asset('Waterfront loft', 'Property', 5500, 735, 15000),
  asset('Bike share network', 'Business', 7600, 555),
  asset('Fish market stalls', 'Property', 4100, 425, 9000),
  asset('Harbor ferry line', 'Business', 9200, 805),
  asset('Canal cottages', 'Property', 8500, 980, 15500),
  asset('Bakery block', 'Property', 5900, 620, 10500),
]
export const ventures = [
  asset('Offshore wind farm', 'Business', 11500, 1120),
  asset('Reef ferry fleet', 'Business', 16500, 1710),
  asset('Cold storage network', 'Business', 22000, 2520),
  asset('Island air service', 'Business', 32000, 3780),
  asset('Drydock works', 'Business', 25500, 2970),
  asset('Marine cable company', 'Business', 38000, 4280),
]
export const developments = [
  asset('Clifftop lodge', 'Property', 12500, 1690, 20000),
  asset('City tram trust', 'Shares', 8500, 710),
  asset('Shipyard studios', 'Property', 9800, 1220, 14000),
  asset('Marina hotel', 'Property', 24500, 3780, 53000),
  asset('Freight terminal', 'Property', 30000, 4890, 66000),
  asset('Estuary rail fund', 'Shares', 18000, 1640),
]

export const propertyListings = [...small, ...large].filter((a) => a.kind === 'Property')
export const marketLevels = [86, 93, 100, 107, 114]
export const propertyFee = 2
export const counterPoints = 8

export function quote(asset: Holding, market: number, premium = 0) {
  const purchasePrice = asset.price + asset.mortgage
  const marketValue = Math.round((purchasePrice * market) / (asset.boughtAt ?? 100))
  const offer = Math.round((marketValue * (100 + premium)) / 100)
  const fee = asset.kind === 'Property' ? Math.round((offer * propertyFee) / 100) : 0
  const proceeds = offer - fee - asset.mortgage
  return { marketValue, premium, offer, fee, proceeds, profit: proceeds - asset.price }
}
