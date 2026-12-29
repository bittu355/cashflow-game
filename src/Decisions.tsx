import { useState } from 'react'
import { BriefcaseBusiness, Dices, HandHeart, Handshake, Store, TriangleAlert } from 'lucide-react'
import {
  activeBid, availableCredit, debtCost, debts, diceChoices, disruptionCost,
  dreamReady, finances, gift, money, net, quitting, recovery, rescueRate, roundLoan,
  transferable,
} from './game'
import type { Game, Move, Player } from './game'
import { regularOffer } from './deals'
import { dealPreview } from './investments'
import type { DealPreview } from './investments'
import { currentSpace, paySteps } from './landing'
import { DealRisk, DealSheet, Impact } from './DealSheet'
import { Change, Line, Offer, Receipt, Review } from './Review'
import type { Session } from './session'
import { Trading } from './Trading'
import { BuyerActions, BuyerOffer, DreamStep, LifeOffer, Protect, Quit, RiskChoice, RunIt } from './Turn'
import type { DealWork } from './useDealWork'

type Choice = { game: Game; move: (action: Move) => void }

function CompareFees({ game, proposed }: { game: Game; proposed: DealPreview }) {
  const current = dealPreview(game)
  return (
    <details>
      <summary>Compare both fees</summary>
      <p>Current offer on the left, your counter on the right. Both keep any confirmed loan and borrow only what is still needed.</p>
      <Change label="One-time fee" before={current.fee} after={proposed.fee} />
      {current.possible ? <>
        <Change label="Further borrowing" before={current.loan} after={proposed.loan} />
        <Change label="Cash left" before={current.cash} after={proposed.cash} />
        <Change label="Monthly change" before={current.combined} after={proposed.combined} />
        <small>A fee is paid once. It affects monthly cashflow only if it changes what you borrow.</small>
      </> : <p>Cash and available credit cannot cover the original offer.</p>}
    </details>
  )
}

function DealHandoff({ game, move, work, bank, chat }: Choice & {
  work: DealWork; bank: (amount: number) => void; chat?: Session['chat']
}) {
  const p = game.players[game.active]
  const a = game.offers[0]
  const r = game.referral
  const eligible = game.players.flatMap((x, i) =>
    i !== game.roller && x.freeAt === null && !x.out && x.cash >= 0 ? [i] : [])
  const [to, setTo] = useState(eligible[0])
  const [amount, setAmount] = useState(work.counter ?? (r && work.hidden ? '' : String(r ? Math.floor(r.fee / 2) : 250)))
  const [compare, setCompare] = useState(false)
  const regular = regularOffer(game)
  const discuss = chat && game.deal ? (restore: () => void) => chat.show(game.deal!.id, restore) : undefined
  const fee = Number(amount)
  const max = r ? regular ? r.fee - 1 : Math.min(r.fee - 1, p.cash - a.price) : 5000
  const valid = !!amount && Number.isInteger(fee) && fee >= 0 && fee <= max
  if (r?.counter) {
    const buyer = game.players[r.to]
    const deal = dealPreview(game)
    return (
      <Review className="primary" title="Revised offer" trigger={`Review ${buyer.name}’s offer · ${money(r.fee)}`}
        discuss={discuss}
        decision={{ label: 'Accept offer', run: () => move({ type: 'accept' }) }}>
        <p>{buyer.name} will buy {a.name} and pay you {money(r.fee)} for the introduction. The payment and purchase happen together.</p>
        <Change label="Your cash" before={p.cash} after={p.cash + r.fee} />
        <Line label="Monthly income goes to">{buyer.name}</Line>
        {regular && <>
          <h3>{buyer.name} if accepted</h3>
          <Impact deal={deal} />
          <DealRisk deal={deal} />
          <small>Declining ends the deal without a fee. Any bank loan stays with the borrower.</small>
        </>}
      </Review>
    )
  }
  if ((!r && (!transferable(game) || !eligible.length)) || max < 0) return null
  const reveal = !work.hidden || compare
  const deal = regular && valid ? dealPreview(game, { fee, seat: r?.to ?? to }) : undefined
  const needsBank = r && deal && deal.shortfall > 0
  const decision = !valid || (r && !reveal) ? undefined :
    needsBank ? deal.possible ? {
      label: 'Visit bank',
      run: () => { work.setCounter(amount); bank(deal.loan) },
    } : undefined : {
      label: r ? 'Send counteroffer' : 'Send offer',
      run: () => move(r ? { type: 'revise', fee } : { type: 'refer', to, fee }),
    }
  return (
    <Review className="quiet" title={r ? 'Offer a lower fee' : 'Offer this deal'}
      discuss={discuss}
      trigger={<><Handshake size={19} />{r ? 'Suggest a lower fee' : 'Offer to another player'}</>}
      decision={decision}>
      <p>{r ? 'If they accept, you buy the investment immediately. If they decline, the deal closes.' :
        'Give up the deal for a one-time fee. If they pass, nobody buys and no fee is paid.'}</p>
      <Line label={a.name}>{money(a.price)} {a.mortgage ? 'down' : 'cash'}</Line>
      {regular ? <>
        <Line label="Gross payout per month">{money(a.income)}</Line>
        {!!a.mortgage && <Line label="Attached debt">{money(a.mortgage)}</Line>}
      </> : <Line label="Monthly income to buyer">{money(net(a))}</Line>}
      {!r && <label>Offer to
        <select value={to} onChange={(e) => setTo(+e.target.value)}>
          {eligible.map((seat) => <option key={seat} value={seat}>{game.players[seat].name}</option>)}
        </select>
      </label>}
      <label>Referral fee (once)
        <input type="number" inputMode="numeric" min={0} max={max} step={1} value={amount}
          onChange={(e) => {
            setAmount(e.target.value)
            setCompare(false)
            work.setCounter()
          }} />
      </label>
      {valid && !reveal && <button className="quiet" onClick={() => setCompare(true)}>Show financing</button>}
      {valid && reveal && (
        <>
          <Line label="Buyer pays now">{money(a.price + fee)}</Line>
          {(!r || !regular) && <Change label="Your cash if accepted" before={p.cash} after={r ? p.cash - a.price - fee : p.cash + fee} />}
          {deal && <>
            <h3>{deal.player.name} if accepted</h3>
            <Line label="Cash available now">{money(deal.player.cash)}</Line>
            {!deal.possible ? <p className="note">Cash and available credit cannot cover this amount.</p> : <>
              {r && <CompareFees game={game} proposed={deal} />}
              {!!deal.loan && <p>Assumes {money(deal.loan)} more bank credit. {r && 'Borrow first, then return here to send the counteroffer.'}</p>}
              <Impact deal={deal} />
              <DealRisk deal={deal} />
            </>}
          </>}
        </>
      )}
      {!valid && <p className="note">Choose a whole-dollar amount from $0 to {money(max)}.</p>}
      {regular && <small>The fee is not income each month. A bank loan stays in place even if the offer is declined.</small>}
    </Review>
  )
}

function Bill({ game, move }: Choice) {
  const p = game.players[game.active]
  if (!game.finance) return null
  const { debt, cost } = game.finance
  const interest = debtCost(debt, p[debt] + cost) - debtCost(debt, p[debt])
  return (
      <Review className="quiet" title={debts[debt]} trigger={`Use ${debts[debt].toLowerCase()} · ${money(interest)}/mo`}
        decision={{ label: 'Use credit', run: () => move({ type: 'finance' }) }}>
        <p>Return the cash to your account and add the full bill to your debt. Interest continues until you pay off the whole balance.</p>
        <Change label="Cash" before={p.cash} after={p.cash + cost} />
        <Change label={debts[debt]} before={p[debt]} after={p[debt] + cost} />
        <Change label="Monthly cashflow" before={finances(p).flow} after={finances(p).flow - interest} />
      </Review>
  )
}

function Bankruptcy({ player: p, move }: { player: Player; move: Choice['move'] }) {
  const after = recovery(p)
  return (
    <Review className="quiet" title="Bankruptcy" trigger="Review bankruptcy"
      decision={{ label: after.out ? 'Retire from game' : 'Declare bankruptcy', run: () => move({ type: 'restructure' }) }}>
      <p>You have no investments left to sell. The bank writes off the unpaid balance and half of your bank loan, vehicle loan, card, store and consumer debts. Your home mortgage and student loan stay.</p>
      <Change label="Debts" before={finances(p).liabilities} after={finances(after).liabilities} />
      <Change label="Monthly cashflow" before={finances(p).flow} after={finances(after).flow} />
      <Change label="Cash" before={p.cash} after={after.cash} />
      <p className="note">{after.out
        ? 'Even with half the debts gone, nothing would be left each month. Accepting retires your seat.'
        : 'You miss three turns and start again with no cash. This is a game rule, not a real bankruptcy process.'}</p>
    </Review>
  )
}

function Give({ game, move }: Choice) {
  const p = game.players[game.active]
  const cost = gift(p)
  if (p.pass) return <p>People already owe you favours. No donation is needed.</p>
  return (
    <Review className="quiet" title="Support the community" trigger={<><HandHeart /> Donate {money(cost)}</>}
      decision={p.cash >= cost ? { label: `Donate ${money(cost)}`, run: () => move({ type: 'give' }) } : undefined}>
      <p>Give 10% of your total monthly income, rounded up. People remember it: you choose how many dice to roll on each of your next three turns.</p>
      <p>Use fewer dice to aim for a nearby space or more to reach a payday sooner.</p>
      {p.cash >= cost ? <Change label="Cash" before={p.cash} after={p.cash - cost} />
        : <p className="note">You need {money(cost - p.cash)} more.</p>}
    </Review>
  )
}

function Ready({ game, move }: Choice) {
  const p = game.players[game.active]
  const free = p.freeAt !== null
  const steps = paySteps(p)[0]
  const choices = diceChoices(p)
  const ready = quitting(p).ready
  const loss = disruptionCost(p).loss
  const flow = finances(p).flow
  return (
    <>
      {ready && <Quit game={game} move={move} />}
      {!!loss && <p className="response"><TriangleAlert size={18} /> Next payday: 50% chance of losing {money(loss)} in income.</p>}
      {free && flow < 0 && <>
        <p className="response"><TriangleAlert size={18} /> You lose {money(-flow)} a month. Sell something, wait for better news, or go back to work.</p>
        <Review className="quiet" title="Go back to work" trigger="Go back to work"
          decision={{ label: 'Go back to work', run: () => move({ type: 'return' }) }}>
          <p>Your salary starts again and you are back in the Matrix. You keep your investments, your debts and any dream stages you have paid for. You can quit again when your income allows it.</p>
        </Review>
      </>}
      {free && <>
        <DreamStep game={game} move={move} />
        <RunIt game={game} move={move} />
      </>}
      <div className={ready && choices.length === 1 ? undefined : 'dock'}>
        {choices.length > 1 ? <>
          <small>{p.pass} {p.pass === 1 ? 'favour' : 'favours'} left. Choose your dice.</small>
          <div className="dice-options">
            {choices.map((dice) => (
              <button key={dice} className="primary roll" onClick={() => move({ type: 'roll', dice })}>
                Roll {dice}
              </button>
            ))}
          </div>
        </> : !ready && <button className="primary roll" onClick={() => move({ type: 'roll' })}>
          <Dices /> Roll dice
        </button>}
        <small>{steps} {steps === 1 ? 'space' : 'spaces'} to {free ? 'the next payout' : 'payday'}</small>
      </div>
    </>
  )
}

export function Actions({ game, seat, session, move, open, work }: {
  game: Game
  work: DealWork
  seat: number
  session: Session
  move?: Choice['move']
  open: (tab: 'Bank' | 'Finances', loan?: number) => void
}) {
  const p = game.players[game.active]
  const roller = game.players[game.roller]
  const space = currentSpace(roller)
  const risk = !!game.risk && !!disruptionCost(p).loss
  const shared = game.active !== game.roller
  const r = game.referral
  const showChange = move && p.lastChange?.turn === game.turn &&
    (p.lastChange.action === 'roll' || p.lastChange.action === 'draw') ? () => open('Finances') : undefined
  if (!move) return (
    <div className="actions">
      <h3>{p.name}’s {shared || r ? 'decision' : 'turn'}</h3>
      {game.queue.includes(seat) && <p className="response">You can respond after {p.name}. Watch for your turn.</p>}
      {game.story ? <Receipt game={game} seat={seat} /> : <p>Waiting for the next move…</p>}
      {regularOffer(game) && <DealSheet game={game} chat={session.chat} />}
      {session.room?.idle && !p.bot && <>
        <p>{p.name} has been away for three minutes. They can take their seat back when they return.</p>
        <button className="quiet" onClick={() => session.command('cover')}>Let a bot play for {p.name}</button>
      </>}
    </div>
  )
  if (!game.roll && p.cash >= 0) return <div className="actions"><Ready game={game} move={move} /></div>
  const props = { game, move }
  const short = p.cash < 0
  const limit = availableCredit(p)
  const next = game.queue[0]
  const side = game.deal?.sides.find(s => s.seat === seat)
  const extraCredit = side ? p.credit - side.before.credit : 0
  const buy = () => move({ type: 'buy', index: 0 })
  const bank = (amount: number) => open('Bank', amount)
  const endLabel = r ? 'Decline deal' : game.exchange ? 'Pass on trading' : risk ? 'Take the risk'
    : activeBid(game) ? 'Keep investment' : shared ? 'Finish response' : game.offers.length ? 'Pass on this deal' : game.choice ? 'No, thank you' : 'End turn'
  const quietEnd = space === 'Deal' || game.offers.length || game.exchange || game.bid || game.choice || risk || r
  return (
    <div className="actions">
      {shared && <b className="response">{r ? `${roller.name} offers you this deal for a ${money(r.fee)} fee.` :
        `Your decision on ${roller.name}’s roll. This does not use your turn.`}</b>}
      {game.story && <Receipt game={game} seat={seat} showChange={showChange} />}
      {short ? (
        <>
          <div className="dock">
            <h3>Cash shortfall: {money(-p.cash)}</h3>
            <Bill {...props} />
            {!!limit && <button className="primary" onClick={() => open('Bank', Math.min(limit, roundLoan(-p.cash)))}>Review bank credit</button>}
            {p.assets.length ? (
              <button className={limit ? 'quiet' : 'primary'} onClick={() => open('Finances')}>Sell investments</button>
            ) : p.freeAt === null && <Bankruptcy player={p} move={move} />}
            {p.freeAt !== null && !shared && <Review className="quiet" title="Go back to work" trigger="Go back to work"
              decision={{ label: 'Go back to work', run: () => move({ type: 'return' }) }}>
              <p>With a salary the bank will lend to you again. You keep your investments, your debts and any dream stages you have paid for.</p>
            </Review>}
          </div>
          {!!p.assets.length && <small>The bank pays {rescueRate}% of the cash you put in, unless a buyer offers more. Deposits return the full amount.</small>}
        </>
      ) : (
        <>
          {game.bid && <BuyerOffer {...props} />}
          {space === 'Downsized' && !shared && (
            <p className="response">You paid one month of expenses. Miss {p.skip} turns. You can still sell when a card names what you own.</p>
          )}
          {extraCredit > 0 && <p className="response">You borrowed {money(extraCredit)} since this offer. {money(debtCost('credit', extraCredit))}/mo in interest stays even if you pass.</p>}
          {r?.counter && <small>Declining transfers no fee. The buyer keeps any loan.</small>}
          <div className="dock">
            {space === 'Deal' && !game.chosen && (
              <div className="decks">
                <button onClick={() => move({ type: 'draw', size: 'small' })}>
                  <Store /><b>Local deal</b><small>Up to $5,000</small>
                </button>
                <button onClick={() => move({ type: 'draw', size: 'large' })}>
                  <BriefcaseBusiness /><b>Major deal</b><small>From $6,000</small>
                </button>
              </div>
            )}
            {game.offers.length > 0 && !r?.counter && (regularOffer(game) ?
              <DealSheet game={game} work={work} buy={buy} bank={bank} chat={session.chat} /> :
              <Offer game={game} index={0} buy={buy} bank={bank} />)}
            {game.exchange && <Trading {...props} />}
            {game.bid && <BuyerActions {...props} />}
            {risk && <><RiskChoice game={game} /><Protect {...props} /></>}
            {game.choice && <LifeOffer {...props} />}
            {space === 'Charity' && <Give {...props} />}
            {p.freeAt !== null && !shared && dreamReady(game).ready && <DreamStep {...props} />}
            {game.finance && <small>Paid in cash. Keep this payment or move the bill to credit.</small>}
            <div className="dock-row">
              <Bill {...props} />
              {game.offers.length > 0 && <DealHandoff {...props} work={work} bank={bank} chat={session.chat} />}
              <button className={quietEnd ? 'quiet finish' : 'primary next finish'} onClick={() => move({ type: 'pass' })}>
                {endLabel}
              </button>
            </div>
            {next !== undefined && <small>Next to respond: {game.players[next].name}</small>}
          </div>
        </>
      )}
    </div>
  )
}
