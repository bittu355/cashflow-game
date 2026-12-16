import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  ReceiptText,
  Store,
  X,
} from 'lucide-react'
import {
  childCost,
  creditCost,
  disruptionCost,
  finances,
  goal,
  loanRate,
  milestones,
  money,
  net,
  saleBuyer,
  service,
} from './game'
import type { Game, Holding, Player } from './game'
import { incomeScenario, purchasePreview, salePreview, stories } from './investments'
import { currentSpace, track } from './landing'
import { marketLevels, propertyFee, quote } from './listings'
import { EntryPreview, Worksheet } from './Worksheet'
import './review.css'

type Decision = { label: string; run: () => void }
type ReviewProps = {
  title: string
  trigger: ReactNode
  children: ReactNode
  className?: string
  decision?: Decision
  disabled?: boolean
}

export function Review({
  title,
  trigger,
  className = 'explain',
  children,
  decision,
  disabled,
}: ReviewProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    if (open) ref.current?.showModal()
  }, [open])
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      {open && (
        <dialog
          ref={ref}
          className="review"
          aria-labelledby={id}
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === ref.current) ref.current.close()
          }}
        >
          <div className="review-head">
            <h2 id={id}>{title}</h2>
            <button
              className="icon"
              aria-label="Close details"
              onClick={() => ref.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className="review-body">{children}</div>
          <div className="review-foot">
            <button className="quiet" onClick={() => ref.current?.close()}>
              {decision ? 'Back' : 'Done'}
            </button>
            {decision && (
              <button
                className="primary"
                disabled={disabled}
                onClick={() => {
                  ref.current?.close()
                  decision.run()
                }}
              >
                {decision.label}
              </button>
            )}
          </div>
        </dialog>
      )}
    </>
  )
}

export function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="calc">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}
export function Change({ label, before, after }: { label: string; before: number; after: number }) {
  return (
    <Line label={label}>
      {money(before)} <ArrowRight aria-label="becomes" size={15} /> {money(after)}
    </Line>
  )
}
const symbols = { Property: Building2, Shares: ChartNoAxesCombined, Business: Store }
const earnings = { Property: 'Rent', Shares: 'Distribution', Business: 'Business payout' }

function StressTest({ asset }: { asset: Holding }) {
  const [loss, setLoss] = useState(50)
  const { received, remaining } = incomeScenario(asset, loss)
  return (
    <details className="risk">
      <summary>What if income falls?</summary>
      <p>
        {stories[asset.name]?.[1]} Try a lower payout for one payday. This illustration does not
        change the game. A Risk space can actually cut payments in this category by half for one
        payday.
      </p>
      <div className="tabs" role="group" aria-label="Income reduction">
        {[0, 25, 50, 100].map((n) => (
          <button key={n} aria-pressed={n === loss} onClick={() => setLoss(n)}>
            {n ? `−${n}%` : 'Usual'}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Line label={earnings[asset.kind]}>{money(received)}</Line>
        <Line label="Mortgage interest">{money(-service(asset.mortgage) || 0)}</Line>
        <Line label="From this investment">{money(remaining)}</Line>
        <small>
          {remaining < 0
            ? 'You would pay the difference from other funds.'
            : 'Before any separate bank credit or real-world costs.'}
        </small>
      </div>
    </details>
  )
}

function Investment({ asset: a }: { asset: Holding }) {
  const income = net(a)
  const Icon = symbols[a.kind]
  return (
    <>
      <div className={`story ${a.kind}`}>
        <Icon size={32} />
        <div>
          <b>{a.kind}</b>
          <p>{stories[a.name]?.[0]}</p>
        </div>
      </div>
      <h3>How it pays</h3>
      <Line label="Full purchase price">{money(a.price + a.mortgage)}</Line>
      {a.mortgage > 0 && (
        <>
          <Line label="Cash down payment">{money(a.price)}</Line>
          <Line label="Mortgage owed">{money(a.mortgage)}</Line>
        </>
      )}
      <div className="math">
        <Line label={`${earnings[a.kind]} per month`}>{money(a.income)}</Line>
        {a.mortgage > 0 && (
          <Line label={`${loanRate}% × ${money(a.mortgage)} interest`}>
            {money(-service(a.mortgage))}
          </Line>
        )}
        <Line label="Net monthly income">{money(income)}</Line>
      </div>
      <details>
        <summary>When does it pay for itself?</summary>
        <p>
          {money(a.price)} invested ÷ {money(income)} per payday = {(a.price / income).toFixed(1)}{' '}
          paydays. You cover the outlay on payday {Math.ceil(a.price / income)} if payouts stay
          fixed.
        </p>
        <p>
          Monthly cash return: {money(income)} ÷ {money(a.price)} ={' '}
          {((income / a.price) * 100).toFixed(1)}%. This game rate excludes bank credit, resale,
          taxes and operating surprises. It is not an annual return.
        </p>
      </details>
      <StressTest asset={a} />
    </>
  )
}

export function Offer({
  game,
  index,
  buy,
  bank,
}: {
  game: Game
  index: number
  buy: () => void
  bank: (loan: number) => void
}) {
  const p = game.players[game.active]
  const a = game.offers[index]
  const Icon = symbols[a.kind]
  const f = finances(p)
  const { shortfall, canFinance, loan, cash, after, increase, entries, entering, progress } =
    purchasePreview(p, a)
  const atCurrentPrice = { ...a, boughtAt: game.market }
  const low = Math.min(...marketLevels)
  const high = Math.max(...marketLevels)
  const decision = !shortfall
    ? { label: a.mortgage ? `Buy · ${money(a.price)} down` : `Buy for ${money(a.price)}`, run: buy }
    : canFinance
      ? { label: 'Visit bank', run: () => bank(loan) }
      : undefined
  return (
    <Review
      title={a.name}
      decision={decision}
      className="offer"
      trigger={
        <>
          <span className={`stamp ${a.kind}`}>
            <Icon />
          </span>
          <span>
            <b>{a.name}</b>
            <small>
              {a.kind} · +{money(net(a))}/mo net
            </small>
            {!!shortfall && <small className="short">{money(shortfall)} short</small>}
          </span>
          <span className="outlay">
            {money(a.price)}
            <small>{a.mortgage ? 'down' : 'cash'}</small>
          </span>
          <ChevronRight size={17} />
        </>
      }
    >
      <Investment asset={a} />
      <details>
        <summary>What could I get if I sell later?</summary>
        <p>
          The market changes every four rounds. These are cash amounts for a regular sale
          {a.mortgage
            ? ` after the ${money(a.mortgage)} loan payoff and ${propertyFee}% closing costs`
            : ''}
          , before separate bank credit. Compare them with the {money(a.price)} you put in.
        </p>
        <Line label={`Low market · ${low}`}>{money(quote(atCurrentPrice, low).proceeds)}</Line>
        <Line label={`Today’s market · ${game.market}`}>
          {money(quote(atCurrentPrice, game.market).proceeds)}
        </Line>
        <Line label={`High market · ${high}`}>{money(quote(atCurrentPrice, high).proceeds)}</Line>
        {!!a.mortgage && (
          <p>
            Prices move on the whole property, not just your down payment. The loan balance stays
            fixed.
          </p>
        )}
      </details>
      {p.disruption === a.kind && (
        <p className="note">
          The current risk also affects this purchase. Next payday there is a 50% chance of losing{' '}
          {money(disruptionCost({ ...p, assets: [...p.assets, a] }).loss)} across this category.
        </p>
      )}
      {cash >= 0 && <EntryPreview entries={entries} />}
      <h3>{shortfall ? 'Can you afford it?' : 'If you buy now'}</h3>
      {shortfall > 0 && (
        <p>
          You have {money(p.cash)} and need {money(shortfall)} more.
          {canFinance
            ? ` The smallest available loan is ${money(loan)}. It costs ${money(creditCost(loan))} per month. The preview assumes that loan.`
            : p.freeAt !== null
              ? ' The Club offers no new bank credit. Save more or sell an investment.'
              : ' Available credit cannot cover the gap. You could sell an investment or pass this turn.'}
        </p>
      )}
      {cash >= 0 && (
        <>
          {canFinance && increase <= 0 && (
            <p className="note">
              {increase < 0
                ? `Borrowing to buy would reduce your cashflow by ${money(-increase)} per month.`
                : 'Bank interest would use all the extra income from this deal.'}
            </p>
          )}
          <Change label="Cash" before={p.cash} after={cash} />
          <Change label="Monthly cashflow" before={f.flow} after={after.flow} />
          <Change label="Total debt" before={f.liabilities} after={after.liabilities} />
          <Change
            label="Investment income after mortgage interest"
            before={f.passive}
            after={after.passive}
          />
          <p className="note">
            {entering
              ? 'This purchase takes you into the Harbor Club. The preview includes the end of your salary and salary tax.'
              : p.freeAt === null
                ? progress.covered
                  ? `Your investments cover the bills. You need two covered paydays in a row and ${money(progress.reserve)} in cash to leave the Rat Race.`
                  : `${money(after.base - after.passive)}/month still needed to cover expenses without salary.`
                : after.passive >= p.freeAt + goal
                  ? 'This purchase wins the game.'
                  : `This counts as a Club investment. ${money(p.freeAt + goal - after.passive)}/month left to reach the income goal.`}
            {cash < after.expenses && ' You would have less than one month of expenses in cash.'}
          </p>
        </>
      )}
      <small>
        {shortfall
          ? 'Nothing is borrowed or bought automatically.'
          : 'Buying ends your turn. Income starts at the next payday.'}
      </small>
    </Review>
  )
}

export function SaleResult({ profit }: { profit: number }) {
  return (
    <Line label={profit < 0 ? 'Loss on sale' : profit > 0 ? 'Gain on sale' : 'Break even'}>
      <span className={profit < 0 ? 'sale-loss' : 'sale-gain'}>{money(profit)}</span>
    </Line>
  )
}

export function HoldingReview({
  game,
  player,
  index,
  sell,
}: {
  game: Game
  player: Player
  index: number
  sell?: () => void
}) {
  const a = player.assets[index]
  const f = finances(player)
  const trade = sell ? salePreview(game, index) : null
  const buyer = sell ? saleBuyer(game, index) : undefined
  return (
    <Review
      title={a.name}
      className="quiet"
      trigger={
        <>
          {trade ? 'Review sale' : 'View investment'}
          <ChevronRight size={18} />
        </>
      }
      decision={
        trade && sell && (trade.proceeds >= 0 || trade.cash >= 0)
          ? {
              label:
                trade.proceeds < 0
                  ? `Pay ${money(-trade.proceeds)} to sell`
                  : `Sell · receive ${money(trade.proceeds)}`,
              run: sell,
            }
          : undefined
      }
    >
      {trade && (
        <>
          {trade.returning ? (
            <p className="note">
              Without this income, investments no longer cover your bills. Selling ends your turn
              and returns you to the Rat Race. Salary and salary tax restart.
            </p>
          ) : trade.lastVenture && player.freeAt !== null ? (
            <p className="note">
              This is your last Club investment. Selling resets your two payouts toward the dream.
            </p>
          ) : player.freeAt === null &&
            player.coveredPaydays > 0 &&
            trade.after.income < trade.after.expenses ? (
            <p className="note">You would lose your streak of covered paydays.</p>
          ) : null}
          <h3>{buyer?.name ?? 'Today’s offer'}</h3>
          {buyer && <p>{buyer.motive}</p>}
          <p>
            {trade.premium
              ? `This buyer offers ${trade.premium}% above today’s market price. The offer ends with this turn.`
              : 'Sell at today’s market price, or wait for a buyer to offer more. Prices can also fall.'}
          </p>
          <div className="math">
            <Line label="Full sale price">{money(trade.offer)}</Line>
            {!!a.mortgage && <Line label="Pay off mortgage">{money(-a.mortgage)}</Line>}
            {!!trade.fee && (
              <Line label={`Closing costs (${propertyFee}%)`}>{money(-trade.fee)}</Line>
            )}
            <Line label={trade.proceeds < 0 ? 'Cash you must pay' : 'Cash you receive'}>
              {money(Math.abs(trade.proceeds))}
            </Line>
          </div>
          <Line label={a.mortgage ? 'Original down payment' : 'Original investment'}>
            {money(a.price)}
          </Line>
          <SaleResult profit={trade.profit} />
          <Line label="Monthly income you give up">{money(-net(a))}</Line>
          <details>
            <summary>Where did the sale price come from?</summary>
            <p>
              The market index was {a.boughtAt ?? 100} when you bought and is {game.market} now. It
              changes every four rounds. The whole investment changes in value, not just your down
              payment.
            </p>
            <Line label={`${money(a.price + a.mortgage)} × ${game.market} ÷ ${a.boughtAt ?? 100}`}>
              {money(trade.marketValue)}
            </Line>
            {!!trade.premium && (
              <Line label={`Buyer adds ${trade.premium}%`}>
                {money(trade.offer - trade.marketValue)}
              </Line>
            )}
            <p>
              Gain or loss compares the cash from this sale with the cash you originally paid. It
              excludes past income and interest.
            </p>
          </details>
          {trade.proceeds < 0 && trade.cash < 0 && (
            <p className="note">You need {money(-trade.cash)} more cash to close.</p>
          )}
          <Change label="Cash" before={player.cash} after={trade.cash} />
          <Change label="Monthly cashflow" before={f.flow} after={trade.after.flow} />
          <Change label="Net worth" before={f.worth} after={trade.after.worth} />
          <EntryPreview entries={trade.entries} />
        </>
      )}
      <Investment asset={a} />
    </Review>
  )
}

export function MoneyGuide({ player }: { player: Player }) {
  const f = finances(player)
  return (
    <Review
      title="Your money explained"
      trigger={
        <>
          <CircleHelp size={18} />
          How are these numbers calculated?
        </>
      }
    >
      <Worksheet player={player} guide />
      <h3>Could you live without a salary?</h3>
      <Line label="Investment income">{money(f.income)}</Line>
      <Line label="All expenses, including interest">{money(-f.expenses)}</Line>
      <p className="note">
        {f.passive >= f.base
          ? `You cover all expenses with ${money(f.passive - f.base)} to spare.`
          : `You still need ${money(f.base - f.passive)} per month.`}{' '}
        This compares investment income alone with all your expenses. Your salary does not count
        toward freedom.
      </p>
      {player.freeAt === null ? (
        <p>
          Cover your expenses for two paydays in a row ({player.coveredPaydays ?? 0}/2 so far).
          Finish a turn with {money(milestones(player).reserve)} in cash: one month of expenses
          {player.credit > 0 ? ` plus ${money(player.credit)} to offset bank credit` : ''}. Borrowed
          cash cannot fill your reserve. Salary and its tax stop in the Harbor Club.
        </p>
      ) : (
        <p>
          The Harbor Club tracks net passive income: {money(f.income)} minus{' '}
          {money(service(f.mortgages))} mortgage interest = {money(f.passive)}. Your goal is{' '}
          {money(player.freeAt)} at entry plus {money(goal)}. Or keep a Club investment for two
          payouts and fund your dream with {money(milestones(player).reserve)} left over. Selling
          below income coverage returns you to the Rat Race.
        </p>
      )}
    </Review>
  )
}

export function Receipt({ game, showChange }: { game: Game; showChange?: () => void }) {
  const r = game.receipt
  const player = game.players[game.active]
  const space = currentSpace(player)
  if (!r) return <p>{game.news}</p>
  const delta = r.closing - r.opening
  return (
    <article className="postcard" aria-label="Landing story">
      <div className="scene">
        <img src={`/${game.story?.scene ?? 'pier'}.webp`} alt="" />
        <div className="roll-heading">
          <b>
            Rolled {game.roll} · {space}
          </b>
          <strong>
            {delta ? `${delta > 0 ? '+' : ''}${money(delta)} cash` : 'Cash unchanged'}
          </strong>
        </div>
      </div>
      <div className="story-copy">
        <h3>{game.story?.title ?? space}</h3>
        {game.bid && <b>{game.bid.buyer}</b>}
        <p>{game.story?.text ?? game.news}</p>
        {space === 'Family' && (
          <strong>
            {r.childAdded
              ? `Childcare +${money(childCost)}/month from next payday.`
              : 'No extra costs this time.'}
          </strong>
        )}
      </div>
      <Review
        title={game.story?.title ?? `${space} · Turn ${game.turn}`}
        decision={showChange ? { label: 'View statements', run: showChange } : undefined}
        className="receipt"
        trigger={
          <>
            {!!r.paydays && (r.event || r.bonus > 0 || r.loss !== undefined) && (
              <span className="receipt-line">
                {r.paydays === 1 ? 'Payday' : `${r.paydays} paydays`}
                <b>{money(r.paydays * r.flow)}</b>
              </span>
            )}
            {!!r.bonus && (
              <span className="receipt-line">
                Workshop bonus<b>+{money(r.bonus)}</b>
              </span>
            )}
            {r.loss !== undefined && (
              <span className="receipt-line">
                {r.loss ? 'Income lost this payday' : 'Risk passed without loss'}
                <b>{money(-r.loss || 0)}</b>
              </span>
            )}
            {r.event && (
              <span className="receipt-line">
                One time · {r.event.name}
                <b>
                  {r.event.delta > 0 ? '+' : ''}
                  {money(r.event.delta)}
                </b>
              </span>
            )}
            <small>
              <ReceiptText size={16} />
              {delta || r.event || r.childAdded || r.paydays ? 'See what changed' : 'Roll details'}
              <ChevronRight size={16} />
            </small>
          </>
        }
      >
        <p>
          You rolled {game.roll} and landed on {space}.{' '}
          {r.paydays
            ? `You get paid every ${track(player).interval} spaces, before the landing event.`
            : 'You did not cross a payday.'}
        </p>
        <div className="math">
          <Line label="Cash before roll">{money(r.opening)}</Line>
          {!!r.paydays && (
            <Line label={`${r.paydays} × ${money(r.flow)} payday`}>
              {money(r.paydays * r.flow)}
            </Line>
          )}
          {!!r.bonus && <Line label="Workshop bonus">{money(r.bonus)}</Line>}
          {r.loss !== undefined && <Line label="One-time income loss">{money(-r.loss || 0)}</Line>}
          {r.event && <Line label={r.event.name}>{money(r.event.delta)}</Line>}
          <Line label="Cash just after roll">{money(r.closing)}</Line>
        </div>
        {r.event && (
          <p>
            {space === 'Contract' &&
              'The contract pays $1,500 plus $500 per investment type you owned when you landed. '}
            This {r.event.delta < 0 ? 'bill' : 'payment'} happens once. It changes cash and net
            worth, not your regular monthly income.
          </p>
        )}
        {r.loss !== undefined && (
          <p>
            Last time you took a risk.{' '}
            {r.loss
              ? `You lost ${money(r.loss)} of investment income for one payday. Interest was still due.`
              : 'All your investments paid in full.'}{' '}
            The risk has now passed.
          </p>
        )}
        {space === 'Family' && (
          <p>
            {r.childAdded
              ? `A new child adds ${money(childCost)} per month. Your next regular payday falls from ${money(r.flow)} to ${money(r.flow - childCost)}, before other decisions.`
              : 'You already have three children. No additional expense applies.'}
          </p>
        )}
        {game.bid && (
          <p>
            Only the named investment has a special offer. Negotiating does not sell anything. The
            buyer leaves when this turn ends.
          </p>
        )}
        {space === 'Risk' && !r.event && (
          <p>
            Without protection, this type of investment may pay half as much next payday. Income
            then returns to normal. The amount at risk depends on what you own on payday.
          </p>
        )}
        {space === 'Community' && (
          <p>
            A $600 sponsorship pays $500 on each of your next two paydays. That is $400 more than
            you spend if you collect both bonuses.
          </p>
        )}
        {!!game.offers.length && (
          <p>
            Open any offer to compare cash needed, debt and income. Buy one or end the turn to keep
            your cash. No deal pays retroactively.
          </p>
        )}
        <small>This receipt excludes any transactions made after rolling.</small>
      </Review>
    </article>
  )
}
