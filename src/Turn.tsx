import type { CSSProperties } from 'react'
import { Check, ChevronRight, Handshake, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { DreamArt } from './Art'
import {
  activeBid,
  disruptionCost,
  dreamPaid,
  dreamPayouts,
  dreamReady,
  dreamTotal,
  dreams,
  farPayouts,
  finances,
  jobs,
  money,
  net,
  payMonths,
  quitting,
  saleQuote,
  taxRate,
} from './game'
import type { Game, Move, Player } from './game'
import { managementChange, salePreview } from './investments'
import { counterPoints, quote } from './listings'
import { Change, HoldingReview, InvestmentImpact, Line, Review, SaleResult } from './Review'
import { EntryPreview } from './Worksheet'
import { favours } from './world'
import './turn.css'

type Choice = { game: Game; move: (action: Move) => void }
const plural = (n: number) => `${n} ${n === 1 ? 'payout' : 'payouts'}`
const signed = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`

export function IncomeTarget({ player: p }: { player: Player }) {
  const { income, bills, share } = quitting(p)
  const free = p.freeAt !== null
  return (
    <>
      <div className="row">
        <span>{free ? 'Paid towards the dream' : 'Investments cover'}</span>
        <b>{free ? `${money(dreamPaid(p))} of ${money(dreamTotal(p))}` : `${money(income)} of ${money(bills)}`}</b>
      </div>
      <progress aria-label={free ? 'Dream paid' : 'Bills covered by investments'} max={1}
        value={free ? dreamPaid(p) / dreamTotal(p) : share} />
    </>
  )
}

export function Progress({ player: p }: { player: Player }) {
  const f = finances(p)
  const free = p.freeAt !== null
  const { ready, covered, flow } = quitting(p)
  return (
    <div className="progress-report">
      <div className="row">
        <span>Monthly cashflow</span>
        <b className={f.flow < 0 ? 'sale-loss' : ''}>{money(f.flow)}</b>
      </div>
      <IncomeTarget player={p} />
      <small>
        {p.out ? 'Out of the game.'
          : p.cash < 0 ? 'Cover the shortfall to continue.'
          : free ? f.flow < 0 ? `At this rate each payout costs you ${money(-f.flow * payMonths(p))}.` : `Each payout brings ${money(f.flow * payMonths(p))}.`
          : ready ? 'You could quit before your next roll.'
          : covered && p.credit ? `You could live without the job. Repay the ${money(p.credit)} you owe the bank first.`
          : covered && p.contract ? 'Your contract must settle before you can quit.'
          : `Quit today and you would be ${money(-flow)} short every month.`}
      </small>
    </div>
  )
}

export function Crossing({ player: p }: { player: Player }) {
  const out = p.lastChange?.transition === 'quit'
  const { flow } = finances(p)
  return (
    <div className="crossing" role="status">
      {out && <i className="leaving" />}
      <h3>{out ? 'You’re out.' : 'Back to work.'}</h3>
      <p>{out
        ? `No boss, no payslip. Your investments leave you ${money(flow)} a month, and it arrives twelve months at a time. Now go and build something that can pay for your dream.`
        : `The salary starts again and so does the Matrix. You keep what you own${p.funded ? ' and every stage of the dream you have paid for' : ''}.`}</p>
    </div>
  )
}

// The one big choice in the game: stay asleep and comfortable, or walk out on less.
export function Quit({ game, move }: Choice) {
  const p = game.players[game.active]
  const now = finances(p)
  const after = quitting(p)
  const j = jobs[p.job]
  const away = dreamPayouts(p, after.flow)
  const upkeep = dreams[p.dream].monthly
  return (
    <section className="pills" aria-label="You could quit">
      <h3>You could quit today</h3>
      <p>Your investments pay for your whole life. You can decide on any turn. {away ? <>At today’s income, your dream is about <b>{plural(away)}</b> away.</> : 'You already have the money for your dream.'}</p>
      <div>
        <button className="pill stay" aria-label="Keep the job and roll" onClick={() => move({ type: 'roll' })}>
          <b>Keep the job</b><span><strong>{money(now.flow)}</strong>left a month, one payday at a time</span>
        </button>
        <Review className="pill quit" title="Quit the job"
          trigger={<><b>Quit</b><span><strong>{money(after.flow)}</strong>left a month, and all your time</span></>}
          decision={{ label: 'Quit the job', run: () => move({ type: 'quit' }) }}>
          <p>You keep every investment, every debt and all your cash. This is how a month changes.</p>
          <div className="math">
            <Line label="Monthly cashflow today">{money(now.flow)}</Line>
            <Line label="Salary stops">{money(-j.salary)}</Line>
            <Line label="Payroll tax stops">{signed(j.tax)}</Line>
            <Line label={`${taxRate}% tax on what your investments make`}>{money(-Math.round(Math.max(0, after.passive) * taxRate / 100))}</Line>
            <Line label="Monthly cashflow without the job">{money(after.flow)}</Line>
          </div>
          <p>Outside, each <b>payout</b> brings twelve months at once: {money(after.flow * 12)} at today’s income. You roll two dice, and you can buy whole businesses.</p>
          <p>The bank gives no new credit without a salary, and a slump can cost you money. If it goes wrong you can sell something or go back to work.</p>
          <h3>{dreams[p.dream].name}</h3>
          <Line label="Still to pay">{money(dreamTotal(p) - dreamPaid(p))}</Line>
          <Line label="Cash you have">{money(p.cash)}</Line>
          <Line label="Time to save the rest">{away ? `About ${plural(away)}` : 'None'}</Line>
          {away > farPayouts && <p className="note">That is a long road. One or two more investments before you quit usually get you there sooner.</p>}
          {after.flow < upkeep && <p className="note">The last stage also needs {money(upkeep)} left each month to keep the dream going. You would have {money(after.flow)}, so you need to grow your income outside.</p>}
          {after.flow < 500 && <p className="note">That is not much room. One repair or one empty flat could put you below zero.</p>}
        </Review>
      </div>
    </section>
  )
}

// Running one place yourself saves the manager's pay and costs you half your time.
export function RunIt({ game, move }: Choice) {
  const p = game.players[game.active]
  const own = p.assets.flatMap((a, index) => a.wage && p.assets.findIndex((x) => x.name === a.name) === index ? [{ a, index }] : [])
  if (!own.length) return null
  return (
    <Review title="Who runs things?" className="explain"
      trigger={<><UserRound size={18} />{p.runs ? `You run the ${p.runs.toLowerCase()} yourself` : 'Managers run everything'}<ChevronRight size={16} /></>}>
      {(close) => <>
        <p>A manager costs money every month but leaves you free: you roll two dice, so payouts come sooner. You can run one place yourself, keep that pay and roll one die.</p>
        {own.map(({ a, index }) => {
          const mine = p.runs === a.name
          return <div className="run-row" key={a.name}>
            <span><b>{a.name}</b><small>{mine ? 'You run it' : `Manager’s pay ${money(a.wage!)} a month`}</small></span>
            <button className="quiet" onClick={() => { close(); move(mine ? { type: 'hire' } : { type: 'run', index }) }}>
              {mine ? 'Hire a manager' : 'Run it myself'} · {signed(managementChange(game, mine ? undefined : a.name))}/mo
            </button>
          </div>
        })}
        <p className="note">Changes include tax and hiring a manager at the place you leave. If you fall ill while running a place, you pay for six months of cover.</p>
      </>}
    </Review>
  )
}

export function LifeOffer({ game, move }: Choice) {
  const p = game.players[game.active]
  const offer = game.choice
  if (!offer) return null
  const { flow } = finances(p)
  const cost = offer.cost ?? 0
  return (
    <Review className="primary" title={game.story?.title ?? 'Your choice'}
      trigger={offer.cost ? `Say yes · ${money(cost)}` : `Say yes · ${money(offer.monthly!)} more a month`}
      decision={p.cash >= cost ? { label: 'Say yes', run: () => move({ type: 'agree' }) } : undefined}>
      <p>{game.story?.text}</p>
      {offer.cost && (p.cash >= cost ? <Change label="Cash" before={p.cash} after={p.cash - cost} />
        : <p className="note">You need {money(cost - p.cash)} more.</p>)}
      {offer.monthly && <>
        <Change label="Monthly cashflow" before={flow} after={flow - offer.monthly} />
        <Change label="Each payout" before={flow * 12} after={(flow - offer.monthly) * 12} />
      </>}
      <p>You choose how many dice to roll on your next {favours} turns.</p>
    </Review>
  )
}

// The next stage of the dream. It fills up as cash comes in and can be paid on any turn.
export function DreamStep({ game, move }: Choice) {
  const p = game.players[game.active]
  const dream = dreams[p.dream]
  const stage = dream.stages[p.funded]
  const { price, spare, ready } = dreamReady(game, p)
  const last = p.funded === dream.stages.length - 1
  const { flow } = finances(p)
  if (game.staged) return <small>You can pay for the next stage of the dream on another turn.</small>
  return (
    <Review className={`dream-step${ready ? ' ready' : ''}`} title={stage}
      trigger={<span style={{ '--share': Math.max(0, Math.min(1, p.cash / price)) } as CSSProperties}>
        <b>{stage}<small>{ready ? `Pay ${money(price)} now` : `${money(Math.max(0, p.cash))} of ${money(price)}`}</small></b><ChevronRight size={18} /></span>}
      decision={ready ? { label: `Pay ${money(price)}`, run: () => move({ type: 'dream' }) } : undefined}>
      <DreamArt dream={p.dream} paid={p.funded + 1} />
      <p>{last ? 'This is the last stage. Pay for it and you win.' : `Stage ${p.funded + 1} of ${dream.stages.length}. What you have paid for stays paid for, whatever happens.`}</p>
      {p.cash >= price ? <Change label="Cash" before={p.cash} after={p.cash - price} />
        : <p className="note">You have {money(p.cash)}. You need {money(price - p.cash)} more{flow > 0 && `, about ${plural(Math.ceil((price - p.cash) / (flow * 12)))} at today’s income`}.</p>}
      {last && <>
        <Line label="What the dream costs each month">{money(-dream.monthly)}</Line>
        <Line label="Monthly cashflow after that">{money(spare)}</Line>
        {spare < 0 && <p className="note">Your income cannot keep this dream going yet. Find another {money(-spare)} a month first.</p>}
      </>}
    </Review>
  )
}

export function Dream({ player: p }: { player: Player }) {
  const dream = dreams[p.dream]
  return (
    <section className="dream-card" aria-label={`Dream: ${dream.name}`}>
      <DreamArt dream={p.dream} paid={p.funded} />
      <div>
        <h3>{dream.name}</h3>
        {p.freeAt === null ? <p>{money(dreamTotal(p))} to make it happen, then {money(dream.monthly)} a month. It starts the day you quit.</p>
          : <ol className="stages">
            {dream.stages.map((name, i) => <li key={name} data-done={i < p.funded} aria-current={i === p.funded ? 'step' : undefined}>
              <i>{i < p.funded ? <Check size={14} strokeWidth={3.4} aria-label="Paid" /> : i + 1}</i>{name}
            </li>)}
          </ol>}
      </div>
    </section>
  )
}

export function BuyerOffer({ game, move }: Choice) {
  const bid = game.bid
  if (!bid) return null
  const p = game.players[game.active]
  if (bid.status === 'sold')
    return (
      <div className="response" role="status">
        <Handshake /> Sale complete. {bid.closing}
      </div>
    )
  if (bid.status === 'withdrawn') return <p role="status" className="response">The buyer walked away. Keep the investment until the next offer.</p>
  if (!activeBid(game)) return <p>You do not own this investment. Its owners can respond next.</p>
  const a = p.assets[bid.index]
  const sale = salePreview(game, bid.index)
  const swap = game.swap && salePreview(game, bid.index, true)
  return (
    <div className="buyer">
      {bid.status === 'raised' && (
        <p role="status" className="response">
          <Handshake /> Counteroffer accepted. You still decide whether to sell.
        </p>
      )}
      <div className="bid-sheet">
        <Line label={`Offer · ${sale.premium}% above market`}>
          {money(sale.offer)}
        </Line>
        <Line label={a.mortgage ? 'Cash after debt and fees' : 'Cash after costs'}>
          {money(sale.proceeds)}
        </Line>
        <SaleResult profit={sale.profit} />
        <Line label="Monthly cashflow change">{money(sale.after.flow - finances(p).flow)}</Line>
      </div>
      {bid.closing && <small>{bid.closing} Another purchase is eligible.</small>}
      {swap && game.swap && (
        <Review title="Exchange property" className="quiet" trigger={`Swap for ${game.swap.name}`}
          decision={swap.cash >= 0 ? { label: 'Sell and reinvest', run: () => move({ type: 'swap', index: bid.index }) } : undefined}>
          <p>Sell {a.name}, pay off its mortgage and use the proceeds plus your cash to buy {game.swap.name}. This closes your offer.</p>
          <Line label="Sale proceeds">{money(swap.proceeds)}</Line>
          <SaleResult profit={swap.profit} />
          <Line label="New down payment">{money(game.swap.price)}</Line>
          <Line label="New mortgage">{money(game.swap.mortgage)}</Line>
          <Line label="New rent after interest">{money(net(game.swap))}/month</Line>
          {swap.cash < 0 ? <p className="note">You need {money(-swap.cash)} more.</p> : (
            <>
              <InvestmentImpact player={p} cash={swap.cash} after={swap.after} />
              <EntryPreview entries={swap.entries} />
            </>
          )}
        </Review>
      )}
    </div>
  )
}

export function BuyerActions({ game, move }: Choice) {
  const bid = activeBid(game)
  if (!bid) return null
  const p = game.players[game.active]
  const a = p.assets[bid.index]
  const sale = saleQuote(game, bid.index)
  const raised = quote(a, game.market, bid.premium + counterPoints)
  return (
    <>
      <small>You would receive {money(sale.proceeds)} after costs and debt, {sale.profit < 0 ? `${money(-sale.profit)} less` : `${money(sale.profit)} more`} than you put in.</small>
      <div className="bid-actions">
        <HoldingReview
          game={game}
          player={p}
          index={bid.index}
          sell={() => move({ type: 'sell', index: bid.index })}
        />
        {bid.status === 'open' && !bid.closing && (
          <Review
            title="Ask for more?"
            className="quiet"
            trigger={
              <>
                Negotiate <ChevronRight size={18} />
              </>
            }
            decision={{ label: 'Make counteroffer', run: () => move({ type: 'counter' }) }}
          >
            <p>
              {bid.buyer} offers {money(sale.offer)} for {a.name}. You can ask once for{' '}
              {money(raised.offer)}. There is an equal chance of either outcome.
            </p>
            <Line label="Cash if you sell now">{money(sale.proceeds)}</Line>
            <Line label="50% · They agree">{money(raised.proceeds)}</Line>
            <Line label="50% · They leave">No sale</Line>
            <p className="note">
              These are amounts after costs and debt. If they leave, wait for another buyer.
              A counteroffer never sells automatically.
            </p>
          </Review>
        )}
      </div>
    </>
  )
}

export function RiskChoice({ game }: Pick<Choice, 'game'>) {
  const p = game.players[game.active]
  const { loss } = disruptionCost(p)
  return (
    <div className="risk-choice">
      <p>
        <TriangleAlert size={19} /> 50% chance of losing {money(loss)} next payday.
      </p>
      <small>
        {p.disruption === 'Property'
          ? 'All rents'
          : p.disruption === 'Shares'
            ? 'All dividends'
            : 'All business payouts'}{' '}
        could be cut in half once. Interest stays the same.
      </small>
    </div>
  )
}

export function Protect({ game, move }: Choice) {
  const p = game.players[game.active]
  const { loss, protection } = disruptionCost(p)
  const usual = finances(p).flow
  return (
    <Review
      title="Protect your next payday?"
      className="quiet"
      trigger={
        <>
          <ShieldCheck size={20} /> Protect income · {money(protection)}
        </>
      }
      decision={
        p.cash >= protection
          ? { label: `Pay ${money(protection)}`, run: () => move({ type: 'protect' }) }
          : undefined
      }
    >
      <p>
        Pay once to guarantee the full payout, or keep your cash and take the risk. Your regular
        income does not change.
      </p>
      <Line label="Full payday at today’s rates">{money(usual)}</Line>
      <Line label="If the loss hits">{money(usual - loss)}</Line>
      {p.cash >= protection ? (
        <Change label="Cash if you protect now" before={p.cash} after={p.cash - protection} />
      ) : (
        <p>You need {money(protection - p.cash)} more to protect your income.</p>
      )}
      <p className="note">
        The risk applies to what you own on payday. Paying for protection ends your turn.
      </p>
    </Review>
  )
}
