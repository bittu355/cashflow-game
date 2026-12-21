import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import {
  contractKinds,
  dividend,
  issuers,
  marketContract,
  position,
  redemption,
  trade,
} from './exchange'
import type { Contract } from './exchange'
import { accounts, changes, finances, money } from './game'
import type { Game, Move, Player } from './game'
import { Change, Line, Review, SaleResult } from './Review'
import { EntryPreview } from './Worksheet'

type Choice = { game: Game; move: (action: Move) => void }

function Trend({ values }: { values: number[] }) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const points = values.map((value, i) => {
    const x = (i * 100) / Math.max(values.length - 1, 1)
    const y = min === max ? 15 : 27 - ((value - min) * 24) / (max - min)
    return `${x},${y}`
  })
  return (
    <svg className="trend" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function StatementTrend({ player }: { player: Player }) {
  const [metric, setMetric] = useState<'worth' | 'flow'>('worth')
  const values = player.history.map((point) => point[metric])
  if (values.length < 2) return null
  return (
    <div className="ledger-trend">
      <div className="tabs" role="group" aria-label="History chart">
        <button aria-pressed={metric === 'worth'} onClick={() => setMetric('worth')}>Net worth</button>
        <button aria-pressed={metric === 'flow'} onClick={() => setMetric('flow')}>Monthly cashflow</button>
      </div>
      <Trend values={values} />
      <div className="row">
        <span>{player.history[0].turn ? `Turn ${player.history[0].turn}` : 'Start'}: {money(values[0])}</span>
        <b>Now: {money(values.at(-1)!)}</b>
      </div>
      <small>Last {values.length} balances, at purchase prices. Low {money(Math.min(...values))}, high {money(Math.max(...values))}.</small>
    </div>
  )
}

const strategies = {
  Call: 'You pay for a rise. A flat or lower price loses the premium.',
  Put: 'You pay for a fall. A flat or higher price loses the premium.',
  Straddle: 'You pay for a move in either direction. A small move may not cover both premiums.',
  Short: 'You profit if the price falls. A rise comes out of your collateral. The $75 fee is never returned.',
}

function Ticket({ game, move, security }: Choice & { security: number }) {
  const p = game.players[game.active]
  const q = game.quotes[security]
  const company = issuers[security]
  const { units, cost } = position(p, security)
  const drawer = game.active === game.roller
  const [side, setSide] = useState<'Buy' | 'Sell' | 'Contract'>(drawer ? 'Buy' : 'Sell')
  const [quantity, setQuantity] = useState('1')
  const [strategy, setStrategy] = useState<Contract['kind']>('Call')
  const sell = side === 'Sell'
  const count = Number(quantity)
  const limit = Math.min(1000000, sell ? units : Math.floor(p.cash / q.price))
  const valid = Number.isInteger(count) && count > 0 && count <= limit
  const signed = sell ? -count : count
  const ticket = side !== 'Contract' && valid ? trade(p, security, q, signed) : null
  const before = finances(p)
  const after = ticket && finances(ticket.after)
  const contract = marketContract(security, q, strategy)
  const min = Math.min(...company.prices) / (q.split ? 2 : 1)
  const max = Math.max(...company.prices) / (q.split ? 2 : 1)
  const diff = q.price - (q.history.at(-2) ?? q.price)
  const income = dividend(security, q)
  const decision = side === 'Contract' && p.cash >= contract.cost && !p.contract
    ? { label: `Open ${strategy.toLowerCase()} · ${money(contract.cost)}`,
        run: () => move({ type: 'contract', security, kind: strategy }) }
    : ticket
      ? { label: `${side} ${count} ${company.symbol} · ${money(Math.abs(ticket.amount))}`,
          run: () => move({ type: 'trade', security, quantity: signed }) }
      : undefined
  return (
    <Review title={company.name} className="ticker" decision={decision}
      trigger={
        <>
          <span><b>{company.symbol}</b><small>{units ? `${units} owned` : company.type}</small></span>
          <span className={diff < 0 ? 'sale-loss' : 'sale-gain'}><Trend values={q.history} /></span>
          <span className="outlay">
            <b>{money(q.price)}</b>
            <small className={diff < 0 ? 'sale-loss' : 'sale-gain'}>
              {diff ? `${diff > 0 ? '+' : ''}${money(diff)}` : 'No change'}
            </small>
          </span>
          <ChevronRight size={17} />
        </>
      }
    >
      <div className="quote-strip">
        <strong>{company.symbol} {money(q.price)}</strong>
        <Trend values={q.history} />
        <small>Range {money(min)} to {money(max)} · {income ? `${money(income)} per unit each month` : 'No dividends'}</small>
      </div>
      <p>{company.story}</p>
      {units > 0 && <Line label={`${units} owned · paid ${money(cost)}`}>Now {money(units * q.price)}</Line>}
      <div className="tabs" role="group" aria-label="Order type">
        {(['Buy', 'Sell', 'Contract'] as const).map((name) =>
          (name !== 'Contract' || (game.lab && drawer)) && (
            <button key={name} disabled={name === 'Sell' ? !units : !drawer} aria-pressed={side === name}
              onClick={() => { setSide(name); setQuantity('1') }}>{name}</button>
          ))}
      </div>
      {side === 'Contract' ? (
        <>
          <label>Contract type
            <select value={strategy} onChange={(e) => setStrategy(e.target.value as Contract['kind'])}>
              {contractKinds.map((kind) => <option key={kind}>{kind}</option>)}
            </select>
          </label>
          <p>{strategies[strategy]} Settles automatically at the next share card, before any split.</p>
          <Line label="Reference price">{contract.size} units at {money(contract.strike)}</Line>
          <Line label={strategy === 'Short' ? 'Collateral and fee' : 'Premium at risk'}>{money(contract.cost)}</Line>
          {p.cash >= contract.cost && <Change label="Cash" before={p.cash} after={p.cash - contract.cost} />}
          <div className="math">
            {[min, q.price, max].map((price, i) => (
              <Line key={i} label={`${['Low', 'Unchanged', 'High'][i]} · ${money(price)} net result`}>
                {money(redemption(contract, price) - contract.cost)}
              </Line>
            ))}
          </div>
          <p className="note">{p.cash < contract.cost ? 'Not enough cash for this contract.' :
            `You could lose ${money(contract.cost)}. You cannot join the Club until settlement.`}</p>
        </>
      ) : (
        <>
          <div className="quantity">
            <label>Units
              <input type="number" inputMode="numeric" min={1} step={1} max={limit} value={quantity}
                onChange={(e) => setQuantity(e.target.value)} />
            </label>
            <button className="quiet" disabled={limit < 10} onClick={() => setQuantity('10')}>10</button>
            <button className="quiet" disabled={!limit} onClick={() => setQuantity(String(limit))}>{sell ? 'All' : 'Max'}</button>
          </div>
          {ticket && after ? (
            <>
              <div className="math" aria-live="polite">
                <Line label={`${count} × ${money(q.price)}`}>{money(Math.abs(ticket.amount))}</Line>
                <Line label="Units after this order">{units + signed}</Line>
                <Change label="Cash" before={p.cash} after={ticket.after.cash} />
                <Change label="Net worth" before={before.worth} after={after.worth} />
                <Change label="Monthly cashflow" before={before.flow} after={after.flow} />
                <Line label="Dividend change">{money(ticket.income)}</Line>
                {sell && <SaleResult profit={ticket.profit} />}
              </div>
              {sell && <p>These units cost {money(ticket.basis)}. Proceeds minus that cost are your capital gain or loss. The oldest units sell first.</p>}
              <EntryPreview entries={changes(accounts(p), accounts(ticket.after))} />
            </>
          ) : (
            <p className="note">{limit ? `Choose between 1 and ${limit} whole units.` : 'You need more cash to buy one unit.'}</p>
          )}
        </>
      )}
      <small>One order per card. Confirming passes the decision on.</small>
    </Review>
  )
}

export function Trading({ game, move }: Choice) {
  if (game.featured === undefined) return null
  const drawer = game.active === game.roller
  const { name, prices } = issuers[game.featured]
  const q = game.quotes[game.featured]
  const [low, high] = [prices[0], prices.at(-1)!].map((price) => price / (q.split ? 2 : 1))
  const income = dividend(game.featured, q)
  return (
    <section className="trading" aria-label="Exchange">
      {game.settlements?.[game.active] && <p className="response">{game.settlements[game.active]}</p>}
      <b>{drawer ? 'Only you can buy at this price' : 'Sell at this price or keep your units'}</b>
      <small>{drawer
        ? 'Buy as many units as you can afford, or sell what you own. Other owners can sell after you.'
        : `${game.players[game.roller].name} drew this card, so only they can buy. The price shows the change since the last quote.`}</small>
      <Ticket key={game.featured} game={game} move={move} security={game.featured} />
      <small>{name} usually trades between {money(low)} and {money(high)}. {income ? `Each unit pays ${money(income)} a month.` : 'It pays no monthly income.'}</small>
    </section>
  )
}
