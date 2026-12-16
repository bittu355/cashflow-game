import { useEffect, useRef, useState } from 'react'
import {
  Baby,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChessPawn,
  CircleDollarSign,
  Coins,
  Dice1,
  Dice2,
  Dice3,
  Dice4,
  Dice5,
  Dice6,
  Dices,
  FileSignature,
  HandCoins,
  Handshake,
  HeartHandshake,
  History,
  Landmark,
  Map,
  Sailboat,
  Ship,
  TriangleAlert,
  Trophy,
  Wallet,
} from 'lucide-react'
import {
  activeBid,
  creditCost,
  creditRate,
  debts,
  disruptionCost,
  dreams,
  finances,
  jobs,
  milestones,
  money,
  net,
  saleQuote,
  service,
} from './game'
import type { Game, Move, Player } from './game'
import { salePreview } from './investments'
import { currentSpace, track } from './landing'
import type { Session } from './session'
import { Change, HoldingReview, Line, MoneyGuide, Offer, Receipt, Review } from './Review'
import { BuyerOffer, Crossing, Dream, Progress, RiskChoice } from './Turn'
import { ChangeLink, Worksheet } from './Worksheet'

const tiles = {
  Deal: BriefcaseBusiness,
  Life: HandCoins,
  Payday: CircleDollarSign,
  Community: HeartHandshake,
  Market: ChartNoAxesCombined,
  Family: Baby,
  Buyer: Handshake,
  Risk: TriangleAlert,
  Payout: Coins,
  Venture: Ship,
  Contract: FileSignature,
}
const dice = [Dices, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6]
const tabs = { Board: Map, Finances: Wallet, Bank: Landmark, History }
const colors = ['#cf4530', '#12768a', '#7246a6', '#9c6002']
type Props = { game: Game; session: Session; home: () => void }
type Tab = keyof typeof tabs
type Action = (move: Move) => void
const stepTime = 112
const rollTime = 280

function Circuit({
  game,
  onArrive,
  roll,
}: {
  game: Game
  onArrive: (turn: number) => void
  roll?: () => void
}) {
  const [tile, setTile] = useState<number | null>(null)
  const p = game.players[game.active]
  const { spaces: route, name } = track(p)
  const club = p.freeAt !== null
  const away = game.players.filter((player) => track(player) !== track(p))
  const Die = dice[game.roll]
  const [step, setStep] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? game.roll : 0,
  )
  useEffect(() => {
    if (step >= game.roll) {
      if (game.roll) onArrive(game.turn)
      return
    }
    const timer = setTimeout(() => setStep(step + 1), step ? stepTime : rollTime)
    return () => clearTimeout(timer)
  }, [step, game.roll, game.turn, onArrive])
  const position = (p.position - game.roll + step + route.length) % route.length
  const arrived = game.roll > 0 && step === game.roll
  const descriptions = {
    Deal: 'Choose an investment or save your cash.',
    Payday: 'Collect your cashflow and see new deals.',
    Life: 'A surprise bill or windfall.',
    Community: 'Sponsor a project for two bonuses.',
    Market: 'Meet a buyer or tour two properties.',
    Family: 'Add $240 per month, up to three children.',
    Buyer: club
      ? 'Negotiate an offer for an investment.'
      : 'Get a property bid or see new listings.',
    Risk: 'Protect your next payday or take a chance.',
    Payout: 'Collect cashflow and see Club projects.',
    Venture: 'Choose a large Club investment.',
    Contract: 'Earn a fee for each investment type.',
  }
  return (
    <>
      <div className={club ? 'circuit club' : 'circuit'} role="group" aria-label={`${name} board`}>
        {route.map((type, i) => {
          const Icon = tiles[type]
          const col = i <= 5 ? i + 1 : i <= 10 ? 6 : i <= 15 ? 16 - i : 1
          const row = i <= 5 ? 1 : i <= 10 ? i - 4 : i <= 15 ? 6 : 21 - i
          const angle = (2 * Math.PI * i) / route.length
          return (
            <button
              key={i}
              className={`tile ${type}`}
              style={
                club
                  ? {
                      left: `${50 + 41.4 * Math.sin(angle)}%`,
                      top: `${50 - 41.4 * Math.cos(angle)}%`,
                    }
                  : { gridColumn: col, gridRow: row }
              }
              aria-label={`${i + 1}: ${type}`}
              aria-current={position === i ? 'step' : undefined}
              data-landed={arrived && position === i}
              onClick={() => setTile(tile === i ? null : i)}
            >
              <Icon />
              <span>{type}</span>
              <div className="pawns">
                {game.players.map(
                  (player, j) =>
                    track(player) === track(p) &&
                    (j === game.active ? position : player.position) === i && (
                      <ChessPawn
                        key={j}
                        aria-label={player.name}
                        fill={colors[j]}
                        color="white"
                        strokeWidth={1.5}
                      />
                    ),
                )}
              </div>
            </button>
          )
        })}
        <div className="center">
          {tile !== null ? (
            <button onClick={() => setTile(null)} className="tile-info">
              <b>{route[tile]}</b>
              {descriptions[route[tile]]}
              <small>Close</small>
            </button>
          ) : (
            <>
              <strong>{name}</strong>
              <small>
                Turn {game.turn} · Market index {game.market}
              </small>
              {roll ? (
                <button className="die" onClick={roll} aria-label="Roll on board">
                  <Die aria-hidden="true" />
                  <span className="landing-label tap-hint">Tap to roll</span>
                </button>
              ) : (
                <div className={`die ${game.roll ? 'toss' : ''}`}>
                  <Die aria-label={game.roll ? `Rolled ${game.roll}` : 'Ready to roll'} />
                </div>
              )}
              {arrived && (
                <div className="landing-label">
                  Rolled {game.roll} · {route[position]}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {away.length > 0 && (
        <small className="other-board">
          {club ? 'Rat Race' : 'Harbor Club'}: {away.map((player) => player.name).join(', ')}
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
  return (
    <>
      <Worksheet key={seat} player={p} />
      <MoneyGuide player={p} />
      <h3>Investments ({p.assets.length})</h3>
      {!p.assets.length && <p>Find investments on Deal and Payday spaces.</p>}
      <div className="holdings">
        {p.assets.map((a, i) => (
          <div key={i} className="holding">
            <b>
              {a.name}
              {a.club ? ' · Club' : ''}
            </b>
            <small>
              {a.kind} · You keep {money(net(a))} each month
            </small>
            <small>
              Purchase price {money(a.price + a.mortgage)}
              {a.mortgage > 0 && ` · Mortgage owed ${money(a.mortgage)}`}
            </small>
            {move && (
              <small className={activeBid(game)?.index === i ? 'special-price' : ''}>
                {activeBid(game)?.index === i ? 'Buyer offer' : 'Sell today'} ·{' '}
                {money(saleQuote(game, i).proceeds)} after costs and debt
              </small>
            )}
            <HoldingReview
              game={game}
              player={p}
              index={i}
              sell={move ? () => move({ type: 'sell', index: i }) : undefined}
            />
          </div>
        ))}
      </div>
    </>
  )
}
const debtKeys = Object.keys(debts) as (keyof typeof debts)[]
function Bank({ player: p, move, initial }: { player: Player; move?: Action; initial: number }) {
  const [amount, setAmount] = useState(initial)
  const limit = 6000 - p.credit
  const loan = Math.min(amount, limit)
  const f = finances(p)
  return (
    <>
      <h3>Bank credit</h3>
      <Row title="You owe" value={p.credit} />
      <Row title="You can borrow" value={p.freeAt === null ? limit : 0} />
      {p.freeAt !== null ? (
        <p>New credit is closed in the Harbor Club.</p>
      ) : (
        !!limit && (
          <>
            <label>
              Borrow
              <select value={loan} onChange={(e) => setAmount(+e.target.value)}>
                {Array.from({ length: limit / 500 }, (_, i) => (i + 1) * 500).map((n) => (
                  <option key={n} value={n}>
                    {money(n)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Monthly interest: {money(creditCost(loan))} ({creditRate}%). Your monthly cashflow
              would be {money(f.flow - creditCost(loan))}.
            </p>
            <Review
              title="Review bank credit"
              className="primary"
              trigger={`Review loan · ${money(loan)}`}
              disabled={!move}
              decision={{
                label: `Borrow ${money(loan)}`,
                run: () => move?.({ type: 'borrow', amount: loan }),
              }}
            >
              <p>
                Borrowing gives you cash today, not new income. Every payday you pay interest on the
                full balance until you repay it.
              </p>
              <Change label="Cash" before={p.cash} after={p.cash + loan} />
              <Change label="Bank debt" before={p.credit} after={p.credit + loan} />
              <Line label={`${money(loan)} × ${creditRate}% per month`}>
                {money(creditCost(loan))}
              </Line>
              <Change label="Monthly cashflow" before={f.flow} after={f.flow - creditCost(loan)} />
              <p className="note">
                The game charges a monthly rate, not an annual one. Holding this extra debt for 12
                paydays costs {money(12 * creditCost(loan))} in interest alone.
              </p>
            </Review>
          </>
        )
      )}
      <h3>Repay debts</h3>
      <p>Pay off a balance to remove its monthly interest. Property loans close when sold.</p>
      {debtKeys.map((debt) => {
        const balance = p[debt]
        const saved = debt === 'credit' ? creditCost(balance) : service(balance)
        return (
          <Review
            key={debt}
            title={debts[debt]}
            className="quiet"
            trigger={`${debts[debt]} · ${balance ? money(balance) : 'Paid'}`}
            disabled={!balance}
            decision={
              move && p.cash >= balance
                ? { label: `Repay ${money(balance)}`, run: () => move({ type: 'repay', debt }) }
                : undefined
            }
          >
            <p>
              Paying off this loan saves {money(saved)} every payday. Cash and debt both decrease by{' '}
              {money(balance)}, so net worth stays the same.
            </p>
            <Change label="Monthly cashflow" before={f.flow} after={f.flow + saved} />
            {p.cash >= balance ? (
              <Change label="Cash" before={p.cash} after={p.cash - balance} />
            ) : (
              <p className="note">
                You need {money(balance - p.cash)} more to repay this loan in full.
              </p>
            )}
          </Review>
        )
      })}
    </>
  )
}
function Actions({
  game,
  session,
  move,
  open,
}: {
  game: Game
  session: Session
  move?: Action
  open: (tab: Tab, loan?: number) => void
}) {
  const p = game.players[game.active]
  const space = currentSpace(p)
  const { interval } = track(p)
  const steps = interval - (p.position % interval)
  const progress = milestones(p)
  const risk = space === 'Risk' && p.disruption
  const showRollChange =
    move && p.lastChange?.turn === game.turn && p.lastChange.action === 'roll'
      ? () => open('Finances')
      : undefined
  if (!move)
    return (
      <div className="actions">
        <h3>{p.name}’s turn</h3>
        {game.news ? <Receipt game={game} /> : <p>Waiting for the next move…</p>}
        {session.room?.idle && (
          <button className="quiet" onClick={() => session.command('skip')}>
            Skip inactive turn
          </button>
        )}
      </div>
    )
  if (p.cash < 0)
    return (
      <div className="actions">
        <h3>Cash shortfall</h3>
        {game.news && <Receipt game={game} showChange={showRollChange} />}
        <p>Raise {money(-p.cash)} before continuing.</p>
        {game.bid && <BuyerOffer game={game} move={move} />}
        {p.assets.length ? (
          <button className="quiet" onClick={() => open('Finances')}>
            Sell investments
          </button>
        ) : (
          <Review
            className="quiet"
            title="Restructure debt"
            trigger="Review restructuring"
            decision={{ label: 'Restructure', run: () => move({ type: 'restructure' }) }}
          >
            <p>You lose this turn and any workshop bonuses. Student and vehicle loans remain.</p>
            <Change label="Cash" before={p.cash} after={0} />
            <Change label="Bank debt" before={p.credit} after={0} />
            <p>This is a game reset, not how personal bankruptcy works.</p>
          </Review>
        )}
        {p.credit < 6000 && p.freeAt === null && (
          <button className="primary" onClick={() => open('Bank')}>
            Visit bank
          </button>
        )}
      </div>
    )
  return (
    <div className="actions">
      {!game.roll ? (
        <>
          {p.disruption && (
            <div className="response">
              <TriangleAlert size={20} /> Next payday: 50% chance of losing{' '}
              {money(disruptionCost(p).loss)} in {p.disruption.toLowerCase()} income.
            </div>
          )}
          {progress.canFund && <Dream game={game} move={move} />}
          <button className="primary roll" onClick={() => move({ type: 'roll' })}>
            <Dices />
            Roll dice
          </button>
          <small>
            {steps} {steps === 1 ? 'space' : 'spaces'} to {p.freeAt === null ? 'payday' : 'payout'}
            {p.bonus ? ` · ${p.bonus} bonuses left` : ''}
          </small>
          {p.freeAt !== null && !progress.canFund && <Dream game={game} move={move} />}
        </>
      ) : (
        <>
          <Receipt game={game} showChange={showRollChange} />
          {progress.canFund && <Dream game={game} move={move} />}
          {!!game.offers.length && (
            <h3 className="choice-title">
              {p.freeAt !== null
                ? 'Club opportunities'
                : space === 'Buyer' || space === 'Market'
                  ? 'Properties for sale'
                  : 'Choose a deal'}
            </h3>
          )}
          {game.offers.map((a, i) => (
            <Offer
              key={a.name}
              game={game}
              index={i}
              buy={() => move({ type: 'buy', index: i })}
              bank={(loan) => open('Bank', loan)}
            />
          ))}
          {game.bid && <BuyerOffer game={game} move={move} />}
          {risk && <RiskChoice game={game} move={move} />}
          {space === 'Community' && (
            <Review
              className="quiet"
              title="Sponsor a workshop"
              trigger="Workshop · Give $600"
              decision={
                !p.bonus && p.cash >= 600
                  ? { label: 'Give $600', run: () => move({ type: 'give' }) }
                  : undefined
              }
            >
              <p>
                Help run a workshop at the pier. You spend $600 now and earn a $500 teaching bonus
                on each of your next two paydays.
              </p>
              <Line label="Two bonuses less $600">$400 net</Line>
              <p>
                {p.bonus
                  ? 'Collect your remaining bonus before sponsoring again.'
                  : p.cash < 600
                    ? `You need ${money(600 - p.cash)} more.`
                    : 'Sponsoring ends the turn. These bonuses do not count toward passive income.'}
              </p>
            </Review>
          )}
          {progress.ready && p.freeAt === null && (
            <div className="response">
              End your turn now to enter the Harbor Club. Salary and its tax will stop.
            </div>
          )}
          <button className="primary finish" onClick={() => move({ type: 'pass' })}>
            {risk ? 'Take the risk' : activeBid(game) ? 'Keep investment' : 'End turn'}
          </button>
        </>
      )}
    </div>
  )
}
export function Board({ game, session, home }: Props) {
  const [tab, setTab] = useState<Tab>('Board')
  const [loan, setLoan] = useState(500)
  const [ready, setReady] = useState(game.turn)
  const [arrival, setArrival] = useState(game.roll ? game.turn : 0)
  const [inspect, setInspect] = useState<number | null>(null)
  const seat = session.room?.seat ?? (game.players.some((p) => p.bot) ? 0 : game.active)
  const selected = inspect ?? seat
  const player = game.players[selected]
  const free = player.freeAt !== null
  const progress = milestones(player)
  const rolling = !!game.roll && arrival !== game.turn
  const mine = game.active === seat
  const change = player.lastChange
  const recentChange =
    change && change.turn >= game.turn - game.players.length && change.action !== 'roll'
  const previous = game.players[(game.active + game.players.length - 1) % game.players.length]
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!mine || tab !== 'Board' || rolling || !window.matchMedia('(max-width: 900px)').matches)
      return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth'
    const timer = setTimeout(
      () => {
        const top = game.roll && panel.current ? panel.current.offsetTop - 12 : 0
        window.scrollTo({ top, behavior })
      },
      behavior === 'instant' ? 0 : 220,
    )
    return () => clearTimeout(timer)
  }, [game.roll, mine, tab, rolling])
  const action: Action = (move) => {
    if (session.busy || session.offline) return
    session.move(move)
    setTab(
      move.type === 'sell' && tab === 'Finances' && !salePreview(game, move.index).returning
        ? 'Finances'
        : 'Board',
    )
    setInspect(null)
    if (move.type !== 'counter' && !(move.type === 'sell' && tab === 'Board')) window.scrollTo(0, 0)
  }
  const open = (next: Tab, amount = 500) => {
    setLoan(amount)
    setInspect(null)
    setTab(next)
    window.scrollTo(0, 0)
  }
  if (game.winner !== null) {
    const winner = game.players[game.winner]
    const dream = winner.lastChange?.action === 'dream' ? dreams[winner.dream] : null
    return (
      <section className="sheet victory story-end">
        <img src={dream ? '/sunset.webp' : '/club.webp'} alt="" />
        <h2>
          <Trophy size={30} /> {winner.name} wins!
        </h2>
        <strong>
          {dream?.ending ??
            'The partners gather on the pier to toast a business that now pays its own way.'}
        </strong>
        <p>{game.reason}</p>
        <p>
          Round {Math.ceil(game.turn / game.players.length)} · Net worth{' '}
          {money(finances(winner).worth)}
        </p>
        <details className="final-sheets">
          <summary>Final statements</summary>
          <Worksheet player={winner} />
        </details>
        <button className="primary" onClick={home}>
          Main menu
        </button>
      </section>
    )
  }
  if (
    !session.room &&
    !game.players.some((p) => p.bot) &&
    game.players.length > 1 &&
    game.turn !== ready
  ) {
    return (
      <section className="sheet victory">
        <ChessPawn size={62} color={colors[seat]} />
        <h2>Pass to {player.name}</h2>
        {previous.lastChange?.turn === game.turn - 1 && (
          <details className="final-sheets">
            <summary>
              {previous.name}: {previous.lastChange.title}
            </summary>
            <Worksheet player={previous} />
          </details>
        )}
        <p>
          Turn {game.turn} · {jobs[player.job].name}
        </p>
        <button className="primary" onClick={() => setReady(game.turn)}>
          I’m ready
        </button>
      </section>
    )
  }
  return (
    <div className="table" data-tab={tab}>
      <div className="map">
        <Circuit
          key={`${game.turn}-${game.roll}`}
          game={game}
          onArrive={setArrival}
          roll={
            mine &&
            !session.busy &&
            !session.offline &&
            !game.roll &&
            game.players[game.active].cash >= 0
              ? () => action({ type: 'roll' })
              : undefined
          }
        />
      </div>
      <section className="panel sheet" ref={panel}>
        <div className="identity">
          <ChessPawn color={colors[selected]} fill={colors[selected]} size={29} />
          <div>
            <h2>{player.name}</h2>
            <small>
              {free ? 'Harbor Club' : jobs[player.job].name}
              {selected === seat && mine ? ' · Your turn' : ''}
            </small>
          </div>
          <div className="cash">
            <small>Cash</small>
            <b>{money(player.cash)}</b>
          </div>
        </div>
        <nav>
          {(Object.keys(tabs) as Tab[]).map((name) => {
            const Icon = tabs[name]
            return (
              <button key={name} aria-pressed={tab === name} onClick={() => open(name)}>
                <Icon />
                {name}
              </button>
            )
          })}
        </nav>
        <div className="panel-body" key={`${tab}-${game.turn}-${game.roll}`}>
          {tab === 'Board' && (
            <>
              {!game.roll && recentChange && change.transition && <Crossing player={player} />}
              {!game.roll && <Progress player={player} />}
              <fieldset disabled={session.busy || session.offline} aria-live="polite">
                {rolling ? (
                  <p className="in-transit">
                    Moving {game.roll} {game.roll === 1 ? 'space' : 'spaces'}…
                  </p>
                ) : (
                  <Actions
                    game={game}
                    session={session}
                    move={mine ? action : undefined}
                    open={open}
                  />
                )}
              </fieldset>
              {recentChange && (!game.roll || change.turn === game.turn) && (
                <ChangeLink change={change} show={() => open('Finances')} />
              )}
              {!!game.roll && !rolling && <Progress player={player} />}
              <MoneyGuide player={player} />
              <div className="dream">
                <Sailboat />
                <div>
                  {dreams[player.dream].name}
                  <small>
                    {money(dreams[player.dream].price)} ·{' '}
                    {!free
                      ? 'Unlock in the Harbor Club'
                      : progress.canFund
                        ? 'Ready to fund'
                        : progress.dreamShortfall
                          ? `${money(progress.dreamShortfall)} more including reserve`
                          : 'Cash ready · finish Club requirements'}
                  </small>
                </div>
              </div>
              {!game.roll && !recentChange && game.log[0].startsWith('Market update:') && (
                <p className="recent">{game.log[0]}</p>
              )}
              {game.turn === 1 && !game.roll && (
                <p className="recent">
                  Cover all expenses with investments for two paydays in a row and keep one month of
                  bills in cash. Borrowed cash does not count.
                </p>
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
                move={mine && selected === seat ? action : undefined}
              />
            </>
          )}
          {tab === 'Bank' && (
            <Bank player={player} initial={loan} move={mine ? action : undefined} />
          )}
          {tab === 'History' && (
            <>
              <h3>Recent activity</h3>
              {game.log.map((line, i) => (
                <p className="entry" key={i}>
                  {line}
                </p>
              ))}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
