import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ChevronRight, Star } from 'lucide-react'
import {
  availableCredit,
  canSell,
  createGame,
  creditCost,
  creditRate,
  debtCost,
  debtKeys,
  debts,
  diceChoices,
  dreamTotal,
  dreams,
  finances,
  interest,
  jobs,
  loanStep,
  money,
  net,
  quitting,
  saleQuote,
  rates,
} from './game'
import type { Game, Move, Player } from './game'
import { City, DieFace, DreamArt, Icon, Piece, StoryPicture } from './Art'
import { pictureKey } from './pictures'
import { moveTiming, sound } from './audio'
import { regularOffer } from './deals'
import { issuers } from './exchange'
import { dealPreview } from './investments'
import { businessAt, ownerOf, spaceName, track } from './landing'
import { priceMood } from './listings'
import type { Session } from './session'
import { seatColors } from './room'
import { ChatButton } from './TableChat'
import { Actions } from './Decisions'
import { DecisionReceipt } from './DecisionReceipt'
import { DealRisk, Impact } from './DealSheet'
import { FinalStatements, Players } from './Players'
import { Change, HoldingReview, Line, MoneyGuide, Review } from './Review'
import { Cash, Coach, Journal, Recap } from './Playbook'
import { Crossing, Dream, Progress } from './Turn'
import { useDealWork } from './useDealWork'
import type { DealWork } from './useDealWork'
import { ChangeLink, Worksheet } from './Worksheet'
import { afterLoan, sectors, swing, trading } from './world'
import type { Sector } from './world'
import './board.css'

const tiles = {
  Deal: 'deal', Payday: 'payday', Charity: 'give', Market: 'market', Baby: 'arrival', Spending: 'spend',
  Downsized: 'laidoff', Year: 'payout', Business: 'business', Life: 'life', News: 'news',
}
const places: Record<string, [icon: string, short: string]> = {
  'Corner bakery': ['bakery', 'Bakery'], 'Co-working floor': ['desks', 'Desks'], 'Boutique hotel': ['hotel', 'Hotel'],
  'Nursery school': ['nursery', 'Nursery'], 'Climbing gym': ['climbing', 'Climbing'], 'Dental practice': ['dentist', 'Dentist'],
  'Self-storage park': ['storage', 'Storage'], 'Courier depot': ['courier', 'Courier'], 'Packaging plant': ['packaging', 'Packaging'],
  'Solar farm': ['solar', 'Solar'], 'Farm restaurant': ['farmfood', 'Farm food'], 'Forest campsite': ['campsite', 'Campsite'],
}
const shortNames: Partial<Record<keyof typeof tiles, string>> = {
  Spending: 'Spend', Downsized: 'Laid off', Charity: 'Give', Baby: 'Arrival',
}
const tabs = { Board: 'board', Finances: 'finances', Bank: 'bank', History: 'history' }
type Props = { game: Game; session: Session; home: () => void }
type Tab = keyof typeof tabs
type Action = (move: Move) => void

// The Matrix closes on itself. Outside, the road climbs one row per payout and ends at the dream.
function loopPlace(i: number, count: number) {
  const side = count / 4
  const col = i <= side ? i + 1 : i <= 2 * side ? side + 1 : i <= 3 * side ? 3 * side + 1 - i : 1
  const row = i <= side ? 1 : i <= 2 * side ? i - side + 1 : i <= 3 * side ? side + 1 : 4 * side + 1 - i
  return { gridColumn: col, gridRow: row }
}
function roadPlace(i: number) {
  const row = Math.floor(i / 5)
  return { gridColumn: row % 2 ? 5 - i % 5 : i % 5 + 1, gridRow: 5 - row }
}
const Way = () => (
  <svg className="way" viewBox="0 0 100 73.5" preserveAspectRatio="none" aria-hidden="true">
    {['way-edge', 'way-road', 'way-line'].map((part) => <path key={part} className={part}
      d="M-4 64.3H90C100 64.3 100 45.9 90 45.9H10C0 45.9 0 27.6 10 27.6H90C100 27.6 100 9.2 90 9.2H26C18 9.2 19 4 19 -8" />)}
  </svg>
)

function Circuit({
  game,
  seat,
  gain,
  onArrive,
  roll,
}: {
  game: Game
  seat: number
  gain: number
  onArrive: (turn: number) => void
  roll?: (count?: number) => void
}) {
  const [tile, setTile] = useState<number | null>(null)
  const p = game.players[game.roller]
  const { spaces: route, name } = track(p)
  const free = p.freeAt !== null
  const away = game.players.filter((player) => !player.out && track(player) !== track(p))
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
  const picture = game.roll ? pictureKey(game) : undefined
  // Fetch it while the token is still moving, so it is there on landing.
  useEffect(() => {
    if (!picture) return
    const url = `/stories/${picture}.webp`
    new Image().src = url
    // On a first visit it can arrive before the service worker is listening, so keep a copy for playing offline.
    void navigator.serviceWorker?.ready.then(async () => {
      const kept = await caches.open('stories')
      if (!await kept.match(url)) await kept.add(url)
    }).catch(() => {})
  }, [picture])
  const told = arrived && tile === null && !!picture
  const { share } = quitting(p)
  const here = (i: number) => game.players.flatMap((player, j) =>
    !player.out && track(player) === track(p) && (j === game.roller ? position : player.position) === i ? [j] : [])
  const site = tile !== null && free ? businessAt(tile) : undefined
  const owner = site ? ownerOf(game, site.name) : -1
  const descriptions = {
    Deal: 'Pick a local or major deal, then decide.',
    Payday: 'Collect what is left of the month when passing or landing.',
    Charity: 'Give 10% of your income and choose your dice for three rolls.',
    Market: 'A buyer for one kind of investment, or news for owners.',
    Baby: `Add ${money(jobs[p.job].child)} per month, up to three children.`,
    Spending: 'A bill you must pay, sometimes with a credit option.',
    Downsized: 'Pay a month of expenses and miss two turns.',
    Year: 'Collect twelve months of cashflow when passing or landing.',
    Business: site && `${afterLoan(game, site)} ${owner < 0
      ? `Yours for ${money(site.price)} down.` : `Owned by ${game.players[owner].name}.`}`,
    Life: 'Something happens to you or your family. Some offers you can refuse.',
    News: 'Prices and customers change for one kind of business, or a buyer appears.',
  }
  const throwing = roll && p.pass ? (
    <div className="dice-choice" role="group" aria-label="Choose dice on board">
      {diceChoices(p).map((n) => (
        <button key={n} onClick={() => roll(n)} aria-label={`Roll with ${n} ${n === 1 ? 'die' : 'dice'}`}>
          {n}<small>{n === 1 ? 'die' : 'dice'}</small>
        </button>
      ))}
    </div>
  ) : roll ? (
    <button className="die" onClick={() => roll()} aria-label="Roll on board">
      <span className="dice">{Array.from({ length: diceChoices(p)[0] }, (_, i) => <DieFace key={i} value={i ? 3 : 5} />)}</span>
      <span className="tap-hint">{diceChoices(p)[0] === 2 ? 'Roll 2 dice' : 'Tap to roll'}</span>
    </button>
  ) : (
    <div className={`die ${game.roll ? 'toss' : ''}`}>
      {game.roll ? game.dice.map((value, i) => {
        return <DieFace key={i} value={value} label={`Die ${i + 1}: ${value}`} />
      }) : <DieFace value={5} label="Ready to roll" />}
    </div>
  )
  const middle = tile !== null ? (
    <button onClick={() => setTile(null)} className="tile-info">
      <b>{site?.name ?? spaceName(route[tile])}</b>
      {descriptions[route[tile]]}
      {here(tile).length > 0 && <span>Here now: {here(tile).map((j) => game.players[j].name).join(', ')}</span>}
      <small>Close</small>
    </button>
  ) : (
    <>
      <div className="place">
        <strong>{name}</strong>
        <small>Turn {game.turn}{!free && ` · Prices ${priceMood(game.market)}`}</small>
      </div>
      {throwing}
      {arrived && <div className="landing-label">Rolled {game.roll} · {spaceName(route[position])}</div>}
      {!free && (
        <div className="goal">
          <div className="meter" style={{ '--share': share } as CSSProperties}>
            {game.roller !== seat && `${p.name}: `}{Math.floor(share * 100)}% free
          </div>
          {!!gain && <b className="gained" role="status">+{gain}% closer to quitting</b>}
        </div>
      )}
    </>
  )
  return (
    <>
      <div className={free ? 'circuit road' : 'circuit loop'} role="group" aria-label={`${name} board`}>
        {free ? (
          <div className={told ? 'horizon told' : 'horizon'}>
            {told ? <StoryPicture key={picture} picture={picture} scene={game.story?.scene} /> : <DreamArt dream={p.dream} paid={p.funded} />}
            {middle}
          </div>
        ) : <City share={share} told={told}>{told && <StoryPicture key={picture} picture={picture} scene={game.story?.scene} />}{middle}</City>}
        {free && <Way />}
        {route.map((type, i) => {
          const place = free ? businessAt(i) : undefined
          const [icon, short] = place ? places[place.name] : [tiles[type], shortNames[type] ?? spaceName(type)]
          const holder = place ? ownerOf(game, place.name) : -1
          const label = place?.name ?? spaceName(type)
          const seats = here(i)
          // Six people do not fit on one space. The one who is moving stands in front.
          const front = seats.includes(game.roller) ? game.roller : seats[0]
          return (
            <button
              key={i}
              className={`tile ${type} ${place?.sector ?? ''}`}
              style={free ? roadPlace(i) : loopPlace(i, route.length)}
              aria-label={`${i + 1}: ${label}${holder >= 0 ? `, owned by ${game.players[holder].name}` : ''}${
                seats.length ? `, ${seats.map((j) => game.players[j].name).join(', ')}` : ''}`}
              aria-pressed={tile === i}
              aria-current={position === i ? 'step' : undefined}
              data-landed={arrived && position === i}
              onClick={() => setTile(tile === i ? null : i)}
            >
              <Icon name={icon} />
              <span data-short={short}>{place ? short : spaceName(type)}</span>
              {holder >= 0 && <i className="owner-flag" style={{ background: seatColors[holder] }}>{holder + 1}</i>}
              {!!seats.length && <div className="pawns">
                <Piece key={front} seat={front} job={game.players[front].job} />
                {seats.length > 1 && <i>+{seats.length - 1}</i>}
              </div>}
            </button>
          )
        })}
      </div>
      {away.length > 0 && (
        <small className="other-board">
          {track(away[0]).name}: {away.map((player) => player.name).join(', ')}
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
      {!p.assets.length && <p>{p.freeAt !== null ? 'Land on a business that is for sale.' : 'Look for Deal spaces.'}</p>}
      <div className="holdings">
        {p.assets.map((a, i) => {
          const sale = move && canSell(game, i) ? saleQuote(game, i) : null
          return <div key={i} className="holding">
            <b>
              {a.name}
              {a.name === p.runs && i === p.assets.findIndex((x) => x.name === p.runs) && ' · run by you'}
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
            ) : <small>{a.security !== undefined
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
const debtIcons: Record<string, string> = { credit: 'bank', card: 'card', store: 'store', consumer: 'spend', education: 'education', vehicle: 'vehicle', home: 'home' }
function Repay({ game, player: p, move }: { game: Game; player: Player; move?: Action }) {
  const [repay, setRepay] = useState(loanStep)
  const f = finances(p)
  if (game.referral) return <p>Finish the referral before repaying debts.</p>
  return (
    <>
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
            className="quiet debt"
            trigger={<><Icon name={debtIcons[debt]} /><span>{debts[debt]}</span><b>{money(balance)}</b><ChevronRight size={18} /></>}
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
    </>
  )
}
function Bank({ game, player: p, move, initial, work }: {
  game: Game; player: Player; move?: Action; initial: number; work: DealWork
}) {
  const [amount, setAmount] = useState(work.hidden && work.counter === undefined ? 0 : initial)
  const limit = availableCredit(p)
  const loan = Math.min(amount, limit)
  const f = finances(p)
  const offer = regularOffer(game) && p === game.players[game.active] && !game.referral?.counter
  const fee = work.counter !== '' ? Number(work.counter) : NaN
  const counter = game.referral && Number.isInteger(fee) && fee >= 0 && fee < game.referral.fee
  const purchase = offer && loan ? dealPreview(game, { loan, fee: counter ? fee : undefined }) : null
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
      <Repay game={game} player={p} move={move} />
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
      <DreamArt dream={p.dream} paid={0} />
      <div className="identity">
        <Piece seat={view} job={game.players[view].job} size={64} />
        <div>
          <small>{p.name}, you are {/^[AEIOU]/.test(j.name) ? 'an' : 'a'}</small>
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
          <span>Savings <b>{money(p.cash - opening)}</b></span>
          <span>=</span>
          <span>Cash <b>{money(p.cash)}</b></span>
        </div>
        <p>You dream of <b>{dreams[p.dream].name.charAt(0).toLowerCase() + dreams[p.dream].name.slice(1)}</b>. It takes {money(dreamTotal(p))}, and this job will never pay for it. First, own enough that you don’t need the job.</p>
        {!!game.opening.length && (
          <div className="opening-rolls">
            <b>Opening roll</b>
            {game.players.map((player, i) => {
              return (
                <button key={i} aria-label={`View ${player.name}, rolled ${game.opening[i]}`} aria-pressed={i === view} onClick={() => setView(i)}>
                  <Piece seat={i} job={game.players[i].job} size={30} /><DieFace value={game.opening[i]} />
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

function Businesses({ game, seat, move }: { game: Game; seat: number; move?: Action }) {
  const p = game.players[seat]
  const news = (Object.keys(sectors) as Sector[]).filter((sector) => swing(game, sector))
  return (
    <div className="register">
      <h3>On the road</h3>
      <p>Land on a business to buy it. The first buyer owns it and can open one more branch. These are today’s profits, after each loan.</p>
      {!!news.length && <p className="trade">Trade today: {news.map((sector) => {
        const percent = swing(game, sector)
        return <span key={sector} className={percent < 0 ? 'sale-loss' : 'sale-gain'}>{sectors[sector]} {percent > 0 ? '+' : '−'}{Math.abs(percent)}%</span>
      })}</p>}
      {track(p).spaces.map((_, i) => {
        const a = businessAt(i)
        if (!a) return null
        const owner = ownerOf(game, a.name)
        const icon = places[a.name][0]
        return <div className={`place-row ${a.sector}`} key={a.name}>
          <Icon name={icon} />
          <span><b>{a.name}</b><small>{money(trading(game, a).profit - interest(a))} a month</small></span>
          {owner < 0 ? <strong>{money(a.price)}<small>down</small></strong> : <strong className="held"><i style={{ background: seatColors[owner] }} />{game.players[owner].name}</strong>}
        </div>
      })}
      <p>The bank does not lend to people without a salary. You can still pay off what you owe.</p>
      <Repay game={game} player={p} move={move} />
    </div>
  )
}

function Ending({ game, seat, session, home }: Props & { seat: number }) {
  const retired = game.winner! < 0
  const winner = game.players[retired ? seat : game.winner!]
  const dream = dreams[winner.dream]
  const funded = !retired && winner.funded === dream.stages.length
  const local = session.mode === 'local'
  const you = game.players.length === 1 || (!!session.room && winner === game.players[seat])
  const { flow } = finances(winner)
  const quit = winner.journey.find((step) => step.title === 'Quit the job')?.turn
  const count = (n: number, one: string, after: string) => <span><b>{n}</b>{n === 1 ? one : `${one}s`} {after}</span>
  return (
    <section className="sheet ending" data-funded={funded} data-free={winner.freeAt !== null}>
      <DreamArt dream={winner.dream} paid={winner.funded} />
      <div className="ending-body">
        <h2>{retired ? 'Bankrupt' : `${winner.name} wins!`}</h2>
        {funded && <h3>{dream.name}</h3>}
        {funded && <p className="ending-result">{you ? 'You' : winner.name} built enough income to live without a salary, then paid {money(dreamTotal(winner))} for this dream. It costs {money(dream.monthly)} a month to keep going, and the investments cover that too.</p>}
        <p className="ending-story">{retired ? 'Look at the final statements. Which bills were hardest to carry?'
          : funded ? dream.ending : 'Everyone else has run out of money. The road is yours.'}</p>
        <div className="ending-numbers">
          {winner.turns === undefined ? <>
            {count(winner.months, 'payday', 'in the Matrix')}
            {count(winner.years, 'payout', 'outside')}
          </> : <>
            {quit !== undefined && count(quit, 'turn', 'to quit the job')}
            {count(winner.turns, 'turn', funded ? 'to the dream' : 'played')}
          </>}
          <span><b>{money(flow)}</b>left every month</span>
        </div>
        {!!winner.journey.length && <details className="archive journey">
          <summary>How {game.players.length === 1 ? 'you' : winner.name} got here</summary>
          <ol>{winner.journey.map((step, i) => <li key={i}>
            <small>{step.turn !== undefined ? step.turn ? `Turn ${step.turn}` : 'Start' : step.years ? `Payout ${step.years}` : step.months ? `Payday ${step.months}` : 'Start'}</small>{step.title}
          </li>)}</ol>
        </details>}
        {game.players.length > 1 && <p>{game.reason}</p>}
        <FinalStatements game={game} />
        {session.chat && <ChatButton feed={session.chat} />}
        {local && <button className="primary" onClick={() => {
          // Same people, same dreams and the same kind of game. Only the jobs and the cards are new.
          const people = game.players.filter((p) => !p.bot).map(({ name, dream }) => ({ name, dream, job: -1 }))
          session.start(createGame(people, game.players.length - people.length, undefined, game.lab, !!game.quick), true)
        }}>Play again</button>}
        <button className={local ? 'quiet' : 'primary'} onClick={home}>Main menu</button>
      </div>
    </section>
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
  // Remember how free this seat was, so the board can celebrate each step closer.
  const share = Math.floor(quitting(game.players[seat]).share * 100)
  const [freed, setFreed] = useState({ seat, share, gain: 0, turn: game.turn })
  if (freed.seat !== seat || freed.share !== share)
    setFreed({ seat, share, gain: freed.seat === seat ? Math.max(0, share - freed.share) : 0, turn: game.turn })
  const work = useDealWork(game, seat, session.workItOut && !active.bot)
  const selected = inspect ?? seat
  const player = game.players[selected]
  const free = player.freeAt !== null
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
  const panel = useRef<HTMLDivElement>(null)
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
  useEffect(() => { window.scrollTo(0, 0) }, [session.intro])
  useEffect(() => {
    if (session.intro) sound.cue('start')
    else if (handoff) sound.cue('handoff')
  }, [session.intro, handoff])
  useEffect(() => {
    if (!multiplayer || session.intro || game.winner !== null) return
    document.title = `${turn} | Red Pill`
    return () => { document.title = 'Red Pill' }
  }, [multiplayer, session.intro, game.winner, turn])
  useEffect(() => {
    if (session.chat?.get().open) return
    if (handoff || session.intro || game.winner !== null) {
      window.scrollTo(0, 0)
      return
    }
    if ((!mine && !complete) || tab !== 'Board' || rolling || !window.matchMedia('(max-width: 900px)').matches)
      return
    // A tall phone shows the board and the decision together. A short one needs the card brought up.
    const short = window.matchMedia('(max-height: 739px)').matches
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth'
    const timer = setTimeout(
      () => {
        if (short && (game.roll || complete) && panel.current) panel.current.scrollIntoView({ block: 'start', behavior })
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
  if (game.winner !== null) return <Ending game={game} seat={seat} session={session} home={home} />
  if (session.intro) return <Opening game={game} seat={seat} session={session} />
  if (handoff) {
    return (
      <section className="sheet handoff" data-free={active.freeAt !== null}>
        <Piece seat={seat} job={game.players[seat].job} size={150} />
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
    <div className="table" data-tab={tab} data-free={game.players[seat].freeAt !== null}>
      <div className="map">
        <Circuit
          key={`${game.turn}-${game.roll}-${track(game.players[game.roller]).name}`}
          game={game}
          seat={seat}
          gain={game.roller === seat && game.turn - freed.turn <= game.players.length ? freed.gain : 0}
          onArrive={setArrival}
          roll={
            mine &&
            !session.busy &&
            !session.offline &&
            !game.roll &&
            active.cash >= 0 && !quitting(active).ready
              ? (dice) => action({ type: 'roll', dice })
              : undefined
          }
        />
      </div>
      <section className="panel">
        <div className="identity">
          <Piece seat={selected} job={game.players[selected].job} size={48} />
          <div>
            <h2>{player.name}</h2>
            <small>
              {session.mode === 'practice' && !complete && 'Practice · '}
              {free ? 'No job' : jobs[player.job].name}
              {player.out ? ' · Out' : multiplayer && selected === seat && ' · You'}
            </small>
          </div>
          <Cash key={selected} amount={player.cash} />
        </div>
        {multiplayer && (
          <Players game={game} turn={turn} seat={seat} session={session}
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
            const icon = register ? 'business' : tabs[name]
            return (
              <button key={name} aria-pressed={tab === name} onClick={() => open(name)}
                className={turnDue && name === 'Board' ? 'turn-due' : undefined}
                aria-description={turnDue && name === 'Board' ? turn : undefined}>
                <Icon name={icon} />
                {register ? 'Business' : name}
              </button>
            )
          })}
        </nav>
        <div className="panel-body" ref={panel} key={tab === 'Finances' || tab === 'History' ? tab :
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
              <Dream player={player} />
              <MoneyGuide player={player} />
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
          {tab === 'Bank' && (free ? <Businesses game={game} seat={seat}
            move={mine && !session.busy && !session.offline ? action : undefined} /> :
            <Bank game={game} player={player} initial={loan} work={work}
              move={mine && !session.busy && !session.offline && !game.referral?.counter ? action : undefined} />
          )}
          {tab === 'History' && <Journal game={game} seat={selected} estimate={work.estimate} />}
        </div>
      </section>
    </div>
  )
}
