import type { ReactNode } from 'react'
import { ChevronRight, UsersRound } from 'lucide-react'
import { dreamPrice, dreams, finances, jobs, milestones, money } from './game'
import type { Game, Player } from './game'
import { portName, track } from './landing'
import { LeaveTable } from './LeaveTable'
import { DecisionReport } from './DecisionReceipt'
import { Review } from './Review'
import { Piece } from './Playbook'
import type { Session } from './session'
import { StatementTrend } from './Trading'
import { IncomeTarget } from './Turn'
import { Worksheet } from './Worksheet'
import './players.css'

type Table = { game: Game; colors: string[] }

function status(p: Player) {
  if (p.out) return 'Retired'
  if (p.absent) return p.absent === 'away' ? 'Away, bot playing' : 'Left, bot playing'
  if (p.cash < 0) return 'Cash shortfall'
  if (p.skip) return `Skipping ${p.skip} ${p.skip === 1 ? 'turn' : 'turns'}`
  const { ready, covered } = milestones(p)
  if (ready) return 'Ready for the Club'
  if (covered && p.contract) return 'Contract pending'
}

function PlayerList({ game, colors, seat, inspect }: Table & { seat?: number; inspect?: (index: number) => void }) {
  return (
    <div className="player-list">
      {game.players.map((p, i) => {
        const club = p.freeAt !== null
        const winner = i === game.winner
        const acting = game.winner === null && i === game.active
        const funded = winner && p.lastChange?.title.startsWith('Funded:')
        const label = winner ? 'Winner' : status(p) ?? (acting ? 'Acting now' : '')
        const row = (
          <>
            <div className="player-name">
              <Piece seat={i} size={28} color={colors[i]} />
              <div>
                <b>{p.name}{seat === i && ' (you)'}</b>
                <small>{track(p).name} · {jobs[p.job].name}</small>
              </div>
              {label && <strong>{label}</strong>}
              <ChevronRight size={20} />
            </div>
            <div className="player-totals">
              <span>Cash <b>{money(p.cash)}</b></span>
              <span>Net worth <b>{money(finances(p).worth)}</b></span>
            </div>
            {funded ? <small>Funded: {dreams[p.dream].name}</small> : !p.out && <IncomeTarget player={p} />}
            {club && !winner && (
              <small>{dreams[p.dream].name} at {portName(p.dream)} · {money(dreamPrice(game, p.dream))}</small>
            )}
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

export function Players({ game, colors, turn, seat, inspect, returnToBoard, chat, session }: Table & {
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
            <PlayerList game={game} colors={colors} seat={seat} inspect={(i) => { close(); inspect(i) }} />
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

export function FinalStatements({ game, colors }: Table) {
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
      <PlayerList game={game} colors={colors} />
    </section>
  )
}
