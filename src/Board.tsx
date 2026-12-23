import { useEffect, useRef, useState } from 'react'
import {
  Anchor,
  Baby,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CircleDollarSign,
  Dice1,
  Dice2,
  Dice3,
  Dice4,
  Dice5,
  Dice6,
  Dices,
  Flag,
  Gavel,
  HeartHandshake,
  HeartCrack,
  History,
  Landmark,
  Map,
  ReceiptText,
  Sailboat,
  Ship,
  ShoppingBag,
  Star,
  Trophy,
  UserRoundMinus,
  Wallet,
} from 'lucide-react'
import {
  availableCredit,
  canSell,
  creditCost,
  creditRate,
  debtCost,
  debtKeys,
  debts,
  diceChoices,
  dreamPrice,
  dreams,
  finances,
  jobs,
  loanStep,
  milestones,
  money,
  net,
  saleQuote,
  rates,
} from './game'
import type { Game, Move, Player } from './game'
import { moveTiming, sound } from './audio'
import { regularOffer } from './deals'
import { issuers } from './exchange'
import { dealPreview } from './investments'
import { city, dreamPort, harbor, ownerOf, portName, spaceName, track, ventureAt } from './landing'
import type { Session } from './session'
import { seatColors as colors } from './room'
import { ChatButton } from './TableChat'
import { ports } from './tales'
import { Actions } from './Decisions'
import { DecisionReceipt } from './DecisionReceipt'
import { DealRisk, Impact } from './DealSheet'
import { FinalStatements, Players } from './Players'
import { Change, HoldingReview, Line, MoneyGuide, Review } from './Review'
import { Cash, Coach, Journal, Piece, Recap } from './Playbook'
import { Crossing, Progress } from './Turn'
import { useDealWork } from './useDealWork'
import type { DealWork } from './useDealWork'
import { ChangeLink, Worksheet } from './Worksheet'

const tiles = {
  Deal: BriefcaseBusiness,
  Payday: CircleDollarSign,
  Charity: HeartHandshake,
  Market: ChartNoAxesCombined,
  Baby,
  Spending: ShoppingBag,
  Downsized: UserRoundMinus,
  Port: Anchor,
  Venture: Ship,
  Audit: ReceiptText,
  Lawsuit: Gavel,
  Divorce: HeartCrack,
}
const dice = [Dices, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6]
const shortNames: Partial<Record<keyof typeof tiles, string>> = {
  Spending: 'Spend', Downsized: 'Laid off', Charity: 'Give', Baby: 'Arrival', Venture: 'Site',
  Audit: 'Tax', Lawsuit: 'Claim', Divorce: 'Split',
}
const tabs = { Board: Map, Finances: Wallet, Bank: Landmark, History }
type Props = { game: Game; session: Session; home: () => void }
type Tab = keyof typeof tabs
type Action = (move: Move) => void

function Circuit({
  game,
  seat,
  onArrive,
  roll,
}: {
  game: Game
  seat: number
  onArrive: (turn: number) => void
  roll?: (count?: number) => void
}) {
  const [tile, setTile] = useState<number | null>(null)
  const p = game.players[game.roller]
  const { spaces: route, name } = track(p)
  const side = route.length / 4
  const club = p.freeAt !== null
  const away = game.players.filter((player) => !player.out && track(player) !== track(p))
  const target = dreamPort(game.players[seat].dream)
  const selectedSite = tile !== null && club ? ventureAt(tile) : undefined
  const owner = selectedSite ? ownerOf(game, selectedSite.name) : -1
  const [step, setStep] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? game.roll : 0,
  )
  useEffect(() => {
    if (step >= game.roll) {
      if (game.roll) onArrive(game.turn)
      return
    }
    const { first, each } = moveTiming(game.roll)
    const timer = setTimeout(() => setStep(step + 1), 1000 * (step ? each : first))
    return () => clearTimeout(timer)
  }, [step, game.roll, game.turn, onArrive])
  const position = (p.position - game.roll + step + route.length) % route.length
  const arrived = game.roll > 0 && step === game.roll
  const descriptions = {
    Deal: 'Pick a local or major deal, then decide.',
    Payday: 'Collect monthly cashflow when passing or landing.',
    Charity: club ? 'Give once to choose one to three dice for good.' : 'Give 10% of income to choose your dice for three rolls.',
    Market: 'A buyer for one kind of investment, or news for owners.',
    Baby: `Add ${money(jobs[p.job].child)} per month, up to three children.`,
    Spending: 'A bill you must pay, sometimes with a credit option.',
    Downsized: 'Pay a month of expenses and miss two turns.',
    Port: tile === target ? 'Land here to fund your dream.' : 'Collect a payout. Landing marks a rival’s dream.',
    Venture: owner < 0 ? `Buy for ${money(selectedSite?.price ?? 0)}.` : `Owned by ${game.players[owner].name}.`,
    Audit: 'Pay half your cash.',
    Lawsuit: 'Pay half your cash.',
    Divorce: 'Lose all your cash.',
  }
  return (
    <>
      <div className={club ? 'circuit club' : 'circuit'} role="group" aria-label={`${name} board`}>
        {route.map((type, i) => {
          const starred = club && i === target
          const Icon = starred ? Star : tiles[type]
          const site = club ? ventureAt(i) : undefined
          const holder = site ? ownerOf(game, site.name) : -1
          const label = type === 'Port' ? ports[i / 5].title : site?.name ?? spaceName(type)
          const col = i <= side ? i + 1 : i <= 2 * side ? side + 1 : i <= 3 * side ? 3 * side + 1 - i : 1
          const row = i <= side ? 1 : i <= 2 * side ? i - side + 1 : i <= 3 * side ? side + 1 : 4 * side + 1 - i
          const angle = (2 * Math.PI * i) / route.length
          return (
            <button
              key={i}
              className={`tile ${type}`}
              style={
                club
                  ? {
                      left: `${50 + 42 * Math.sin(angle)}%`,
                      top: `${50 - 42 * Math.cos(angle)}%`,
                    }
                  : { gridColumn: col, gridRow: row }
              }
              aria-label={`${i + 1}: ${label}${starred ? ', your dream' : ''}${holder >= 0 ? `, owned by ${game.players[holder].name}` : ''}`}
              aria-pressed={tile === i}
              aria-current={position === i ? 'step' : undefined}
              data-landed={arrived && position === i}
              onClick={() => setTile(tile === i ? null : i)}
            >
              <Icon fill={starred ? 'currentColor' : 'none'} />
              <span data-short={starred ? 'Dream' : shortNames[type] ?? type}>{starred ? 'Dream' : spaceName(type)}</span>
              {starred && <Star className="port-star" size={17} fill="currentColor" aria-hidden="true" />}
              {holder >= 0 && <i className="owner-flag" style={{ background: colors[holder] }}><Flag fill="white" />{holder + 1}</i>}
              <div className="pawns">
                {game.players.map(
                  (player, j) =>
                    !player.out && track(player) === track(p) &&
                    (j === game.roller ? position : player.position) === i && (
                      <Piece key={j} seat={j} name={player.name} color={colors[j]} />
                    ),
                )}
              </div>
            </button>
          )
        })}
        <div className="center">
          {tile !== null ? (
            <button onClick={() => setTile(null)} className="tile-info">
              <b>{selectedSite?.name ?? (route[tile] === 'Port' ? ports[tile / 5].title : spaceName(route[tile]))}</b>
              {descriptions[route[tile]]}
              <small>Close</small>
            </button>
          ) : (
            <>
              <strong>{name}</strong>
              <small>
                Turn {game.turn} · {club ? 'Four ports' : `Market ${game.market}`}
              </small>
              {roll && p.pass ? (
                <div className="ferry-dice" role="group" aria-label="Choose dice on board">
                  {diceChoices(p).map((n) => (
                    <button key={n} onClick={() => roll(n)} aria-label={`Roll with ${n} ${n === 1 ? 'die' : 'dice'}`}>
                      {n}<small>{n === 1 ? 'die' : 'dice'}</small>
                    </button>
                  ))}
                </div>
              ) : roll ? (
                <button className="die" onClick={() => roll()} aria-label="Roll on board">
                  <Dices aria-hidden="true" />
                  <span className="landing-label tap-hint">{club ? 'Roll 2 dice' : 'Tap to roll'}</span>
                </button>
              ) : (
                <div className={`die ${game.roll ? 'toss' : ''}`}>
                  {game.roll ? game.dice.map((value, i) => {
                    const Die = dice[value]
                    return <Die key={i} aria-label={`Die ${i + 1}: ${value}`} />
                  }) : <Dices aria-label="Ready to roll" />}
                </div>
              )}
              {arrived && (
                <div className="landing-label">
                  Rolled {game.roll} · {spaceName(route[position])}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {away.length > 0 && (
        <small className="other-board">
          {club ? city.name : harbor.name}: {away.map((player) => player.name).join(', ')}
        </small>
      )}
    </>
  )
}

function Row({ title, value }: { title: string; value: number }) {
  return (
    <div className="row">
      <span>{title}</span>
      <b>{money(value)}</b>
    </div>
  )
}
function Statement({ game, seat, move }: { game: Game; seat: number; move?: Action }) {
  const p = game.players[seat]
  const c = p.contract
  const closed = game.moments?.findLast(m => m.turn === p.lastChange?.turn && m.decision?.outcome === 'bought')
  const side = closed?.decision?.sides.find(s => s.seat === seat)
  return (
    <>
      <Worksheet key={`${seat}-${p.lastChange?.turn}`} player={p} decision={side} />
      <MoneyGuide player={p} />
      {c && <p className="response">{issuers[c.security].symbol} {c.kind} · {c.size} units at {money(c.strike)}. Settles automatically at the next share card.</p>}
      <h3>Investments ({p.assets.length})</h3>
      {!p.assets.length && <p>{p.freeAt !== null ? 'Land on an unclaimed site to start a project.' : 'Look for Deal spaces.'}</p>}
      <div className="holdings">
        {p.assets.map((a, i) => {
          const sale = move && canSell(game, i) ? saleQuote(game, i) : null
          return <div key={i} className="holding">
            <b>
              {a.name}
              {a.club && ' · Club'}
              {a.units !== undefined && ` · ${a.units} units`}
            </b>
            <small>
              {a.special === 'deposit' ? 'Deposit' : a.security !== undefined ? issuers[a.security].type : a.kind} · {money(net(a))}/month net
            </small>
            <small>
              Purchase price {money(a.price + a.mortgage)}
              {a.mortgage > 0 && ` · Loan owed ${money(a.mortgage)}`}
            </small>
            {!!a.remaining && <small>Opens in {a.remaining} {a.remaining === 1 ? 'payday' : 'paydays'}{a.special === 'startup' ? ' if trial succeeds' : ''}</small>}
            {sale ? (
              <small className="special-price">
                {sale.premium ? 'Buyer offer' : a.special === 'deposit' ? 'Redeem' : 'Emergency sale'} ·{' '}
                {money(sale.proceeds)} after costs and debt
              </small>
            ) : !a.club && <small>{a.security !== undefined
              ? `Last quote ${money(game.quotes[a.security].price)} each. Sell when its share card comes up.`
              : a.special === 'deposit' ? 'Redeem on your turn.' : 'Wait for a matching buyer to sell.'}</small>}
            <HoldingReview
              game={game}
              player={p}
              index={i}
              sell={sale && move ? () => move({ type: 'sell', index: i }) : undefined}
            />
          </div>
        })}
      </div>
    </>
  )
}
function Bank({ game, player: p, move, initial, work }: {
  game: Game; player: Player; move?: Action; initial: number; work: DealWork
}) {
  const [amount, setAmount] = useState(work.hidden && work.counter === undefined ? 0 : initial)
  const [repay, setRepay] = useState(loanStep)
  const limit = availableCredit(p)
  const loan = Math.min(amount, limit)
  const f = finances(p)
  const offer = regularOffer(game) && p === game.players[game.active] && !game.referral?.counter
  const fee = work.counter !== '' ? Number(work.counter) : NaN
  const counter = game.referral && Number.isInteger(fee) && fee >= 0 && fee < game.referral.fee
  const purchase = offer && loan ? dealPreview(game, { loan, fee: counter ? fee : undefined }) : null
  if (p.freeAt !== null) return <p>The trust manages your city debts. There is no borrowing in the Club.</p>
  return (
    <>
      <h3>Bank credit</h3>
      {!move && <p className="response">Review only. Make changes when it’s your decision.</p>}
      <Row title="You owe" value={p.credit} />
      <Row title="You can borrow" value={limit} />
      {offer && <p>{game.offers[0].name} is still on the table. A confirmed loan stays with you even if you pass.</p>}
      {!!limit && (
        <>
          <label>
            Borrow
            <select value={loan} onChange={(e) => setAmount(+e.target.value)}>
              {!loan && <option value="0" disabled>Choose an amount</option>}
              {Array.from({ length: limit / loanStep }, (_, i) => (i + 1) * loanStep).map((n) => (
                <option key={n} value={n}>
                  {money(n)}
                </option>
              ))}
            </select>
          </label>
          {!work.hidden && <p>
            Monthly interest: {money(creditCost(loan))} ({creditRate}%). Your monthly cashflow would be {money(f.flow - creditCost(loan))}.
          </p>}
          {work.hidden && <p>Bank interest is {creditRate}% per month. Review a loan to see the calculation before borrowing.</p>}
          {!!loan && <Review
            title="Review bank credit"
            className="primary"
            trigger={`Review loan · ${money(loan)}`}
            disabled={!move}
            decision={{
              label: `Borrow ${money(loan)}`,
              run: () => move?.({ type: 'borrow', amount: loan }),
            }}
          >
            {purchase ? <>
              <h3>Loan only</h3>
              <p>Passing or a failed counteroffer will not cancel this loan. Interest continues until you repay it.</p>
            </> : <p>
              Borrowing gives you cash today, not new income. Every payday you pay interest on the
              full balance until you repay it.
            </p>}
            <Change label="Cash" before={p.cash} after={p.cash + loan} />
            <Change label="Bank debt" before={p.credit} after={p.credit + loan} />
            <Change label="Total debt" before={f.liabilities} after={f.liabilities + loan} />
            <Line label="Net worth stays the same">{money(f.worth)}</Line>
            <Line label={`${money(loan)} × ${creditRate}% per month`}>
              {money(creditCost(loan))}
            </Line>
            <Change label="Monthly cashflow" before={f.flow} after={f.flow - creditCost(loan)} />
            {f.flow <= creditCost(loan) && <p role="alert" className="note">This leaves no spare income each payday. You could run out of cash.</p>}
            {purchase && <>
              <h3>If you also buy: {purchase.asset.name}</h3>
              {game.referral && <Line label={counter ? 'Proposed fee (once)' : 'Referral fee (once)'}>{money(purchase.fee)}</Line>}
              {counter && <p>The current fee is {money(game.referral!.fee)}. This assumes your lower fee is accepted. You still need to send it.</p>}
              {purchase.possible ? <Impact deal={purchase} /> : <>
                <Line label="Due at closing">{money(purchase.asset.price + purchase.fee)}</Line>
                <p className="note">This loan leaves you {money(-purchase.cash)} short of the purchase.</p>
              </>}
              <DealRisk deal={purchase} />
            </>}
            <p className="note">
              The game charges a monthly rate, not an annual one. Holding this extra debt for 12
              paydays costs {money(12 * creditCost(loan))} in interest alone.
            </p>
          </Review>}
        </>
      )}
      {game.referral ? <p>Finish the referral before repaying debts.</p> : <>
      <h3>Repay debts</h3>
      <p>Repay bank credit in {money(loanStep)} steps. Other personal debts need full payment. Investment loans close when you sell.</p>
      {debtKeys.filter((debt) => p[debt] > 0).map((debt) => {
        const balance = p[debt]
        const payment = debt === 'credit' ? Math.min(repay, balance) : balance
        const saved = debtCost(debt, balance) - debtCost(debt, balance - payment)
        return (
          <Review
            key={debt}
            title={debts[debt]}
            className="quiet"
            trigger={`${debts[debt]} · ${money(balance)}`}
            decision={
              move && p.cash >= payment
                ? { label: `Repay ${money(payment)}`, run: () => move(debt === 'credit' ? { type: 'repay', debt, amount: payment } : { type: 'repay', debt }) }
                : undefined
            }
          >
            <Line label={`Monthly interest (${rates[debt]}%)`}>{money(debtCost(debt, balance))}</Line>
            {debt === 'credit' && (
              <label>Repayment
                <select value={payment} onChange={(e) => setRepay(+e.target.value)}>
                  {Array.from({ length: balance / loanStep }, (_, i) => (i + 1) * loanStep).map((n) =>
                    <option key={n} value={n}>{money(n)}{n === balance ? ' · Full balance' : ''}</option>)}
                </select>
              </label>
            )}
            <p>
              This saves {money(saved)} every payday. Cash and debt both decrease by{' '}
              {money(payment)}, so net worth stays the same.
            </p>
            <Change label="Debt" before={balance} after={balance - payment} />
            <Change label="Monthly cashflow" before={f.flow} after={f.flow + saved} />
            {p.cash >= payment ? (
              <Change label="Cash" before={p.cash} after={p.cash - payment} />
            ) : (
              <p className="note">
                You need {money(payment - p.cash)} more for this payment.
              </p>
            )}
          </Review>
        )
      })}
      {!debtKeys.some((debt) => p[debt]) && <p>No personal debts left to repay.</p>}
      </>}
    </>
  )
}
function Opening({ game, seat, session }: { game: Game; seat: number; session: Session }) {
  const [view, setView] = useState(seat)
  const p = game.players[view]
  const j = jobs[p.job]
  const opening = p.history[0].flow
  const highest = Math.max(...game.opening)
  const first = game.players[game.firstSeat]
  return (
    <section className="sheet passport" aria-label="Profession card">
      <img src="/payday.webp" alt="" />
      <div className="identity">
        <Piece seat={view} color={colors[view]} size={34} />
        <div>
          <small>{p.name} · Seat {view + 1}</small>
          <h2>{j.name}</h2>
        </div>
      </div>
      <div className="passport-body">
        <div className="row"><span>Salary</span><b>{money(j.salary)}</b></div>
        {p.starter && <div className="row"><span>{p.starter.name} · {p.starter.units} units</span><b>{money(p.starter.income)}/mo</b></div>}
        <div className="row"><span>Monthly expenses</span><b>{money(j.salary + (p.starter?.income ?? 0) - opening)}</b></div>
        <div className="opening-cash">
          <span>First payday <b>{money(opening)}</b></span>
          <span>+</span>
          <span>Savings <b>{money(j.savings)}</b></span>
          <span>=</span>
          <span>Starting cash <b>{money(opening + j.savings)}</b></span>
        </div>
        <p>Savings are paid once. Earn more than your expenses from investments alone to reach the Harbor Club.</p>
        <div className="dream">
          <Sailboat />
          <div>{dreams[p.dream].name}<small>{portName(p.dream)} · {money(dreams[p.dream].price)}</small></div>
        </div>
        {!!game.opening.length && (
          <div className="opening-rolls">
            <b>Opening roll</b>
            {game.players.map((player, i) => {
              const Die = dice[game.opening[i]]
              return (
                <button key={i} aria-label={`View ${player.name}, rolled ${game.opening[i]}`} aria-pressed={i === view} onClick={() => setView(i)}>
                  <Die size={22} color={colors[i]} />
                  <span>{player.name}</span>
                  {highest === game.opening[i] && <Star size={15} fill="currentColor" />}
                </button>
              )
            })}
            <small>{first.name} starts{game.opening.filter((n) => n === highest).length > 1 ? ' after a random tie-break' : ''}. Tap a name to view their card.</small>
          </div>
        )}
        {game.players.length === 1 &&
          <button className="switch tutorial-switch" role="switch" aria-checked={session.guide}
            onClick={() => session.guideTurn(!session.guide)}>Guide my first turn <i /></button>}
        {!session.sharedSeat && <>
          <button className="switch tutorial-switch" role="switch" aria-checked={session.workItOut}
            onClick={() => session.setWorkItOut(!session.workItOut)}>Work it out <i /></button>
          <small>Try the deal maths before you see the answer. You can always skip.</small>
        </>}
        <button className="primary" onClick={session.begin}>Go to board</button>
        {session.chat && <ChatButton feed={session.chat} board={session.begin} />}
      </div>
    </section>
  )
}

function ClubRegister({ game, seat }: { game: Game; seat: number }) {
  const p = game.players[seat]
  return (
    <div className="register" tabIndex={0}>
      <h3>Harbor Club</h3>
      <p>Flags mark owners. Each site is sold once, so the first buyer keeps it. A rival who lands at the port of your dream adds its original price again. No bank credit here.</p>
      {ports.map((port, i) => (
        <section key={i}>
          <h3><Anchor size={19} /> {port.title}</h3>
          {dreams.map((d, j) => {
            const marks = game.marks[j]
            return dreamPort(j) === i * 5 && (
              <div key={j} className="row">
                <span>{p.dream === j && <Star size={14} fill="currentColor" />} {d.name}
                  {marks.length > 0 && <small>Marked by {marks.map((m) => game.players[m].name).join(', ')}</small>}
                </span>
                <b>{money(dreamPrice(game, j))}</b>
              </div>
            )
          })}
          {harbor.spaces.slice(i * 5, i * 5 + 5).map((_, j) => {
            const a = ventureAt(i * 5 + j)
            if (!a) return null
            const owner = ownerOf(game, a.name)
            return <div className="row" key={a.name}>
              <span>{a.name}
                <small>{money(a.income)}/mo {a.trial && owner < 0 ? 'if approved' : ''}</small>
              </span>
              {owner < 0 ? <b>{money(a.price)}</b> : <strong><Flag size={14} color={colors[owner]} fill={colors[owner]} /> {game.players[owner].name}</strong>}
            </div>
          })}
        </section>
      ))}
    </div>
  )
}
export default function Board({ game, session, home }: Props) {
  const [tab, setTab] = useState<Tab>('Board')
  const [loan, setLoan] = useState(loanStep)
  const [ready, setReady] = useState(game.active)
  const [arrival, setArrival] = useState(game.roll ? game.turn : 0)
  const [inspect, setInspect] = useState<number | null>(null)
  const active = game.players[game.active]
  const seat = session.room?.seat ?? (active.bot ? 0 : game.active)
  const work = useDealWork(game, seat, session.workItOut && !active.bot)
  const selected = inspect ?? seat
  const player = game.players[selected]
  const free = player.freeAt !== null
  const price = dreamPrice(game, player.dream)
  const distance = (dreamPort(player.dream) - player.position + harbor.spaces.length) % harbor.spaces.length
  const rolling = !!game.roll && arrival !== game.turn
  const complete = session.mode === 'practice' && !game.roll
  const mine = !complete && game.active === seat && !active.bot
  const multiplayer = game.players.length > 1
  const decision = !!game.roll || !!game.referral || active.cash < 0
  const turn = complete ? 'Practice complete' : `${mine ? 'Your' : `${active.name}’s`} ${decision ? 'decision' : 'turn'}`
  const turnDue = multiplayer && mine && tab !== 'Board'
  const change = player.lastChange
  const recentChange =
    change && change.turn >= game.turn - game.players.length && change.action !== 'roll'
  const previous = game.players[ready]
  const handoff = !session.room && !active.bot && game.players.filter((p) => !p.bot).length > 1 && game.active !== ready
  const panel = useRef<HTMLElement>(null)
  const heard = useRef(game.last?.n ?? 0)
  const room = session.room?.seat
  const since = session.room?.since
  const updates = since === undefined ? [] : game.moments?.filter(m => m.n > since) ?? []
  const last = (room === undefined ? game.moments : updates)?.at(-1)
  const recentDeal = game.moments?.findLast(m => m.turn >= game.turn - game.players.length &&
    m.decision?.sides.some(s => s.seat === seat))?.decision
  const recap = updates.length > 1 ? updates : last && game.players[last.seat].bot && !game.roll ? [last] : []
  useEffect(() => {
    // Only a move made while this screen is open is heard, never a game being resumed.
    const move = game.last
    if (!move || move.n === heard.current) return
    const previous = heard.current
    heard.current = move.n
    const human = (i: number) => (room === undefined ? !game.players[i]?.bot : i === room)
    const recent = game.moments?.filter(m => m.n > previous).slice(-4)
    const batch = recent?.length ? recent : [{ ...move, steps: game.roll }]
    sound.sequence(batch.map(m => ({
      events: m.events,
      steps: m.steps,
      own: human(m.seat),
      still: batch.length > 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      lost: game.winner !== null && !human(game.winner),
      then: m.n === move.n && !human(m.seat) && game.winner === null && human(game.active) ? 'yourTurn' : undefined,
    })))
  }, [game, room])
  useEffect(() => {
    if (session.intro) sound.cue('start')
    else if (handoff) sound.cue('handoff')
  }, [session.intro, handoff])
  useEffect(() => {
    if (!multiplayer || session.intro || game.winner !== null) return
    document.title = `${turn} | Capital Bay`
    return () => { document.title = 'Capital Bay' }
  }, [multiplayer, session.intro, game.winner, turn])
  useEffect(() => {
    if (session.chat?.get().open) return
    if (handoff || session.intro || game.winner !== null) {
      window.scrollTo(0, 0)
      return
    }
    if ((!mine && !complete) || tab !== 'Board' || rolling || !window.matchMedia('(max-width: 900px)').matches)
      return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth'
    const timer = setTimeout(
      () => {
        if ((game.roll || complete) && panel.current) panel.current.scrollIntoView({ block: 'start', behavior })
        else window.scrollTo({ top: 0, behavior })
      },
      behavior === 'instant' ? 0 : 110,
    )
    return () => clearTimeout(timer)
  }, [game.turn, game.roll, game.chosen, game.winner, mine, complete, tab, rolling, handoff, session.intro, session.chat])
  const action: Action = (move) => {
    if (session.busy || session.offline) return
    session.move(move)
    setTab('Board')
    setInspect(null)
    if (!game.roll || move.type === 'pass') window.scrollTo(0, 0)
  }
  const open = (next: Tab, amount = loanStep, view: number | null = null) => {
    setLoan(amount)
    setInspect(view)
    setTab(next)
    window.scrollTo(0, 0)
  }
  if (game.winner !== null) {
    const retired = game.winner < 0
    const winner = game.players[retired ? seat : game.winner]
    const dream = !retired && winner.lastChange?.title.startsWith('Funded:') ? dreams[winner.dream] : null
    return (
      <section className="sheet victory story-end">
        {!retired && <div className="pennants" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
            left: `${(i * 37) % 100}%`, animationDelay: `${i * 32}ms`,
          }} />)}
        </div>}
        <img src={dream ? '/sunset.webp' : '/club.webp'} alt="" />
        <h2>
          {retired ? 'Bankrupt' : <><Trophy size={30} /> {winner.name} wins!</>}
        </h2>
        <strong>
          {retired ? 'Review the final statements to see which bills were harder to carry.' : dream?.ending ??
            (winner.freeAt === null ? 'The last business standing keeps its doors open for another season.' :
              'The partners gather on the pier to toast a business that now pays its own way.')}
        </strong>
        <p>{game.reason}</p>
        <p>
          Round {Math.ceil(game.turn / game.players.length)}
          {!multiplayer && ` · Net worth ${money(finances(winner).worth)}`}
        </p>
        <FinalStatements game={game} colors={colors} />
        {session.chat && <ChatButton feed={session.chat} />}
        <button className="primary" onClick={home}>
          Main menu
        </button>
      </section>
    )
  }
  if (session.intro) return <Opening game={game} seat={seat} session={session} />
  if (handoff) {
    return (
      <section className="sheet victory">
        <Piece seat={seat} size={62} color={colors[seat]} />
        <h2>Pass to {active.name}</h2>
        {previous.lastChange && previous.lastChange.turn >= game.turn - 1 && (
          <details className="final-sheets">
            <summary>
              {previous.name}: {previous.lastChange.title}
            </summary>
            <Worksheet player={previous} />
          </details>
        )}
        <p>
          {complete ? 'Practice complete' : game.roll ? 'Shared decision' : `Turn ${game.turn}`} · {jobs[active.job].name}
        </p>
        <button className="primary" onClick={() => { open('Board'); setReady(game.active) }}>
          I’m ready
        </button>
      </section>
    )
  }
  return (
    <div className="table" data-tab={tab}>
      <div className="map">
        <Circuit
          key={`${game.turn}-${game.roll}-${track(game.players[game.roller]).name}`}
          game={game}
          seat={seat}
          onArrive={setArrival}
          roll={
            mine &&
            !session.busy &&
            !session.offline &&
            !game.roll &&
            active.cash >= 0 && !milestones(active).ready
              ? (dice) => action({ type: 'roll', dice })
              : undefined
          }
        />
      </div>
      <section className="panel sheet" ref={panel}>
        <div className="identity">
          <Piece seat={selected} color={colors[selected]} size={34} />
          <div>
            <h2>{player.name}</h2>
            <small>
              {session.mode === 'practice' && !complete && 'Practice · '}
              {free ? 'Harbor Club' : jobs[player.job].name}
              {player.out ? ' · Retired' : multiplayer ? (selected === seat ? ' · You' : '') : ` · ${turn}`}
            </small>
          </div>
          <Cash key={selected} amount={player.cash} />
        </div>
        {multiplayer && (
          <Players game={game} colors={colors} turn={turn} seat={seat} session={session}
            chat={session.chat && <ChatButton feed={session.chat} board={() => open('Board')} />}
            inspect={(i) => open('Finances', loanStep, i)}
            returnToBoard={turnDue ? () => open('Board') : undefined} />
        )}
        {session.room && game.players[seat].absent === 'away' && (
          <div className="seat-away" role="status">
            <p>You were away, so a bot is playing your seat.</p>
            <button className="primary" disabled={session.busy || session.offline} onClick={() => session.seat('return')}>
              Take back my seat
            </button>
          </div>
        )}
        <nav>
          {(Object.keys(tabs) as Tab[]).map((name) => {
            const register = name === 'Bank' && game.players[seat].freeAt !== null
            const Icon = register ? Anchor : tabs[name]
            return (
              <button key={name} aria-pressed={tab === name} onClick={() => open(name)}
                className={turnDue && name === 'Board' ? 'turn-due' : undefined}
                aria-description={turnDue && name === 'Board' ? turn : undefined}>
                <Icon />
                {register ? 'Club' : name}
              </button>
            )
          })}
        </nav>
        <div className="panel-body" key={tab === 'Finances' || tab === 'History' ? tab :
          `${tab}-${game.turn}-${game.roll}-${game.active}-${game.chosen}`}>
          {tab !== 'Board' && !multiplayer && mine && game.roll > 0 && (
            <button className="quiet" onClick={() => open('Board')}>Return to your decision</button>
          )}
          {tab === 'Board' && (
            <>
              {!!recap.length && <Recap game={game} items={recap} show={() => open('History')} />}
              {!game.roll && recentChange && change.transition && <Crossing player={player} />}
              {!game.roll && !session.guide && <Progress player={player} />}
              {session.guide && !rolling && <Coach game={game} finish={() => session.guideTurn(false)}
                inspect={() => open('Finances')} />}
              {!complete && <fieldset disabled={session.busy || session.offline} aria-live="polite">
                {rolling ? (
                  <p className="in-transit">
                    Moving {game.roll} {game.roll === 1 ? 'space' : 'spaces'}…
                  </p>
                ) : (
                  <Actions
                    game={game}
                    work={work}
                    seat={seat}
                    session={session}
                    move={mine ? action : undefined}
                    open={open}
                  />
                )}
              </fieldset>}
              {recentDeal && !game.roll && <DecisionReceipt game={game} decision={recentDeal} seat={seat} estimate={work.estimate} />}
              {recentChange && (!game.roll || change.turn === game.turn) && (
                <ChangeLink change={change} show={() => open('Finances')} />
              )}
              {complete && <button className="primary" onClick={() => session.rehearse()}>Try another case</button>}
              {(!!game.roll || session.guide) && !rolling && <Progress player={player} />}
              <MoneyGuide player={player} />
              <div className="dream">
                <Sailboat />
                <div>
                  {dreams[player.dream].name}
                  <small>
                    {money(price)} · {portName(player.dream)}
                    {free && ` · ${game.roll && !distance && game.roller === seat ? 'Here now' : `${distance || harbor.spaces.length} spaces away`}`}
                  </small>
                </div>
              </div>
              {!game.roll && !recentChange && game.log[0].startsWith('Market update:') && (
                <p className="recent">{game.log[0]}</p>
              )}
              {!session.guide && game.turn === 1 && !game.roll && !free && (
                <p className="recent">Briefcases mark deals. Tap any space to learn what it does.</p>
              )}
            </>
          )}
          {tab === 'Finances' && (
            <>
              {game.players.length > 1 && (
                <label>
                  View statements
                  <select value={selected} onChange={(e) => setInspect(+e.target.value)}>
                    {game.players.map((p, i) => (
                      <option key={i} value={i}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Statement
                game={game}
                seat={selected}
                move={mine && selected === seat && !session.busy && !session.offline ? action : undefined}
              />
            </>
          )}
          {tab === 'Bank' && (free ? <ClubRegister game={game} seat={seat} /> :
            <Bank game={game} player={player} initial={loan} work={work}
              move={mine && !session.busy && !session.offline && !game.referral?.counter ? action : undefined} />
          )}
          {tab === 'History' && <Journal game={game} seat={selected} estimate={work.estimate} />}
        </div>
      </section>
    </div>
  )
}
