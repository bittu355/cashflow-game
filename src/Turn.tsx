import {
  Anchor,
  ChevronRight,
  Handshake,
  ShieldCheck,
  TriangleAlert,
  Trophy,
} from 'lucide-react'
import {
  activeBid,
  creditCost,
  disruptionCost,
  dreamPrice,
  dreams,
  finances,
  goal,
  milestones,
  money,
  net,
  saleQuote,
  sponsorPrice,
  trustRoutes,
} from './game'
import type { Game, Move, Player } from './game'
import { salePreview } from './investments'
import { dreamPort, portName } from './landing'
import { counterPoints, quote } from './listings'
import { Change, HoldingReview, InvestmentImpact, Line, Review, SaleResult } from './Review'
import { EntryPreview } from './Worksheet'
import './turn.css'

type Choice = { game: Game; move: (action: Move) => void }

export function Progress({ player: p }: { player: Player }) {
  const f = finances(p)
  const club = p.freeAt !== null
  const target = club ? goal : f.expenses
  const covered = club ? f.flow - p.freeAt! : f.income
  const { ready } = milestones(p)
  return (
    <div className="progress-report">
      <div className="row">
        <span>{club ? 'Payout at each port' : 'Monthly cashflow'}</span>
        <b className={f.flow < 0 ? 'sale-loss' : ''}>{money(f.flow)}</b>
      </div>
      <div className="row">
        <span>{club ? 'New income / goal' : 'Passive income / expenses'}</span>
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
        <small>Or fund your dream at {portName(p.dream)}.</small>
      ) : ready ? (
        <small className="ready">
          <Anchor size={16} /> Join the Harbor Club before your next roll.
        </small>
      ) : (
        <small>
          {p.out ? 'Retired from the game.' : p.layoff ? 'Salary and tax resume when you return to work.'
            : p.probation ? `Recovery: ${p.probation} more paydays before credit and Club entry reopen.`
            : covered > target && p.contract ? 'Wait for your contract to settle before entering the Club.'
            : p.cash < 0 ? 'Cover the shortfall to continue.'
            : `Earn more than ${money(target)} a month without a salary.`}
        </small>
      )}
    </div>
  )
}

export function Crossing({ player }: { player: Player }) {
  return (
    <div className="crossing" role="status">
      <Anchor size={28} />
      <div>
        <h3>You escaped the Rat Race!</h3>
        <p>
          First trust payout: {money(player.freeAt!)}. Roll two dice and collect again at each port.
          Look for the star at {portName(player.dream)}.
        </p>
      </div>
    </div>
  )
}

export function Invitation({ game, move }: Choice) {
  const p = game.players[game.active]
  const { distribution } = milestones(p)
  const f = finances(p)
  return (
    <Review title="Your Club invitation" className="primary dream-ready"
      trigger={<><Anchor /> Join the Harbor Club</>}
      decision={{ label: 'Enter the Club', run: () => move({ type: 'enter' }) }}>
      <p>The harbour trust wants to take your business to eight shipping routes. Your investments now earn more than your monthly bills.</p>
      <Line label="Passive income">{money(f.income)}</Line>
      <Line label="All monthly expenses">{money(f.expenses)}</Line>
      <div className="math">
        <Line label="Income after investment loans">{money(f.passive)}</Line>
        <Line label="Bank credit interest">{money(-creditCost(p.credit))}</Line>
        <Line label={`Trust payout across ${trustRoutes} routes`}>{money(distribution)}</Line>
      </div>
      <Change label="Cash after first payout" before={p.cash} after={p.cash + distribution} />
      <p>The trust manages the old accounts. Salary, personal bills, bank borrowing and city trading stop. The move is permanent.</p>
      {p.assets.some((a) => a.remaining) && <p className="note">The payout locks in today’s income. If you join now, projects still waiting to open will never increase it.</p>}
      <p className="note">Land at {portName(p.dream)} and fund your dream, or add {money(goal)} in monthly project income to win.</p>
    </Review>
  )
}

export function Port({ game, move }: Choice) {
  const p = game.players[game.active]
  return (
    <>
      {dreams.map((dream, index) => {
        if (dreamPort(index) !== p.position) return null
        const mine = index === p.dream
        const sponsor = game.sponsors[index]
        const cost = mine ? dreamPrice(game, index) : sponsorPrice
        if (!mine && (p.pass || sponsor !== null)) {
          return <small key={index}>{dream.name}{sponsor !== null ? ` · Sponsored by ${game.players[sponsor].name}` : ' · Other dream'}</small>
        }
        return (
          <Review key={index} className={mine ? 'primary dream-ready' : 'quiet'} title={dream.name}
            trigger={<><Trophy size={19} />{mine ? 'Fund dream' : `Sponsor: ${dream.name}`} · {money(cost)}</>}
            decision={p.cash >= cost ? { label: mine ? 'Fund dream' : 'Sponsor site', run: () => move({ type: 'dream', index }) } : undefined}>
            {mine ? (
              <>
                <p>You reached your dream port. Funding this project wins the game.</p>
                <Line label="Dream price">{money(dream.price)}</Line>
                {sponsor !== null && <Line label={`First site taken by ${game.players[sponsor].name}`}>+{money(sponsorPrice)}</Line>}
              </>
            ) : (
              <p>Not your winning dream. Reserving the first site buys you a permanent choice of one, two or three dice. The next site costs {money(cost)} more for anyone chasing this dream.</p>
            )}
            {p.cash < cost ? <p className="note">You need {money(cost - p.cash)} more. Come back on another circuit.</p>
              : <Change label="Cash" before={p.cash} after={p.cash - cost} />}
          </Review>
        )
      })}
    </>
  )
}

export function BuyerOffer({ game, move }: Choice) {
  const bid = game.bid
  if (!bid) return null
  const p = game.players[game.active]
  if (bid.status === 'sold')
    return (
      <div className="response" role="status">
        <Handshake /> Sale complete. {bid.closing}
      </div>
    )
  if (bid.status === 'withdrawn') return <p role="status" className="response">The buyer walked away. Keep the investment until the next offer.</p>
  if (!activeBid(game)) return <p>You do not own this investment. Its owners can respond next.</p>
  const a = p.assets[bid.index]
  const sale = saleQuote(game, bid.index)
  const raised = quote(a, game.market, bid.premium + counterPoints)
  const swap = game.swap && salePreview(game, bid.index, true)
  return (
    <div className="buyer">
      {bid.status === 'raised' && (
        <p role="status" className="response">
          <Handshake /> Counteroffer accepted. You still decide whether to sell.
        </p>
      )}
      <div className="bid-sheet">
        <Line label={`Offer · ${sale.premium}% above market`}>
          {money(sale.offer)}
        </Line>
        <Line label={a.mortgage ? 'Cash after debt and fees' : 'Cash after costs'}>
          {money(sale.proceeds)}
        </Line>
        <SaleResult profit={sale.profit} />
        <Line label="Monthly cashflow change">{money(-net(a))}</Line>
      </div>
      <div className="bid-actions">
        <HoldingReview
          game={game}
          player={p}
          index={bid.index}
          sell={() => move({ type: 'sell', index: bid.index })}
        />
        {bid.status === 'open' && !bid.closing && (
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
            <Line label="50% · They leave">No sale</Line>
            <p className="note">
              These are amounts after costs and debt. If they leave, wait for another buyer.
              A counteroffer never sells automatically.
            </p>
          </Review>
        )}
      </div>
      {bid.closing && <small>{bid.closing} Another purchase is eligible.</small>}
      {swap && game.swap && (
        <Review title="Exchange property" className="quiet" trigger={`Swap for ${game.swap.name}`}
          decision={swap.cash >= 0 ? { label: 'Sell and reinvest', run: () => move({ type: 'swap', index: bid.index }) } : undefined}>
          <p>Sell {a.name}, pay off its mortgage and use the proceeds plus your cash to buy {game.swap.name}. This closes your offer.</p>
          <Line label="Sale proceeds">{money(swap.proceeds)}</Line>
          <SaleResult profit={swap.profit} />
          <Line label="New down payment">{money(game.swap.price)}</Line>
          <Line label="New mortgage">{money(game.swap.mortgage)}</Line>
          <Line label="New rent after interest">{money(net(game.swap))}/month</Line>
          {swap.cash < 0 ? <p className="note">You need {money(-swap.cash)} more.</p> : (
            <>
              <InvestmentImpact player={p} cash={swap.cash} after={swap.after} />
              <EntryPreview entries={swap.entries} />
            </>
          )}
        </Review>
      )}
    </div>
  )
}

export function RiskChoice({ game, move }: Choice) {
  const p = game.players[game.active]
  const { loss, protection } = disruptionCost(p)
  const usual = finances(p).flow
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
          The risk applies to what you own on payday. Paying for protection ends your turn.
        </p>
      </Review>
    </div>
  )
}
