import {
  Anchor,
  Check,
  ChevronRight,
  Handshake,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Trophy,
} from 'lucide-react'
import {
  activeBid,
  disruptionCost,
  dreams,
  finances,
  goal,
  milestones,
  money,
  net,
  qualifyingPaydays,
  saleQuote,
} from './game'
import type { Game, Move, Player } from './game'
import { counterPoints, quote } from './listings'
import { Change, HoldingReview, Line, Review, SaleResult } from './Review'
import './turn.css'

type Choice = { game: Game; move: (action: Move) => void }

export function Progress({ player: p }: { player: Player }) {
  const f = finances(p)
  const club = p.freeAt !== null
  const target = p.freeAt === null ? f.expenses : p.freeAt + goal
  const covered = club ? f.passive : f.income
  const { reserve, ready, hasVenture } = milestones(p)
  const count = (club ? p.clubPayouts : p.coveredPaydays) ?? 0
  return (
    <div className="progress-report">
      <div className="row">
        <span>Monthly cashflow</span>
        <b>{money(f.flow)}</b>
      </div>
      <div className="row">
        <span>{club ? 'Net investment income / goal' : 'Investment income / expenses'}</span>
        <b>
          {money(covered)} / {money(target)}
        </b>
      </div>
      <progress
        aria-label={club ? 'Income goal' : 'Financial freedom'}
        value={Math.max(0, Math.min(covered, target))}
        max={target}
      />
      {club ? (
        <small>
          {hasVenture
            ? `Payouts with a Club investment: ${count}/${qualifyingPaydays}`
            : 'For your dream, buy a Club investment and collect two payouts.'}
        </small>
      ) : ready ? (
        <small className="ready">
          <Anchor size={16} /> Finish with {money(reserve)} to enter the Harbor Club.
        </small>
      ) : (
        <small className="milestones">
          <span>
            Covered paydays{' '}
            <b>
              {count}/{qualifyingPaydays}
            </b>
          </span>
          <span>
            Reserve goal <b>{money(reserve)}</b>
            {p.cash >= reserve && <Check size={16} aria-label="Saved" />}
          </span>
        </small>
      )}
    </div>
  )
}

export function Crossing({ player }: { player: Player }) {
  const entered = player.freeAt !== null
  return (
    <div className="crossing" role="status">
      {entered ? <Anchor size={28} /> : <RotateCcw size={26} />}
      <div>
        <h3>{entered ? 'You escaped the Rat Race!' : 'Back to the Rat Race'}</h3>
        <p>
          {entered
            ? 'Welcome to the Harbor Club. Salary and its tax stop. Investments pay every four spaces.'
            : 'Your investments no longer cover your bills. Your salary and its tax restart. Rebuild your two-payday streak.'}
        </p>
      </div>
    </div>
  )
}

export function Dream({ game, move }: Choice) {
  const p = game.players[game.active]
  const dream = dreams[p.dream]
  const { canFund, hasVenture, reserve, dreamShortfall } = milestones(p)
  return (
    <Review
      className={canFund ? 'primary dream-ready' : 'quiet'}
      title={dream.name}
      trigger={
        <>
          <Trophy size={20} />
          {canFund ? 'Fund' : 'Review'} dream · {money(dream.price)}
        </>
      }
      decision={canFund ? { label: 'Fund dream', run: () => move({ type: 'dream' }) } : undefined}
    >
      <p>
        Earn two payouts while you own a Club investment, then pay for the dream without touching
        your reserve.
      </p>
      <Line label="Club investment">{hasVenture ? 'Owned' : 'Buy one first'}</Line>
      <Line label="Club payouts">
        {p.clubPayouts ?? 0} / {qualifyingPaydays}
      </Line>
      <Line label="Dream price">{money(dream.price)}</Line>
      <Line label="Cash to keep in reserve">{money(reserve)}</Line>
      <Line label="Total cash needed">{money(dream.price + reserve)}</Line>
      {canFund ? (
        <>
          <Change label="Cash" before={p.cash} after={p.cash - dream.price} />
          <p className="note">Funding your dream wins the game.</p>
        </>
      ) : (
        <p className="note">
          {dreamShortfall
            ? `Save another ${money(dreamShortfall)}.`
            : 'You have enough cash. Finish the investment and payout steps to win.'}
        </p>
      )}
      <p>
        Or grow monthly investment income after mortgage interest by {money(goal)} from your entry
        amount to win automatically.
      </p>
    </Review>
  )
}

export function BuyerOffer({ game, move }: Choice) {
  const bid = game.bid
  if (!bid) return null
  const p = game.players[game.active]
  if (bid.status === 'sold')
    return (
      <div className="response" role="status">
        <Handshake /> Sale complete. {bid.closing ?? 'You sold at the regular market price.'}
      </div>
    )
  const a = p.assets[bid.index]
  const sale = saleQuote(game, bid.index)
  const raised = quote(a, game.market, bid.premium + counterPoints)
  const regular = quote(a, game.market)
  return (
    <div className="buyer">
      {bid.status === 'withdrawn' && (
        <p role="status" className="response">
          The buyer walked away. You can still sell at the regular market price.
        </p>
      )}
      {bid.status === 'raised' && (
        <p role="status" className="response">
          <Handshake /> Counteroffer accepted. You still decide whether to sell.
        </p>
      )}
      <div className="bid-sheet">
        <Line label={activeBid(game) ? `Offer · ${sale.premium}% above market` : 'Market price'}>
          {money(sale.offer)}
        </Line>
        <Line label={a.mortgage ? 'Cash after mortgage and fee' : 'Cash you receive'}>
          {money(sale.proceeds)}
        </Line>
        <SaleResult profit={sale.profit} />
        <Line label="Monthly income you give up">{money(-net(a))}</Line>
      </div>
      <div className="bid-actions">
        <HoldingReview
          game={game}
          player={p}
          index={bid.index}
          sell={() => move({ type: 'sell', index: bid.index })}
        />
        {bid.status === 'open' && (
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
            <Line label="50% · They leave">{money(regular.proceeds)}</Line>
            <p className="note">
              These are the amounts after costs and debt. If they leave you lose the special offer.
              You can still sell on the market. A counteroffer never sells automatically.
            </p>
          </Review>
        )}
      </div>
      {bid.status === 'open' && <small>Negotiate once. The buyer may walk away.</small>}
    </div>
  )
}

export function RiskChoice({ game, move }: Choice) {
  const p = game.players[game.active]
  const { loss, protection } = disruptionCost(p)
  const usual = finances(p).flow + (p.bonus ? 500 : 0)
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
          The risk applies to what you own on payday. A loss can break your streak of covered
          paydays. Paying for protection ends your turn.
        </p>
      </Review>
    </div>
  )
}
