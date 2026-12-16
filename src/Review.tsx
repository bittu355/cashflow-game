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
  finances,
  goal,
  jobs,
  loanRate,
  money,
  net,
  route,
  saleRate,
  service,
} from './game'
import type { Game, Holding, Player } from './game'
import { incomeScenario, purchasePreview, salePreview, stories } from './investments'
import { EntryPreview } from './Worksheet'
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
            <button className="icon" aria-label="Close details" onClick={() => ref.current?.close()}>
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
        {stories[asset.name]?.[1]} Try a lower payout for one payday. This illustration does not change
        the game.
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
          <Line label="Mortgage principal">{money(a.mortgage)}</Line>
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
          paydays. You cover the outlay on payday {Math.ceil(a.price / income)} if payouts stay fixed.
        </p>
        <p>
          Monthly cash return: {money(income)} ÷ {money(a.price)} ={' '}
          {((income / a.price) * 100).toFixed(1)}%. This game rate excludes bank credit, resale, taxes
          and operating surprises. It is not an annual return.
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
  const { shortfall, canFinance, loan, cash, after, increase, entries } = purchasePreview(p, a)
  const decision = !shortfall
    ? { label: `Buy for ${money(a.price)}`, run: buy }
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
      {cash >= 0 && <EntryPreview entries={entries} />}
      <h3>{shortfall ? 'Can you afford it?' : 'If you buy now'}</h3>
      {shortfall > 0 && (
        <p>
          You have {money(p.cash)} and need {money(shortfall)} more.
          {canFinance
            ? ` The smallest available loan is ${money(loan)}. It costs ${money(creditCost(loan))} per month, leaving ${money(increase)} of added monthly cashflow. The preview assumes that loan.`
            : ' Available credit cannot cover the gap. You could sell an investment or pass this turn.'}
        </p>
      )}
      {cash >= 0 && (
        <>
          <Change label="Cash" before={p.cash} after={cash} />
          <Change label="Monthly cashflow" before={f.flow} after={after.flow} />
          <Change label="Total debt" before={f.liabilities} after={after.liabilities} />
          <Change label="Net passive income" before={f.passive} after={after.passive} />
          <p className="note">
            {p.freeAt === null
              ? after.passive >= after.base
                ? 'This covers your expenses and unlocks the Harbor Club.'
                : `${money(after.base - after.passive)}/month still needed to cover expenses without salary.`
              : after.passive >= p.freeAt + goal
                ? 'This purchase wins the game.'
                : `${money(p.freeAt + goal - after.passive)}/month left to reach the income goal.`}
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
      decision={trade && sell ? { label: `Sell for ${money(trade.proceeds)}`, run: sell } : undefined}
    >
      {trade && (
        <>
          <h3>Today’s offer</h3>
          <p>
            Buyers pay {game.market}% of your original cash stake
            {saleRate(game) !== game.market ? ' plus 25 percentage points for landing on Market' : ''}.
          </p>
          <Line label={`${money(a.price)} × ${saleRate(game)}%`}>{money(trade.proceeds)}</Line>
          <Line label="Gain or loss on sale">{money(trade.profit)}</Line>
          <Change label="Cash" before={player.cash} after={trade.cash} />
          <Change label="Monthly cashflow" before={f.flow} after={trade.after.flow} />
          <EntryPreview entries={trade.entries} />
          {a.mortgage > 0 && (
            <p>
              The {money(a.mortgage)} mortgage closes with the property. The offer is already net; the
              game does not deduct the loan twice.
            </p>
          )}
          {player.freeAt !== null && trade.after.passive < trade.after.base && (
            <p className="note">Selling would put you back in the Rat Race.</p>
          )}
        </>
      )}
      <Investment asset={a} />
    </Review>
  )
}

export function MoneyGuide({ player }: { player: Player }) {
  const j = jobs[player.job]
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
      <h3>What lands in your account?</h3>
      <Line label="Salary">{money(j.salary)}</Line>
      <Line label="Investment income">{money(f.income)}</Line>
      <Line label="All expenses">{money(-f.expenses)}</Line>
      <Line label="Cashflow per payday">{money(f.flow)}</Line>
      <p>
        A payday adds this amount to your cash. One-time bills, windfalls and workshop bonuses are
        separate.
      </p>
      <h3>Could you live without a salary?</h3>
      <Line label="Investment income">{money(f.income)}</Line>
      <Line label="All expenses, including interest">{money(-f.expenses)}</Line>
      <p className="note">
        {f.passive >= f.base
          ? `You cover all expenses with ${money(f.passive - f.base)} to spare.`
          : `You still need ${money(f.base - f.passive)} per month.`}{' '}
        This compares investment income alone with all your expenses. Your salary does not count toward
        freedom.
      </p>
      {player.freeAt !== null && (
        <p>
          The Harbor Club tracks net passive income: {money(f.income)} minus{' '}
          {money(service(f.mortgages))} mortgage interest = {money(f.passive)}. Your goal is{' '}
          {money(player.freeAt)} at entry plus {money(goal)}. You can also win by funding your dream.
        </p>
      )}
      <h3>What do you own after debts?</h3>
      <Line label="Cash and holdings at cost">{money(f.assets)}</Line>
      <Line label="Outstanding balances">{money(-f.liabilities || 0)}</Line>
      <Line label="Net worth">{money(f.worth)}</Line>
      <p>
        Buying exchanges cash for an asset. Borrowing adds cash and an equal debt. Neither makes you
        richer immediately. Market prices only affect net worth here when you sell.
      </p>
    </Review>
  )
}

export function Receipt({ game, showChange }: { game: Game; showChange?: () => void }) {
  const r = game.receipt
  const space = route[game.players[game.active].position]
  if (!r) return <p>{game.news}</p>
  const delta = r.closing - r.opening
  const hint = {
    Deal: 'Choose one investment or keep your cash.',
    Payday: 'Pay collected. You can also choose a deal.',
    Life: 'One-time change. Your regular payday stays the same.',
    Family: r.childAdded
      ? `Childcare +${money(childCost)}/month. Next payday ${money(-childCost)}.`
      : 'No extra cost. Your family is already at the limit.',
    Market: `Buyers offer ${saleRate(game)}% of your cash stake this turn.`,
    Community: 'Sponsor a workshop for two payday bonuses, or pass.',
  }[space]
  return (
    <Review
      title={r.event?.name ?? `${space} · Turn ${game.turn}`}
      decision={showChange ? { label: 'View statements', run: showChange } : undefined}
      className="receipt"
      trigger={
        <>
          <span className="roll-heading">
            <b>
              Rolled {game.roll} · {space}
            </b>
            <strong>{delta ? `${delta > 0 ? '+' : ''}${money(delta)} cash` : 'Cash unchanged'}</strong>
          </span>
          {!!r.paydays && (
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
          {r.event && (
            <span className="receipt-line">
              {r.event.name}
              <b>
                {r.event.delta > 0 ? '+' : ''}
                {money(r.event.delta)}
              </b>
            </span>
          )}
          <span className="roll-hint">{hint}</span>
          <small>
            <ReceiptText size={16} />
            See what changed
            <ChevronRight size={16} />
          </small>
        </>
      }
    >
      <p>
        You rolled {game.roll} and landed on {space}.{' '}
        {r.paydays
          ? 'Each fifth space pays you before the landing event.'
          : 'You did not cross a payday.'}
      </p>
      <div className="math">
        <Line label="Cash before roll">{money(r.opening)}</Line>
        {!!r.paydays && (
          <Line label={`${r.paydays} × ${money(r.flow)} payday`}>{money(r.paydays * r.flow)}</Line>
        )}
        {!!r.bonus && <Line label="Workshop bonus">{money(r.bonus)}</Line>}
        {r.event && <Line label={r.event.name}>{money(r.event.delta)}</Line>}
        <Line label="Cash just after roll">{money(r.closing)}</Line>
      </div>
      {r.event && (
        <p>
          This {r.event.delta < 0 ? 'bill' : 'windfall'} happens once. It changes cash and net worth, not
          your regular monthly income.
        </p>
      )}
      {space === 'Family' && (
        <p>
          {r.childAdded
            ? `A new child adds ${money(childCost)} per month. Your next regular payday falls from ${money(r.flow)} to ${money(r.flow - childCost)}, before other decisions.`
            : 'You already have three children. No additional expense applies.'}
        </p>
      )}
      {space === 'Market' && (
        <p>
          Resale offers rise from {game.market}% to {saleRate(game)}% of your cash stake until the end of
          this turn. Open Finances to review a sale.
        </p>
      )}
      {space === 'Community' && (
        <p>
          A $600 sponsorship pays $500 on each of your next two paydays. That is $400 more than you spend
          if you collect both bonuses.
        </p>
      )}
      {!!game.offers.length && (
        <p>
          Open any offer to compare cash needed, debt and income. Buy one or end the turn to keep your
          cash. No deal pays retroactively.
        </p>
      )}
      <small>This receipt excludes any transactions made after rolling.</small>
    </Review>
  )
}
