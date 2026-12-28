// What the last move did, in the order it happened. Screens use it to pick sounds, never to change the rules.
export const gameEvents = [
  'rolled', 'payday', 'riskHit', 'riskMissed', 'opened', 'closed', 'shortfall',
  'deal', 'bill', 'baby', 'fullHouse', 'downsized', 'charity',
  'buyer', 'risk', 'repair', 'storm', 'buyout', 'boom', 'growth',
  'shares', 'gold', 'split', 'settled',
  'yearEnd', 'forSale', 'owned', 'taken', 'headline', 'slump', 'life', 'agreed',
  'drew', 'property', 'business', 'land', 'startup', 'deposit', 'fixer', 'partner',
  'bought', 'sold', 'tradeBuy', 'tradeSell', 'contract',
  'borrowed', 'repaid', 'financed', 'donated', 'protected',
  'raised', 'withdrawn', 'offered', 'countered',
  'quit', 'returned', 'hired', 'stage', 'bankrupt', 'retired', 'won',
  'passed', 'timeout', 'skipped', 'news',
] as const
export type GameEvent = (typeof gameEvents)[number]
export type LastMove = { n: number; seat: number; events: GameEvent[] }

export function note(g: { last?: LastMove }, ...events: GameEvent[]) {
  g.last?.events.push(...events)
}
