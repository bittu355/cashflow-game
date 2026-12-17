export type Holding = {
  name: string
  kind: 'Property' | 'Business' | 'Shares'
  price: number
  income: number
  mortgage: number
  boughtAt?: number
  club?: boolean
  special?: 'deposit' | 'land' | 'startup' | 'partner' | 'restoration'
  units?: number
  security?: number
  remaining?: number
  trial?: boolean
  level?: number
}

// Price is cash due at closing. Mortgage is the attached debt, including business loans.
function asset(
  name: string,
  kind: Holding['kind'],
  price: number,
  income: number,
  mortgage = 0,
  extra: Partial<Holding> = {},
): Holding {
  return { name, kind, price, income, mortgage, ...extra }
}

export const small = [
  asset('Pier lockers', 'Business', 1200, 75),
  asset('Lighthouse deposit', 'Shares', 1500, 40, 0, { special: 'deposit' }),
  asset('Oyster nursery', 'Business', 900, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Kayak rentals', 'Business', 2200, 210, 3000),
  asset('Salt marsh plot', 'Property', 1950, 0, 0, { special: 'land' }),
  asset('Garden flat', 'Property', 2700, 295, 5000),
  asset('Photo booth', 'Business', 1800, 105),
  asset('Parking spaces', 'Property', 2400, 190, 3000),
  asset('Station kiosk', 'Property', 3100, 310, 4600),
  asset('Boathouse', 'Property', 1900, 190, 3900),
  asset('Boardwalk arcade', 'Business', 3500, 340, 5000),
  asset('Tidepool maps', 'Business', 1100, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Slipway workshop', 'Property', 1400, 0, 4800, { special: 'restoration', remaining: 2 }),
  asset('Tea bar share', 'Business', 2600, 215, 0, { special: 'partner' }),
]
export const large = [
  asset('Market hall', 'Property', 6400, 830, 16000),
  asset('Old town duplex', 'Property', 4800, 705, 12000),
  asset('Coffee roastery', 'Business', 5200, 605, 8000),
  asset('Cedar apartments', 'Property', 13500, 2330, 38000),
  asset('Waterfront loft', 'Property', 5500, 735, 15000),
  asset('Bike share network', 'Business', 7600, 1060, 18000),
  asset('Fish market stalls', 'Property', 4100, 505, 9000),
  asset('Harbor ferry line', 'Business', 9200, 1305, 16000),
  asset('Canal cottages', 'Property', 8500, 980, 15500),
  asset('Bakery block', 'Property', 5900, 620, 10500),
  asset('North pier land', 'Property', 5400, 0, 0, { special: 'land' }),
  asset('Ice plant stake', 'Business', 6800, 780, 0, { special: 'partner' }),
  asset('Dockyard rentals', 'Property', 11000, 2070, 42000),
  asset('Laundry network', 'Business', 9800, 1390, 15000),
]

// Each address has one concession for the whole table, not a repeatable purchase.
export const ventures = [
  asset('Offshore wind farm', 'Business', 42000, 5300),
  asset('Reef ferry fleet', 'Business', 75000, 8600),
  asset('Cold storage network', 'Business', 96000, 11200),
  asset('Island air service', 'Business', 68000, 14500, 0, { trial: true }),
  asset('Drydock works', 'Business', 112000, 12600),
  asset('Marine cable company', 'Business', 138000, 16400),
]
export const developments = [
  asset('Clifftop lodge', 'Property', 44000, 8800, 0, { trial: true }),
  asset('City tram trust', 'Shares', 32000, 3800),
  asset('Shipyard studios', 'Property', 48000, 6100),
  asset('Marina hotel', 'Property', 99000, 13200),
  asset('Freight terminal', 'Property', 128000, 15900),
  asset('Estuary rail fund', 'Shares', 63000, 7400),
]

export const concessions = ventures.flatMap((v, i) => [v, developments[i]])
export const marketLevels = [78, 89, 100, 111, 122]
export const propertyFee = 2
export const counterPoints = 8

export function quote(asset: Holding, market: number, premium = 0, fixedOffer?: number) {
  const purchasePrice = asset.price + asset.mortgage
  const marketValue = Math.round((purchasePrice * market) / (asset.boughtAt ?? 100))
  const offer = fixedOffer ?? Math.round((marketValue * (100 + premium)) / 100)
  const fee = asset.kind === 'Property' ? Math.round((offer * propertyFee) / 100) : 0
  const proceeds = offer - fee - asset.mortgage
  return { marketValue, premium, offer, fee, proceeds, profit: proceeds - asset.price }
}
