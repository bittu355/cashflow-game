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

// Small deals cost $5,000 or less. Big deals need at least $6,000 down.
// Several cards share one name with different terms: a buyer for that kind of investment suits them all.
export const small = [
  asset('Vending machines', 'Business', 1200, 75),
  asset('Certificate of deposit', 'Shares', 1500, 40, 0, { special: 'deposit' }),
  asset('Online shop', 'Business', 900, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Food cart', 'Business', 2200, 210, 3000),
  asset('Ten acres of land', 'Property', 5000, 0, 0, { special: 'land' }),
  asset('Two-bed condo', 'Property', 2700, 295, 5000),
  asset('Coffee kiosk', 'Business', 1800, 105),
  asset('Parking spaces', 'Property', 2400, 190, 3000),
  asset('Starter house', 'Property', 3100, 310, 4600),
  asset('Studio flat', 'Property', 1900, 190, 3900),
  asset('Game arcade', 'Business', 3500, 340, 5000),
  asset('Mobile app', 'Business', 1100, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Fixer-upper house', 'Property', 1400, 0, 4800, { special: 'restoration', remaining: 2 }),
  asset('Café partnership', 'Business', 2600, 215, 0, { special: 'partner' }),
  asset('Family house', 'Property', 4100, 440, 7500),
  asset('One-bed condo', 'Property', 2200, 215, 4200),
  asset('Ice cream van', 'Business', 2800, 260, 3000),
  asset('Two-bed condo', 'Property', 1500, 240, 6200),
  asset('Two-bed condo', 'Property', 4000, 330, 4000),
  asset('Two-bed condo', 'Property', 500, 120, 7400),
  asset('One-bed condo', 'Property', 3000, 290, 3200),
  asset('Studio flat', 'Property', 1000, 150, 4500),
  asset('Starter house', 'Property', 400, 190, 7600),
  asset('Family house', 'Property', 5000, 520, 6000),
  asset('Certificate of deposit', 'Shares', 3000, 90, 0, { special: 'deposit' }),
  asset('Online shop', 'Business', 1600, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Mobile app', 'Business', 2400, 0, 0, { special: 'startup', remaining: 2 }),
  asset('Ten acres of land', 'Property', 3000, 0, 0, { special: 'land' }),
  asset('Vending machines', 'Business', 2000, 140),
  asset('Food cart', 'Business', 1200, 190, 4000),
  asset('Parking spaces', 'Property', 3600, 240, 1500),
  asset('Fixer-upper house', 'Property', 2300, 0, 3000, { special: 'restoration', remaining: 2 }),
]
export const large = [
  asset('Fourplex', 'Property', 8400, 830, 14000),
  asset('Duplex', 'Property', 7600, 705, 9200),
  asset('Sandwich shop', 'Business', 7500, 605, 5700),
  asset('Eight-unit apartments', 'Property', 13500, 2330, 38000),
  asset('Three-bed house', 'Property', 8000, 735, 12500),
  asset('Pizza franchise', 'Business', 7600, 1060, 18000),
  asset('Lock-up garages', 'Property', 7500, 505, 5600),
  asset('Car wash', 'Business', 9200, 1305, 16000),
  asset('Rental cottages', 'Property', 8500, 980, 15500),
  asset('Row of shops', 'Property', 7800, 620, 8600),
  asset('Twenty acres of land', 'Property', 12000, 0, 0, { special: 'land' }),
  asset('Clinic partnership', 'Business', 6800, 780, 0, { special: 'partner' }),
  asset('Twelve-unit apartments', 'Property', 11000, 2070, 42000),
  asset('Laundromat', 'Business', 9800, 1390, 15000),
  asset('Bed and breakfast', 'Business', 12000, 1650, 20000),
  asset('Apartment complex', 'Property', 24000, 4150, 72000),
  asset('Self-storage units', 'Property', 16000, 2300, 26000),
  asset('Triplex', 'Property', 9000, 880, 13000),
  asset('Courier franchise', 'Business', 10500, 1350, 15000),
  asset('Three-bed house', 'Property', 6000, 640, 14000),
  asset('Three-bed house', 'Property', 9500, 820, 9000),
  asset('Three-bed house', 'Property', 6500, 300, 16500),
  asset('Rental cottages', 'Property', 11000, 1150, 12000),
  asset('Duplex', 'Property', 6000, 650, 11500),
  asset('Duplex', 'Property', 9000, 790, 8000),
  asset('Duplex', 'Property', 7000, 560, 13000),
  asset('Triplex', 'Property', 12000, 1080, 10000),
  asset('Fourplex', 'Property', 6500, 860, 17500),
  asset('Fourplex', 'Property', 11000, 1010, 12000),
  asset('Fourplex', 'Property', 9500, 800, 16000),
  asset('Eight-unit apartments', 'Property', 10000, 2000, 42000),
  asset('Eight-unit apartments', 'Property', 16000, 2450, 36000),
  asset('Eight-unit apartments', 'Property', 12000, 1750, 40000),
  asset('Twelve-unit apartments', 'Property', 15000, 2500, 40000),
  asset('Apartment complex', 'Property', 30000, 4400, 66000),
  asset('Row of shops', 'Property', 10000, 790, 7000),
  asset('Lock-up garages', 'Property', 6000, 460, 7000),
  asset('Self-storage units', 'Property', 20000, 2500, 22000),
  asset('Car wash', 'Business', 12500, 1480, 13000),
  asset('Laundromat', 'Business', 7500, 1150, 17000),
  asset('Clinic partnership', 'Business', 9000, 950, 0, { special: 'partner' }),
  asset('Twenty acres of land', 'Property', 8000, 0, 0, { special: 'land' }),
]

// Some Market buyers want one kind of investment and pay more for it.
const named = (...names: string[]) => (a: Holding) => names.includes(a.name)
export const groups = {
  any: () => true,
  homes: named('Two-bed condo', 'One-bed condo', 'Studio flat', 'Starter house', 'Family house',
    'Three-bed house', 'Rental cottages', 'Fixer-upper house'),
  multi: named('Duplex', 'Triplex', 'Fourplex'),
  apartments: named('Eight-unit apartments', 'Twelve-unit apartments', 'Apartment complex'),
  commercial: named('Parking spaces', 'Lock-up garages', 'Self-storage units', 'Row of shops'),
  business: (a: Holding) => a.kind === 'Business' && a.special !== 'partner',
  land: (a: Holding) => a.special === 'land',
}
export type Group = keyof typeof groups

// Each address has one concession for the whole table, not a repeatable purchase.
export const ventures = [
  asset('Offshore wind farm', 'Business', 420000, 7500),
  asset('Reef ferry fleet', 'Business', 750000, 12000),
  asset('Cold storage network', 'Business', 960000, 15500),
  asset('Island air service', 'Business', 680000, 20000, 0, { trial: true }),
  asset('Drydock works', 'Business', 1120000, 17500),
  asset('Marine cable company', 'Business', 1380000, 23000),
]
export const developments = [
  asset('Clifftop lodge', 'Property', 440000, 12000, 0, { trial: true }),
  asset('City tram trust', 'Shares', 320000, 5500),
  asset('Shipyard studios', 'Property', 480000, 8500),
  asset('Marina hotel', 'Property', 990000, 18500),
  asset('Freight terminal', 'Property', 1280000, 22000),
  asset('Estuary rail fund', 'Shares', 630000, 10500),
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
