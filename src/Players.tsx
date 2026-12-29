import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight, UsersRound } from 'lucide-react'
import { dreamPaid, dreams, dreamTotal, finances, jobs, money, quitting } from './game'
import type { Game, Player } from './game'
import { track } from './landing'
import { LeaveTable } from './LeaveTable'
import { DecisionReport } from './DecisionReceipt'
import { Review } from './Review'
import { Piece } from './Art'
import { coinOf } from './room'
import type { Session } from './session'
import { StatementTrend } from './Trading'
import { IncomeTarget } from './Turn'
import { Worksheet } from './Worksheet'
import './players.css'

type Table = { game: Game }

function status(p: Player) {
  if (p.out) return 'Out'
  if (p.absent) return p.absent === 'away' ? 'Away, bot playing' : 'Left, bot playing'
  if (p.cash < 0) return 'Cash shortfall'
  if (p.skip) return `Skipping ${p.skip} ${p.skip === 1 ? 'turn' : 'turns'}`
  const { ready, covered } = quitting(p)
  if (ready) return 'Could quit'
  if (covered && p.contract) return 'Contract pending'
}

function PlayerList({ game, seat, inspect }: Table & { seat?: number; inspect?: (index: number) => void }) {
  return (
    <div className="player-list">
      {game.players.map((p, i) => {
        const winner = i === game.winner
        const acting = game.winner === null && i === game.active
        const label = winner ? 'Winner' : status(p) ?? (acting ? 'Acting now' : '')
        const row = (
          <>
            <div className="player-name">
              <Piece seat={i} coin={coinOf(game.players, i)} size={52} />
              <div>
                <b>{p.name}{seat === i && ' (you)'}</b>
                <small>{track(p).name}{p.freeAt === null && ` · ${jobs[p.job].name}`}</small>
              </div>
              {label && <strong>{label}</strong>}
              <ChevronRight size={20} />
            </div>
            {inspect ? <div className="player-free"><b>{money(p.cash)}</b>
              <span className="free-bar" style={{ '--share': p.freeAt !== null ? dreamPaid(p) / dreamTotal(p) : quitting(p).share } as CSSProperties}>
                {p.out ? 'Out' : p.freeAt !== null ? `${p.funded} of 3 dream stages` : `${Math.floor(quitting(p).share * 100)}% free`}</span></div>
              : <><div className="player-totals">
              <span>Cash <b>{money(p.cash)}</b></span>
              <span>Net worth <b>{money(finances(p).worth)}</b></span>
            </div>
            {!p.out && <IncomeTarget player={p} />}
            <small>Dream: {dreams[p.dream].name}</small></>}
          </>
        )
        const style = `player-row${acting || winner ? ' featured' : ''}`
        return inspect ? (
          <button key={i} className={style} onClick={() => inspect(i)}>{row}</button>
        ) : (
          <Review key={i} className={style} trigger={row} title={`${p.name}: final statements`}>
            <DecisionReport report={game.reports?.[i]} />
            <Worksheet player={p} />
            <StatementTrend player={p} />
          </Review>
        )
      })}
    </div>
  )
}

export function Players({ game, turn, seat, inspect, returnToBoard, chat, session }: Table & {
  chat?: ReactNode; session: Session
  turn: string; seat: number; inspect: (index: number) => void; returnToBoard?: () => void
}) {
  return (
    <div className="player-strip">
      <Review title="Players" className="show-players"
        trigger={<><UsersRound size={19} /> Players ({game.players.length}) <ChevronRight size={16} /></>}>
        {(close) => (
          <>
            <b role="status">{turn} · Turn {game.turn}</b>
            {!!game.queue.length && <p>Next to respond: {game.queue.map((i) => game.players[i].name).join(', ')}.</p>}
            <p>Tap a player to see their finances.</p>
            <PlayerList game={game} seat={seat} inspect={(i) => { close(); inspect(i) }} />
            <LeaveTable session={session} />
          </>
        )}
      </Review>
      {chat}
      <div role="status">
        {returnToBoard ? (
          <button className="turn-link" aria-label={`Return to ${turn.toLowerCase()}`} onClick={returnToBoard}>
            {turn} <ChevronRight size={18} />
          </button>
        ) : turn}
      </div>
    </div>
  )
}

export function FinalStatements({ game }: Table) {
  if (game.players.length === 1) return (
    <details className="final-sheets">
      <summary>Final statements</summary>
      <DecisionReport report={game.reports?.[0]} />
      <Worksheet player={game.players[0]} />
      <StatementTrend player={game.players[0]} />
    </details>
  )
  return (
    <section className="results">
      <h3>Final statements</h3>
      <p>Tap a player to review their finances and history.</p>
      <PlayerList game={game} />
    </section>
  )
}
