import { useEffect, useRef, useState } from 'react'
import {
  Baby,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChessPawn,
  CircleDollarSign,
  Dice1,
  Dice2,
  Dice3,
  Dice4,
  Dice5,
  Dice6,
  Dices,
  HandCoins,
  HeartHandshake,
  History,
  Landmark,
  Map,
  Sailboat,
  Trophy,
  Wallet,
} from 'lucide-react'
import {
  creditCost,
  creditRate,
  debts,
  dreams,
  finances,
  goal,
  jobs,
  money,
  net,
  route,
  service,
} from './game'
import type { Game, Move, Player } from './game'
import type { Session } from './session'
import { Change, HoldingReview, Line, MoneyGuide, Offer, Receipt, Review } from './Review'
import { ChangeLink, Worksheet } from './Worksheet'

const tiles = {
  Deal: BriefcaseBusiness,
  Life: HandCoins,
  Payday: CircleDollarSign,
  Community: HeartHandshake,
  Market: ChartNoAxesCombined,
  Family: Baby,
}
const dice = [Dices, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6]
const tabs = { Board: Map, Finances: Wallet, Bank: Landmark, History }
const colors = ['#cf4530', '#12768a', '#7246a6', '#9c6002']
type Props = { game: Game; session: Session; home: () => void }
type Tab = keyof typeof tabs
type Action = (move: Move) => void
const stepTime = 112
const rollTime = 280

function Circuit({ game }: { game: Game }) {
  const [tile, setTile] = useState<number | null>(null)
  const p = game.players[game.active]
  const Die = dice[game.roll]
  const [step, setStep] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? game.roll : 0,
  )
  useEffect(() => {
    if (step >= game.roll) return
    const timer = setTimeout(() => setStep(step + 1), step ? stepTime : rollTime)
    return () => clearTimeout(timer)
  }, [step, game.roll])
  const position = (p.position - game.roll + step + route.length) % route.length
  const arrived = game.roll > 0 && step === game.roll
  const descriptions = {
    Deal: 'Choose an investment or save your cash.',
    Payday: 'Collect your cashflow and see new deals.',
    Life: 'A surprise bill or windfall.',
    Community: 'Sponsor a project for two bonuses.',
    Market: 'Sell equity for 25 points more.',
    Family: 'Add $240 per month, up to three children.',
  }
  return (
    <div className="circuit">
      {route.map((type, i) => {
        const Icon = tiles[type]
        const col = i <= 5 ? i + 1 : i <= 10 ? 6 : i <= 15 ? 16 - i : 1
        const row = i <= 5 ? 1 : i <= 10 ? i - 4 : i <= 15 ? 6 : 21 - i
        return (
          <button
            key={i}
            className={`tile ${type}`}
            style={{ gridColumn: col, gridRow: row }}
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
            <strong>{p.freeAt === null ? 'Rat Race' : 'Harbor Club'}</strong>
            <small>
              Turn {game.turn} · Market {game.market}%
            </small>
            <div className={`die ${game.roll ? 'toss' : ''}`}>
              <Die aria-label={game.roll ? `Rolled ${game.roll}` : 'Ready to roll'} />
            </div>
            {arrived && (
              <div className="landing-label">
                Rolled {game.roll} · {route[position]}
              </div>
            )}
          </>
        )}
      </div>
    </div>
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
      <div className="book-links" role="group" aria-label="Jump to">
        <button onClick={() => document.getElementById('book-income')?.scrollIntoView()}>Income</button>
        <button onClick={() => document.getElementById('book-assets')?.scrollIntoView()}>
          Balance sheet
        </button>
        <button onClick={() => document.getElementById('holdings')?.scrollIntoView()}>
          Investments
        </button>
      </div>
      <Worksheet key={seat} player={p} />
      <MoneyGuide player={p} />
      <h3 id="holdings">Investments ({p.assets.length})</h3>
      {!p.assets.length && <p>Find investments on Deal and Payday spaces.</p>}
      <div className="holdings">
        {p.assets.map((a, i) => (
          <div key={i} className="holding">
            <b>{a.name}</b>
            <small>
              {a.kind} · +{money(net(a))}/mo net
            </small>
            <small>
              Equity {money(a.price)} · Mortgage {money(a.mortgage)}
            </small>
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
      <Row title="Outstanding" value={p.credit} />
      <Row title="Available" value={p.freeAt === null ? limit : 0} />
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
              Monthly interest: {money(creditCost(loan))} ({creditRate}%). Your monthly cashflow would be{' '}
              {money(f.flow - creditCost(loan))}.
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
                Borrowing gives you cash today, not new income. Every payday you pay interest on the full
                balance until you repay it.
              </p>
              <Change label="Cash" before={p.cash} after={p.cash + loan} />
              <Change label="Bank debt" before={p.credit} after={p.credit + loan} />
              <Line label={`${money(loan)} × ${creditRate}% per month`}>{money(creditCost(loan))}</Line>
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
              <p className="note">You need {money(balance - p.cash)} more to repay this loan in full.</p>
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
  const dream = dreams[p.dream]
  const space = route[p.position]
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
      {p.freeAt !== null && (
        <Review
          className="primary"
          title={dream.name}
          trigger={
            <>
              <Trophy />
              Review dream · {money(dream.price)}
            </>
          }
          decision={
            p.cash >= dream.price
              ? { label: 'Fund dream', run: () => move({ type: 'dream' }) }
              : undefined
          }
        >
          <p>
            You have reached financial freedom. Funding this dream costs {money(dream.price)} in cash and
            wins the game immediately.
          </p>
          {p.cash >= dream.price ? (
            <Change label="Cash" before={p.cash} after={p.cash - dream.price} />
          ) : (
            <p>
              You still need {money(dream.price - p.cash)}. Save your paydays or review a sale without
              losing income coverage.
            </p>
          )}
        </Review>
      )}
      {!game.roll ? (
        <>
          <button className="primary roll" onClick={() => move({ type: 'roll' })}>
            <Dices />
            Roll dice
          </button>
          <small>
            {5 - (p.position % 5)} spaces to payday{p.bonus ? ` · ${p.bonus} bonuses left` : ''}
          </small>
        </>
      ) : (
        <>
          <Receipt game={game} showChange={showRollChange} />
          {!!game.offers.length && <h3>Choose a deal</h3>}
          {game.offers.map((a, i) => (
            <Offer
              key={a.name}
              game={game}
              index={i}
              buy={() => move({ type: 'buy', index: i })}
              bank={(loan) => open('Bank', loan)}
            />
          ))}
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
                Help run a workshop at the pier. You spend $600 now and earn a $500 teaching bonus on
                each of your next two paydays.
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
          {space === 'Market' && p.assets.length > 0 && (
            <button className="quiet" onClick={() => open('Finances')}>
              Review offers
            </button>
          )}
          <button className="primary" onClick={() => move({ type: 'pass' })}>
            End turn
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
  const [inspect, setInspect] = useState<number | null>(null)
  const seat = session.room?.seat ?? (game.players.some((p) => p.bot) ? 0 : game.active)
  const selected = inspect ?? seat
  const player = game.players[selected]
  const f = finances(player)
  const free = player.freeAt !== null
  const target = free ? (player.freeAt ?? 0) + goal : f.expenses
  const covered = free ? f.passive : f.income
  const mine = game.active === seat
  const previous = game.players[(game.active + game.players.length - 1) % game.players.length]
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!mine || tab !== 'Board' || !window.matchMedia('(max-width: 900px)').matches) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    if (!game.roll) {
      window.scrollTo({ top: 0, behavior })
      return
    }
    const timer = setTimeout(
      () => {
        if (panel.current && panel.current.getBoundingClientRect().top > innerHeight * 0.4) {
          window.scrollTo({ top: panel.current.offsetTop - 70, behavior })
        }
      },
      behavior === 'instant' ? 0 : rollTime + game.roll * stepTime + 340,
    )
    return () => clearTimeout(timer)
  }, [game.roll, mine, tab])
  const action: Action = (move) => {
    if (session.busy || session.offline) return
    session.move(move)
    setTab(move.type === 'sell' ? 'Finances' : 'Board')
    setInspect(null)
    if (move.type !== 'roll') window.scrollTo(0, 0)
  }
  const open = (next: Tab, amount = 500) => {
    setLoan(amount)
    setInspect(null)
    setTab(next)
    window.scrollTo(0, 0)
  }
  if (game.winner !== null)
    return (
      <section className="sheet victory">
        <Trophy size={70} />
        <h2>{game.players[game.winner].name} wins!</h2>
        <p>{game.reason}</p>
        <p>
          {game.turn} turns · Net worth {money(finances(game.players[game.winner]).worth)}
        </p>
        <details className="final-sheets">
          <summary>Final statements</summary>
          <Worksheet player={game.players[game.winner]} />
        </details>
        <button className="primary" onClick={home}>
          Main menu
        </button>
      </section>
    )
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
        <Circuit key={`${game.turn}-${game.roll}`} game={game} />
      </div>
      <section className="panel sheet" ref={panel}>
        <div className="identity">
          <ChessPawn color={colors[selected]} fill={colors[selected]} size={29} />
          <div>
            <h2>{player.name}</h2>
            <small>
              {jobs[player.job].name}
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
        <div className="panel-body" key={`${tab}-${game.turn}`}>
          {tab === 'Board' && (
            <>
              <div className="summary">
                <Row title="Monthly cashflow" value={f.flow} />
                <div className="row">
                  <span>{free ? 'Net passive income / goal' : 'Investment income / expenses'}</span>
                  <b>
                    {money(covered)} / {money(target)}
                  </b>
                </div>
                <progress
                  aria-label="Financial freedom"
                  value={Math.min(covered, target)}
                  max={target}
                />
                {player.lastChange &&
                player.lastChange.turn >= game.turn - game.players.length &&
                player.lastChange.action !== 'roll' ? (
                  <ChangeLink change={player.lastChange} show={() => open('Finances')} />
                ) : (
                  <MoneyGuide player={player} />
                )}
              </div>
              <fieldset disabled={session.busy || session.offline} aria-live="polite">
                <Actions game={game} session={session} move={mine ? action : undefined} open={open} />
              </fieldset>
              <div className="dream">
                <Sailboat />
                <div>
                  {dreams[player.dream].name}
                  <small>
                    {money(dreams[player.dream].price)} ·{' '}
                    {!free
                      ? 'Unlock in the Harbor Club'
                      : player.cash >= dreams[player.dream].price
                        ? 'Ready to fund'
                        : `${money(dreams[player.dream].price - player.cash)} still needed`}
                  </small>
                </div>
              </div>
              {game.log[0] !== `${game.turn}. ${player.name}: ${game.news}` && (
                <p className="recent">{game.log[0]}</p>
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
          {tab === 'Bank' && <Bank player={player} initial={loan} move={mine ? action : undefined} />}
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
