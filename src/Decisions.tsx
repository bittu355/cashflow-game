import { useState } from 'react'
import { BriefcaseBusiness, Dices, Handshake, HeartHandshake, Store, TriangleAlert } from 'lucide-react'
import {
  activeBid, availableCredit, canShift, debtCost, debts, diceChoices, disruptionCost,
  finances, gift, milestones, money, net, recovery, rescueRate, roundLoan, shiftPay,
  transferable,
} from './game'
import type { Game, Move, Player } from './game'
import { currentSpace, paySteps } from './landing'
import { Change, Line, Offer, Receipt, Review } from './Review'
import type { Session } from './session'
import { Trading } from './Trading'
import { BuyerOffer, Invitation, Port, RiskChoice } from './Turn'

type Choice = { game: Game; move: (action: Move) => void }

function DealHandoff({ game, move }: Choice) {
  const p = game.players[game.active]
  const a = game.offers[0]
  const r = game.referral
  const eligible = game.players.flatMap((x, i) =>
    i !== game.roller && x.freeAt === null && !x.out && x.cash >= 0 ? [i] : [])
  const [to, setTo] = useState(eligible[0])
  const [amount, setAmount] = useState(String(r ? Math.floor(r.fee / 2) : 250))
  const fee = Number(amount)
  const max = r ? Math.min(r.fee - 1, p.cash - a.price) : 5000
  const valid = !!amount && Number.isInteger(fee) && fee >= 0 && fee <= max
  if (r?.counter) {
    const buyer = game.players[r.to]
    return (
      <Review className="primary" title="Revised offer" trigger={`Review ${buyer.name}’s offer · ${money(r.fee)}`}
        decision={{ label: 'Accept offer', run: () => move({ type: 'accept' }) }}>
        <p>{buyer.name} will buy {a.name} and pay you {money(r.fee)} for the introduction. The payment and purchase happen together.</p>
        <Change label="Your cash" before={p.cash} after={p.cash + r.fee} />
        <Line label="Monthly income goes to">{buyer.name}</Line>
      </Review>
    )
  }
  if ((!r && (!transferable(game) || !eligible.length)) || max < 0) return null
  return (
    <Review className="quiet" title={r ? 'Offer a lower fee' : 'Offer this deal'}
      trigger={<><Handshake size={19} />{r ? 'Suggest a lower fee' : 'Offer to another player'}</>}
      decision={valid ? {
        label: r ? 'Send counteroffer' : 'Send offer',
        run: () => move(r ? { type: 'revise', fee } : { type: 'refer', to, fee }),
      } : undefined}>
      <p>{r ? 'If they accept, you buy the investment immediately. If they decline, the deal closes.' :
        'Give up this deal in exchange for a one-time fee. If they pass, nobody buys and no money changes hands.'}</p>
      <Line label={a.name}>{money(a.price)} {a.mortgage ? 'down' : 'cash'}</Line>
      <Line label="Monthly income to buyer">{money(net(a))}</Line>
      {!r && <label>Offer to
        <select value={to} onChange={(e) => setTo(+e.target.value)}>
          {eligible.map((seat) => <option key={seat} value={seat}>{game.players[seat].name}</option>)}
        </select>
      </label>}
      <label>Referral fee
        <input type="number" inputMode="numeric" min={0} max={max} step={1} value={amount}
          onChange={(e) => setAmount(e.target.value)} />
      </label>
      {valid ? (
        <>
          <Line label="Buyer pays now">{money(a.price + fee)}</Line>
          <Change label="Your cash if accepted" before={p.cash} after={r ? p.cash - a.price - fee : p.cash + fee} />
        </>
      ) : <p className="note">Choose a whole-dollar amount from $0 to {money(max)}.</p>}
    </Review>
  )
}

function Shift({ game, move }: Choice) {
  const p = game.players[game.active]
  if (game.roller !== game.active || !canShift(p, !!game.roll)) return null
  const pay = shiftPay(p)
  return (
    <Review className="quiet" title="Emergency port shift" trigger={`Work a shift · earn ${money(pay)}`}
      decision={{ label: 'Take shift', run: () => move({ type: 'shift' }) }}>
      <p>The night crew needs a hand unloading a ship. Get paid today, but miss your next turn. You can work again after two paydays if cash is tight.</p>
      <Change label="Cash" before={p.cash} after={p.cash + pay} />
      <p className="note">This is one-off pay. It does not count towards financial freedom.</p>
    </Review>
  )
}

function Bill({ game, move }: Choice) {
  const p = game.players[game.active]
  if (!game.finance) return null
  const { debt, cost } = game.finance
  const interest = debtCost(debt, p[debt] + cost) - debtCost(debt, p[debt])
  if (p.probation) return <p>Cash only during recovery. Credit reopens after {p.probation} paydays.</p>
  return (
    <>
      <small>Paid in cash. Keep this payment or move the bill to credit.</small>
      <Review className="quiet" title={debts[debt]} trigger={`Use ${debts[debt].toLowerCase()} · ${money(interest)}/mo`}
        decision={{ label: 'Use credit', run: () => move({ type: 'finance' }) }}>
        <p>Return the cash to your account and add the full bill to your debt. Interest continues until you pay off the whole balance.</p>
        <Change label="Cash" before={p.cash} after={p.cash + cost} />
        <Change label={debts[debt]} before={p[debt]} after={p[debt] + cost} />
        <Change label="Monthly cashflow" before={finances(p).flow} after={finances(p).flow - interest} />
      </Review>
    </>
  )
}

function Workout({ player: p, move }: { player: Player; move: Choice['move'] }) {
  const after = recovery(p)
  return (
    <Review className="quiet" title="Debt recovery" trigger="Review recovery plan"
      decision={{ label: after.out ? 'Retire from game' : 'Start recovery', run: () => move({ type: 'restructure' }) }}>
      <p>You have no investments left to sell. A debt plan clears the bank line and halves vehicle, card, store and consumer balances. Your home mortgage and student loan stay.</p>
      <Change label="Debts" before={finances(p).liabilities} after={finances(after).liabilities} />
      <Change label="Monthly cashflow" before={finances(p).flow} after={finances(after).flow} />
      <Change label="Cash" before={p.cash} after={after.cash} />
      <p className="note">{after.out
        ? 'Your repeat recovery would still leave no money each month. Accepting retires your seat.'
        : 'Work two turns at the port for a fresh cash buffer. New credit and Club entry are closed for two paydays. This is a game rule, not a real bankruptcy process.'}</p>
    </Review>
  )
}

function Give({ game, move }: Choice) {
  const p = game.players[game.active]
  const cost = gift(p)
  if (p.pass) return <p>Your ferry pass is already active. No donation is needed.</p>
  return (
    <Review className="quiet" title="Support the community" trigger={<><HeartHandshake /> Donate {money(cost)}</>}
      decision={p.cash >= cost ? { label: `Donate ${money(cost)}`, run: () => move({ type: 'give' }) } : undefined}>
      <p>{p.freeAt === null
        ? 'Give one twelfth of your monthly income before bills, rounded up. Choose one or two dice on each of your next two rolls.'
        : 'This one-off gift lets you choose one, two or three dice on every remaining roll.'}</p>
      <p>Use fewer dice to aim for a nearby space or more to reach a payday sooner.</p>
      {p.cash >= cost ? <Change label="Cash" before={p.cash} after={p.cash - cost} />
        : <p className="note">You need {money(cost - p.cash)} more.</p>}
    </Review>
  )
}

function Ready({ game, move }: Choice) {
  const p = game.players[game.active]
  const steps = paySteps(p)[0]
  const choices = diceChoices(p)
  const ready = milestones(p).ready
  const loss = disruptionCost(p).loss
  return (
    <>
      {ready && <Invitation game={game} move={move} />}
      {!!loss && <p className="response"><TriangleAlert size={18} /> Next payday: 50% chance of losing {money(loss)} in income.</p>}
      {choices.length === 1 ? (
        <button className={ready ? 'quiet' : 'primary roll'} onClick={() => move({ type: 'roll' })}>
          <Dices />{ready ? 'Stay in the city and roll' : 'Roll dice'}
        </button>
      ) : (
        <>
          <small>{p.freeAt === null ? `Ferry pass · ${p.pass} rolls left` : 'Permanent ferry pass'} · Choose your dice</small>
          <div className="dice-options">
            {choices.map((dice) => (
              <button key={dice} className="primary roll" onClick={() => move({ type: 'roll', dice })}>
                Roll {dice}
              </button>
            ))}
          </div>
        </>
      )}
      <small>{steps} {steps === 1 ? 'space' : 'spaces'} to {p.freeAt === null ? 'payday' : 'the next port'}</small>
      <Shift game={game} move={move} />
    </>
  )
}

export function Actions({ game, seat, session, move, open }: {
  game: Game
  seat: number
  session: Session
  move?: Choice['move']
  open: (tab: 'Bank' | 'Finances', loan?: number) => void
}) {
  const p = game.players[game.active]
  const roller = game.players[game.roller]
  const space = currentSpace(roller)
  const risk = space === 'Risk' && !!disruptionCost(p).loss
  const shared = game.active !== game.roller
  const r = game.referral
  const showChange = move && p.lastChange?.turn === game.turn &&
    (p.lastChange.action === 'roll' || p.lastChange.action === 'draw') ? () => open('Finances') : undefined
  if (!move) return (
    <div className="actions">
      <h3>{p.name}’s {shared || r ? 'decision' : 'turn'}</h3>
      {game.queue.includes(seat) && <p className="response">You can respond after {p.name}. Watch for your turn.</p>}
      {game.story ? <Receipt game={game} seat={seat} /> : <p>Waiting for the next move…</p>}
      {session.room?.idle && (
        <button className="quiet" onClick={() => session.command('skip')}>Skip inactive turn</button>
      )}
    </div>
  )
  if (!game.roll && p.cash >= 0) return <div className="actions"><Ready game={game} move={move} /></div>
  const props = { game, move }
  const short = p.cash < 0
  const limit = availableCredit(p)
  const next = game.queue[0]
  const endLabel = r ? 'Decline deal' : game.exchange ? 'Pass on trading' : risk ? 'Take the risk'
    : activeBid(game) ? 'Keep investment' : shared ? 'Finish response' : 'End turn'
  return (
    <div className="actions">
      {shared && <b className="response">{r ? `${roller.name} offers you this deal for a ${money(r.fee)} fee.` :
        `Your decision on ${roller.name}’s roll. This does not use your turn.`}</b>}
      {game.story && <Receipt game={game} seat={seat} showChange={showChange} />}
      <Bill {...props} />
      {short ? (
        <>
          <h3>Cash shortfall: {money(-p.cash)}</h3>
          <p>Cover the shortfall before continuing.</p>
          <Shift {...props} />
          {!!limit && <button className="primary" onClick={() => open('Bank', Math.min(limit, roundLoan(-p.cash)))}>Review bank credit</button>}
          {p.assets.length ? (
            <>
              <button className="quiet" onClick={() => open('Finances')}>Sell investments</button>
              <small>Recover {rescueRate}% of the cash invested, or take a better buyer offer if available. Deposits return the full amount.</small>
            </>
          ) : <Workout player={p} move={move} />}
        </>
      ) : (
        <>
          {space === 'Deal' && !game.chosen && (
            <div className="decks">
              <button onClick={() => move({ type: 'draw', size: 'small' })}>
                <Store /><b>Small deal</b><small>Up to $4,200 or trading</small>
              </button>
              <button onClick={() => move({ type: 'draw', size: 'large' })}>
                <BriefcaseBusiness /><b>Big deal</b><small>Up to $16,200 down</small>
              </button>
            </div>
          )}
          {game.exchange && <Trading {...props} />}
          {game.offers.length > 0 && (
            <>
              {!r?.counter && <Offer game={game} index={0} buy={() => move({ type: 'buy', index: 0 })} bank={(loan) => open('Bank', loan)} />}
              <DealHandoff {...props} />
            </>
          )}
          {game.bid && <BuyerOffer {...props} />}
          {space === 'Port' && <Port {...props} />}
          {risk && <RiskChoice {...props} />}
          {space === 'Community' && <Give {...props} />}
          {space === 'Layoff' && (
            <>
              <p className="response">Salary and tax pause. Miss {p.skip} turns. Your ferry pass ends, but shared deals stay open.</p>
              <Review className="quiet" title="Return to work sooner" trigger="Retrain · $850"
                decision={p.cash >= 850 ? { label: 'Pay $850', run: () => move({ type: 'train' }) } : undefined}>
                <p>Training saves one missed turn. Your salary and tax return at the start of your next active turn.</p>
                {p.cash >= 850 ? <Change label="Cash" before={p.cash} after={p.cash - 850} /> : <p>You need {money(850 - p.cash)} more.</p>}
              </Review>
            </>
          )}
          {next !== undefined && <small>Next to respond: {game.players[next].name}</small>}
          <button className={space === 'Deal' || game.offers.length || game.exchange || game.bid || r ? 'quiet finish' : 'primary finish'}
            onClick={() => move({ type: 'pass' })}>
            {endLabel}
          </button>
        </>
      )}
    </div>
  )
}
