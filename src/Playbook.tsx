import { useEffect, useRef, useState } from 'react'
import { Lightbulb, X } from 'lucide-react'
import { finances, headStart, jobs, money } from './game'
import type { Game, Moment } from './game'
import { currentSpace, currentStory } from './landing'
import { DecisionReceipt, DecisionReport } from './DecisionReceipt'
import { Piece } from './Art'
import { coinOf } from './room'
import { StatementTrend } from './Trading'
import type { Estimate } from './useDealWork'

const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`

export function Cash({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount)
  const current = useRef(amount)
  useEffect(() => {
    const from = current.current
    if (from === amount) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let frame = requestAnimationFrame(tick)
    function tick(now: number) {
      const t = reduce ? 1 : Math.min(1, Math.max(0, now - start) / 420)
      current.current = Math.round(amount + (from - amount) * (1 - t) ** 3)
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    return () => cancelAnimationFrame(frame)
  }, [amount])
  return (
    <div className="cash" aria-label={`Cash ${money(amount)}`}>
      <small>Cash</small>
      <b className={amount < 0 ? 'sale-loss' : shown < amount ? 'sale-gain' : ''}>{money(shown)}</b>
    </div>
  )
}

function lesson(game: Game) {
  const p = game.players[0]
  const deal = game.offers[0]
  if (game.turn > 1) {
    const cash = p.cash - jobs[p.job].savings - (p.quick ? headStart : 0) - p.history[0].flow
    const change = finances(p).flow - p.history[0].flow
    return ['First turn complete', `Cash ${signed(cash)}. Monthly cashflow ${change ? `changed by ${signed(change)}` : 'stayed the same'}. Open Finances to see why.`]
  }
  if (p.cash < 0) return ['Cover the gap', `You need ${money(-p.cash)}. Check the monthly cost of credit before borrowing.`]
  if (!game.roll) return ['Tap the dice to roll', `Pass Payday to collect ${money(finances(p).flow)} after expenses.`]
  if (game.exchange) return ['Read the quote', 'Try a quantity to see the cost. You can pass without placing an order.']
  if (deal) return ['Review before buying', `Open ${deal.name}. You need ${money(deal.price)} up front. ${deal.remaining ? 'When will it start paying?' : 'What stays with you after interest?'} You can still pass.`]
  switch (currentSpace(p)) {
    case 'Deal': return ['Pick a deck', 'Try Local deal to risk less cash. Drawing a card never commits you to buying.']
    case 'Charity': return ['Choose your pace', 'Donate and people owe you favours: you choose your dice. Or end your turn and keep the cash.']
    case 'Spending': return ['Check the bill', game.finance ? 'Cash is already deducted. Credit returns it but adds monthly interest.' : 'This bill changes cash now. Check the receipt, then end your turn.']
    case 'Market': return ['Read the market', 'Check whether this affects an investment you own. If not, end your turn.']
    case 'Downsized': return ['You lost a month', 'You paid one month of expenses and sit out two turns. This is what savings are for.']
    default: return ['Check your receipt', 'Compare cash before and after the roll. Finances shows any ongoing monthly changes.']
  }
}

export function Coach({ game, finish, inspect }: { game: Game; finish: () => void; inspect: () => void }) {
  const [title, body] = lesson(game)
  return (
    <section className="coach" aria-label="First turn guide" aria-live="polite">
      <Lightbulb size={24} />
      <div>
        <b>{title}</b><small>{body}</small>
        {game.turn > 1 && <button className="inspect-change" onClick={() => { finish(); inspect() }}>See my finances</button>}
      </div>
      <button aria-label={game.turn > 1 ? 'Finish guide' : 'Skip guide'} onClick={finish}><X size={18} /></button>
    </section>
  )
}

export function Recap({ items, game, show }: { items: Moment[]; game: Game; show: () => void }) {
  return (
    <button className="catch-up" onClick={show}>
      <b>{items.length > 1 ? `${items.length} moves` : 'Last move'} · See History</b>
      {items.slice(-3).map(m => (
        <small key={m.n}>{game.players[m.seat].name}: {m.title}{m.cash ? ` (${signed(m.cash)})` : ''}</small>
      ))}
    </button>
  )
}

function MomentRow({ item, game, seat, estimate }: { item: Moment; game: Game; seat: number; estimate?: Estimate }) {
  return (
    <li>
      <Piece seat={item.seat} coin={coinOf(game.players, item.seat)} size={44} />
      {item.scene ? <img alt="" loading="lazy" src={`/${item.scene}.webp`} /> : <span className="turn-dot" />}
      <div>
        <small>Turn {item.turn} · {game.players[item.seat].name}</small>
        <b>{item.title}</b>
        {(!!item.cash || !!item.flow) && <div className="moment-deltas">
          {!!item.cash && <span className={item.cash < 0 ? 'sale-loss' : 'sale-gain'}>{signed(item.cash)} cash</span>}
          {!!item.flow && <span className={item.flow < 0 ? 'sale-loss' : 'sale-gain'}>{signed(item.flow)}/mo</span>}
        </div>}
        {item.decision && <DecisionReceipt decision={item.decision} game={game} seat={seat} estimate={estimate} />}
      </div>
    </li>
  )
}

export function Journal({ game, seat, estimate }: { game: Game; seat: number; estimate?: Estimate }) {
  const [moneyOnly, setMoneyOnly] = useState(false)
  const story = currentStory(game)
  const items = (game.moments ?? []).filter(m => !moneyOnly || m.cash || m.flow || m.decision?.outcome === 'bought').reverse()
  return (
    <>
      <StatementTrend player={game.players[seat]} />
      <DecisionReport report={game.reports?.[seat]} />
      <h3>Recent activity</h3>
      {!!game.moments?.length && <>
        <div className="tabs" role="group" aria-label="Activity filter">
          <button aria-pressed={!moneyOnly} onClick={() => setMoneyOnly(false)}>All moves</button>
          <button aria-pressed={moneyOnly} onClick={() => setMoneyOnly(true)}>Money changes</button>
        </div>
        <ol className="timeline">
          {items.map(item => <MomentRow key={item.n} item={item} game={game} seat={seat} estimate={estimate} />)}
        </ol>
        {!items.length && <p>No recent moves changed the acting player's cash or cashflow.</p>}
      </>}
      <details className="archive" open={!game.moments?.length}>
        <summary>Detailed log ({game.log.length})</summary>
        {game.log.map((line, i) => <p className="entry" key={i}>
          {story && game.story && story !== game.story ? line.replace(game.story.text, story.text) : line}
        </p>)}
      </details>
    </>
  )
}
