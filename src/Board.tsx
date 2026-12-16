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
import { debts, dreams, finances, goal, jobs, money, net, route, salePrice, service } from './game'
import type { Game, Move, Player } from './game'
import type { Session } from './session'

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

function Circuit({ game }: { game: Game }) {
  const [tile, setTile] = useState<number | null>(null)
  const p = game.players[game.active]
  const Die = dice[game.roll]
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
            aria-current={p.position === i ? 'step' : undefined}
            onClick={() => setTile(tile === i ? null : i)}
          >
            <Icon />
            <span>{type}</span>
            <div className="pawns">
              {game.players.map(
                (player, j) =>
                  player.position === i && (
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
            <div className="die" key={game.roll}>
              <Die aria-label={game.roll ? `Rolled ${game.roll}` : 'Ready to roll'} />
            </div>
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
  const f = finances(p)
  const j = jobs[p.job]
  return (
    <>
      <h3>Income statement</h3>
      <Row title="Salary" value={j.salary} />
      <Row title="Investment income" value={f.income} />
      <Row title="Total monthly income" value={j.salary + f.income} />
      <hr />
      <Row title="Taxes" value={j.tax} />
      <Row title="Living costs" value={j.living} />
      <Row title={`Children (${p.children})`} value={240 * p.children} />
      <Row title="Student loan interest" value={service(p.education)} />
      <Row title="Vehicle loan interest" value={service(p.vehicle)} />
      <Row title="Mortgage interest" value={service(f.mortgages)} />
      <Row title="Bank interest" value={p.credit * 0.05} />
      <Row title="Total monthly expenses" value={f.expenses} />
      <div className="total">
        <Row title="Monthly cashflow" value={f.flow} />
      </div>
      <h3>Balance sheet</h3>
      <Row title="Cash" value={p.cash} />
      <Row title="Holdings at cost" value={f.assets - p.cash} />
      <Row title="Total assets" value={f.assets} />
      <hr />
      <Row title="Mortgages" value={f.mortgages} />
      {debtKeys.map((key) => (
        <Row key={key} title={debts[key]} value={p[key]} />
      ))}
      <Row title="Total liabilities" value={f.liabilities} />
      <div className="total">
        <Row title="Net worth" value={f.worth} />
      </div>
      <h3>Investments ({p.assets.length})</h3>
      {!p.assets.length && <p>Find investments on Deal and Payday spaces.</p>}
      {p.assets.map((a, i) => (
        <div key={i} className="holding">
          <b>{a.name}</b>
          <small>
            {a.kind} · +{money(net(a))}/mo net
          </small>
          <small>
            Equity {money(a.price)} · Mortgage {money(a.mortgage)}
          </small>
          {move && (
            <button
              className="quiet"
              onClick={() => {
                if (
                  confirm(
                    `Sell ${a.name} for ${money(salePrice(game, a))} after closing its mortgage? You lose ${money(net(a))}/month.`,
                  )
                )
                  move({ type: 'sell', index: i })
              }}
            >
              Sell for {money(salePrice(game, a))}
            </button>
          )}
        </div>
      ))}
    </>
  )
}
const debtKeys = Object.keys(debts) as (keyof typeof debts)[]
function Bank({ player: p, move }: { player: Player; move?: Action }) {
  const [amount, setAmount] = useState(500)
  const limit = 6000 - p.credit
  const loan = Math.min(amount, limit)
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
              Monthly interest: {money(loan * 0.05)} (5%). Your monthly cashflow would be{' '}
              {money(finances(p).flow - loan * 0.05)}.
            </p>
            <button
              className="primary"
              disabled={!move}
              onClick={() => move?.({ type: 'borrow', amount: loan })}
            >
              Borrow {money(loan)}
            </button>
          </>
        )
      )}
      <h3>Repay debts</h3>
      <p>Pay off a balance to remove its monthly interest. Property loans close when sold.</p>
      {debtKeys.map((debt) => (
        <button
          key={debt}
          className="quiet"
          disabled={!move || !p[debt] || p.cash < p[debt]}
          onClick={() => move?.({ type: 'repay', debt })}
        >
          {debts[debt]} · {p[debt] ? money(p[debt]) : 'Paid'}
        </button>
      ))}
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
  open: (tab: Tab) => void
}) {
  const p = game.players[game.active]
  const dream = dreams[p.dream]
  const space = route[p.position]
  if (!move)
    return (
      <div className="actions">
        <h3>{p.name}’s turn</h3>
        <p>{game.news || 'Waiting for the next move…'}</p>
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
        <p>
          {game.news} Raise {money(-p.cash)} before continuing.
        </p>
        {p.assets.length ? (
          <button className="quiet" onClick={() => open('Finances')}>
            Sell investments
          </button>
        ) : (
          <button className="quiet" onClick={() => move({ type: 'restructure' })}>
            Clear bank credit and lose turn
          </button>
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
        <button
          className="primary"
          disabled={p.cash < dream.price}
          onClick={() => move({ type: 'dream' })}
        >
          <Trophy />
          Fund dream · {money(dream.price)}
        </button>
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
          <h3>{space === 'Deal' ? 'Choose a deal' : space}</h3>
          <p>{game.news}</p>
          {game.offers.map((a, i) => (
            <button
              key={a.name}
              className="deal"
              disabled={p.cash < a.price}
              onClick={() => move({ type: 'buy', index: i })}
            >
              <span>
                <b>{a.name}</b>
                <small>
                  {a.kind} · +{money(net(a))}/mo net
                </small>
                {a.mortgage > 0 && <small>{money(a.mortgage)} mortgage</small>}
              </span>
              <b>
                {p.cash < a.price ? 'Need' : 'Buy'}
                <br />
                {money(a.price)}
              </b>
            </button>
          ))}
          {space === 'Community' && (
            <button
              disabled={!!p.bonus || p.cash < 600}
              className="quiet"
              onClick={() => move({ type: 'give' })}
            >
              Give $600 · Earn $500 next two paydays
            </button>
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
  const [ready, setReady] = useState(game.turn)
  const [inspect, setInspect] = useState<number | null>(null)
  const seat = session.room?.seat ?? (game.players.some((p) => p.bot) ? 0 : game.active)
  const selected = inspect ?? seat
  const player = game.players[selected]
  const f = finances(player)
  const free = player.freeAt !== null
  const target = free ? (player.freeAt ?? 0) + goal : f.base
  const mine = game.active === seat
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!mine || !window.matchMedia('(max-width: 900px)').matches) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    if (!game.roll) {
      window.scrollTo({ top: 0, behavior })
      return
    }
    const timer = setTimeout(() => {
      if (panel.current && panel.current.getBoundingClientRect().top > innerHeight * 0.4) {
        window.scrollTo({ top: panel.current.offsetTop - 70, behavior })
      }
    }, 550)
    return () => clearTimeout(timer)
  }, [game.roll, mine])
  const action: Action = (move) => {
    if (session.busy || session.offline) return
    session.move(move)
    setTab('Board')
    setInspect(null)
  }
  const open = (next: Tab) => {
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
        <div className="panel-body" key={tab}>
          {tab === 'Board' && (
            <>
              <div className="summary">
                <Row title="Monthly cashflow" value={f.flow} />
                <div className="row">
                  <span>{free ? 'Income target' : 'Passive income'}</span>
                  <b>
                    {money(f.passive)} / {money(target)}
                  </b>
                </div>
                <progress
                  aria-label="Financial freedom"
                  value={Math.min(f.passive, target)}
                  max={target}
                />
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
                    {free ? 'Ready to fund' : 'Unlock in the Harbor Club'}
                  </small>
                </div>
              </div>
              <p className="recent">{game.log[0]}</p>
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
          {tab === 'Bank' && <Bank player={player} move={mine ? action : undefined} />}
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
