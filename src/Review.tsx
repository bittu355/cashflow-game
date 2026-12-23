import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  MessageCircle,
  ReceiptText,
  Store,
  X,
} from 'lucide-react'
import {
  canSell,
  creditCost,
  disruptionCost,
  finances,
  goal,
  jobs,
  loanRate,
  money,
  net,
  rescueRate,
  saleBuyer,
  service,
} from './game'
import type { Game, Holding, Player } from './game'
import { issuers } from './exchange'
import { incomeScenario, purchasePreview, salePreview, stories } from './investments'
import { currentSpace, currentStory, spaceName, topPremium } from './landing'
import { marketLevels, propertyFee, quote } from './listings'
import { EntryPreview, Worksheet } from './Worksheet'
import './review.css'

type Decision = { label: string; run: () => void }
type ReviewProps = {
  title: string
  trigger: ReactNode
  children: ReactNode | ((close: () => void) => ReactNode)
  className?: string
  decision?: Decision
  footer?: ReactNode
  disabled?: boolean
  discuss?: (restore: () => void) => void
}

export function Review({
  title,
  trigger,
  className = 'explain',
  children,
  decision,
  footer,
  disabled,
  discuss,
}: ReviewProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const suspended = useRef(false)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    dialog.showModal()
    // The phone keyboard can shrink the sheet after the browser has focused a field.
    const keepInView = () => {
      const field = document.activeElement
      if (field instanceof HTMLInputElement && dialog.contains(field)) field.scrollIntoView({ block: 'center' })
    }
    window.visualViewport?.addEventListener('resize', keepInView)
    return () => window.visualViewport?.removeEventListener('resize', keepInView)
  }, [open])
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => {
          // Chat can be switched off while the review is suspended.
          if (suspended.current && ref.current) {
            suspended.current = false
            ref.current.showModal()
          } else setOpen(true)
        }}
      >
        {trigger}
      </button>
      {open && (
        <dialog
          ref={ref}
          className="review"
          aria-labelledby={id}
          onClose={() => { if (!suspended.current) setOpen(false) }}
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
          <div className="review-body">
            {discuss && <button className="chat-link" onClick={e => {
              const dialog = ref.current!
              const button = e.currentTarget
              const body = button.parentElement!
              const position = body.scrollTop
              suspended.current = true
              dialog.close()
              discuss(() => {
                if (!dialog.isConnected) return
                suspended.current = false
                // Let the native dialog focus the return target as it opens.
                button.autofocus = true
                dialog.showModal()
                button.autofocus = false
                body.scrollTop = position
              })
            }}><MessageCircle size={18} /> Discuss this deal</button>}
            {typeof children === 'function' ? children(() => setOpen(false)) : children}
          </div>
          <div className="review-foot">
            <button className="quiet" onClick={() => ref.current?.close()}>
              {decision || footer ? 'Back' : 'Done'}
            </button>
            {footer}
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

export function InvestmentImpact({ player, cash, after }: {
  player: Player
  cash: number
  after: ReturnType<typeof finances>
}) {
  const before = finances(player)
  return (
    <div className="math">
      <Change label="Cash" before={player.cash} after={cash} />
      <Change label="Total debt" before={before.liabilities} after={after.liabilities} />
      <Change label="Net worth" before={before.worth} after={after.worth} />
      <Change label="Passive income" before={before.income} after={after.income} />
      <Change label="Monthly cashflow" before={before.flow} after={after.flow} />
    </div>
  )
}

const symbols = { Property: Building2, Shares: ChartNoAxesCombined, Business: Store }
const earnings = { Property: 'Rent', Shares: 'Distribution', Business: 'Business payout' }

function kind(a: Holding) {
  if (a.security !== undefined) return issuers[a.security].type
  if (a.special === 'partner') return 'Limited partnership'
  if (a.special === 'land') return 'Land'
  if (a.special === 'deposit') return 'Certificate of deposit'
  if (a.special === 'startup') return 'Startup'
  return a.kind
}

export function StressTest({ asset, impact }: {
  asset: Holding; impact?: { combined: number; after: { flow: number } }
}) {
  const [loss, setLoss] = useState(50)
  const { received, remaining } = incomeScenario(asset, loss)
  const lost = asset.income - received
  return (
    <details className="risk">
      <summary>What if income falls?</summary>
      <p>
        {stories[asset.name]?.[1]} Try a lower payout for one payday. This illustration does not
        change the game.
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
        {!!asset.mortgage && <Line label="Loan interest">{money(-service(asset.mortgage))}</Line>}
        <Line label="Investment alone">{money(remaining)}</Line>
        {impact && <>
          <Line label="Change including financing">{money(impact.combined - lost)}</Line>
          <Line label="Household payday">{money(impact.after.flow - lost)}</Line>
        </>}
        <small>
          {(impact ? impact.combined - lost : remaining) < 0
            ? 'You would pay the difference from other funds.'
            : impact ? 'One illustrative payday only. Interest still applies.' : 'Before any separate bank credit or real-world costs.'}
        </small>
      </div>
    </details>
  )
}

function Investment({ asset: a }: { asset: Holding }) {
  const income = net(a)
  const Icon = symbols[a.kind]
  const loan = a.kind === 'Property' ? 'Mortgage' : 'Business loan'
  const description = a.security === undefined ? stories[a.name]?.[0] : issuers[a.security].story
  return (
    <>
      <div className={`story ${a.kind}`}>
        <Icon size={32} />
        <div>
          <b>{kind(a)}</b>
          <p>{description}</p>
        </div>
      </div>
      <h3>How it pays</h3>
      <Line label="Full purchase price">{money(a.price + a.mortgage)}</Line>
      {a.units !== undefined && <Line label="Units in this purchase">{a.units}</Line>}
      {a.mortgage > 0 && (
        <>
          <Line label="Cash down payment">{money(a.price)}</Line>
          <Line label={`${loan} owed`}>{money(a.mortgage)}</Line>
        </>
      )}
      <div className="math">
        <Line label={`${a.special === 'deposit' ? 'Interest' : earnings[a.kind]} per month`}>{money(a.income)}</Line>
        {a.mortgage > 0 && (
          <Line label={`${loanRate}% × ${money(a.mortgage)} interest`}>
            {money(-service(a.mortgage))}
          </Line>
        )}
        <Line label="Net monthly income">{money(income)}</Line>
      </div>
      {!!a.remaining && <p className="note">
        {a.remaining} {a.remaining === 1 ? 'payday' : 'paydays'} until opening.{' '}
        {a.special === 'startup'
          ? `A 75% chance of earning ${money(Math.round(a.price / 4))} per month. Otherwise the investment is lost.`
          : 'Then rent starts at $315 per month. Interest starts immediately.'}
      </p>}
      {a.special === 'partner' && <p className="note">The partners can buy you out for 65%, 180% or 200% of your investment. Income then stops.</p>}
      {income > 0 && a.price > 0 ? (
        <details>
          <summary>Return on investment</summary>
          <p>
            {money(income)} each month ÷ {money(a.price)} paid in cash ={' '}
            {((income / a.price) * 100).toFixed(1)}% monthly cash return. You recover the outlay
            on payday {Math.ceil(a.price / income)} if income stays fixed.
          </p>
          <p>That excludes separate bank credit, a future sale and any referral fee. Returns are accelerated for play.</p>
        </details>
      ) : !a.remaining && <p className="note">{income < 0 ? `This costs you ${money(-income)} each month after interest.` : 'No regular payout.'} Your only potential gain is selling for more than you paid, after costs.</p>}
      {a.kind !== 'Shares' && !a.club && <p className="note">It sells only when a Market card brings a buyer. One who wants this kind of investment pays up to {topPremium(a)}% above its market value.</p>}
      {a.income > 0 && a.special !== 'deposit' && <StressTest asset={a} />}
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
  const fee = game.referral?.fee ?? 0
  const { shortfall, canFinance, loan, cash, after, increase, entries, progress } =
    purchasePreview(p, a, fee)
  const atCurrentPrice = { ...a, boughtAt: game.market }
  const low = Math.min(...marketLevels)
  const high = Math.max(...marketLevels)
  const label = a.trial ? 'Risk' : 'Buy'
  const decision = !shortfall
    ? { label: `${label} · ${money(a.price + fee)}${a.mortgage && !fee ? ' down' : ''}`, run: buy }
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
              {kind(a)} · {a.trial ? 'Trial: ' : ''}{net(a) > 0 ? '+' : ''}{money(net(a))}/mo net
            </small>
            {!!shortfall && <small className="short">{money(shortfall)} short</small>}
          </span>
          <span className="outlay">
            {money(a.price + fee)}
            <small>{fee ? 'incl. fee' : a.mortgage ? 'down' : 'cash'}</small>
          </span>
          <ChevronRight size={17} />
        </>
      }
    >
      {a.trial && <p className="note">A permit is not guaranteed. Roll 3–6 to earn the income shown. On 1–2 you lose {money(a.price)} and own nothing. The preview shows success.</p>}
      {game.referral && <Line label={`Fee to ${game.players[game.roller].name}`}>{money(fee)}</Line>}
      {shortfall > 0 && (
        <p className="note">
          You have {money(p.cash)} and need {money(shortfall)} more.
          {canFinance
            ? ` The smallest available loan is ${money(loan)}. It costs ${money(creditCost(loan))} per month. The preview assumes that loan.`
            : p.freeAt !== null
              ? ' The Club offers no new bank credit. Save for the next site.'
              : ' Available credit cannot cover the gap.'}
        </p>
      )}
      {cash >= 0 && <InvestmentImpact player={p} cash={cash} after={after} />}
      {fee > 0 && <small>The fee reduces net worth once. It does not buy any extra income.</small>}
      {canFinance && increase <= 0 && (
        <p className="note">
          {increase < 0
            ? `Borrowing to buy would reduce your cashflow by ${money(-increase)} per month.`
            : 'Bank interest would use all the extra income from this deal.'}
        </p>
      )}
      <Investment asset={a} />
      {p.freeAt === null && a.special !== 'deposit' && <details>
        <summary>What could I get if I sell later?</summary>
        <p>
          You need a matching buyer. These examples use the market index before any buyer premium,
          after paying off the attached loan{a.kind === 'Property' && ` and ${propertyFee}% closing costs`}.
          They exclude bank credit. Compare them with the {money(a.price + fee)} you put in.
        </p>
        <Line label={`Low market · ${low}`}>{money(quote(atCurrentPrice, low).proceeds)}</Line>
        <Line label={`Today’s market · ${game.market}`}>
          {money(quote(atCurrentPrice, game.market).proceeds)}
        </Line>
        <Line label={`High market · ${high}`}>{money(quote(atCurrentPrice, high).proceeds)}</Line>
        {!!a.mortgage && (
          <p>
            Prices move on the whole investment, not just your down payment. The loan balance stays
            fixed.
          </p>
        )}
      </details>}
      {p.disruption === a.kind && a.special !== 'deposit' && (
        <p className="note">
          The current risk also affects this purchase. Next payday there is a 50% chance of losing{' '}
          {money(disruptionCost({ ...p, assets: [...p.assets, a] }).loss)} across this category.
        </p>
      )}
      {cash >= 0 && (
        <>
          <EntryPreview entries={entries} />
          <p className="note">
            {p.freeAt === null
              ? progress.covered
                ? 'Your investments cover the bills. Check eligibility for the Harbor Club before your next roll.'
                : `You would need another ${money(after.expenses - after.income + 1)} per month to get ahead of expenses.`
              : after.passive >= p.freeAt + goal
                ? a.trial ? 'If the permit is approved, you win.' : 'This purchase wins the game.'
                : `This counts as a Club investment. ${money(p.freeAt + goal - after.passive)}/month left to reach the income goal.`}
            {cash < after.expenses && ' You would have less than one month of expenses in cash.'}
          </p>
        </>
      )}
      <small>
        {shortfall
          ? 'Nothing is borrowed or bought automatically.'
          : 'Confirming completes this decision. Income is never paid retroactively.'}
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
  const trade = sell && canSell(game, index) ? salePreview(game, index) : null
  const buyer = trade?.premium ? saleBuyer(game, index) : undefined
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
          <h3>{buyer?.name ?? (a.special === 'deposit' ? 'Redeem deposit' : 'Emergency sale')}</h3>
          <p>
            {trade.premium
              ? `This buyer offers ${trade.premium}% above today’s market price. The offer ends with this turn.`
              : a.special === 'deposit'
                ? 'The bank returns the full deposit. Interest stops.'
                : `The bank pays ${rescueRate}% of the cash you put in and takes over any attached loan.`}
          </p>
          <div className="math">
            <Line label="Full sale price">{money(trade.offer)}</Line>
            {!!a.mortgage && <Line label="Pay off attached loan">{money(-a.mortgage)}</Line>}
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
          {trade.proceeds < 0 && trade.cash < 0 && (
            <p className="note">You need {money(-trade.cash)} more cash to close.</p>
          )}
          <InvestmentImpact player={player} cash={trade.cash} after={trade.after} />
          {!!trade.premium && <details>
            <summary>Where did the sale price come from?</summary>
            <p>
              The market index was {a.boughtAt ?? 100} when you bought and is {game.market} now. It
              changes every four rounds. The whole investment changes in value, not just your down
              payment.
            </p>
            <Line label={`${money(a.price + a.mortgage)} × ${game.market} ÷ ${a.boughtAt ?? 100}`}>
              {money(trade.marketValue)}
            </Line>
            <Line label={`Buyer adds ${trade.premium}%`}>
              {money(trade.offer - trade.marketValue)}
            </Line>
            <p>
              Gain or loss compares the cash from this sale with the cash you originally paid. It
              excludes past income, interest and any one-time referral fee.
            </p>
          </details>}
          <EntryPreview entries={trade.entries} />
        </>
      )}
      {a.security !== undefined && <Line label="Value at last quote">{money(game.quotes[a.security].price * a.units!)}</Line>}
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
      {player.freeAt === null ? (
        <>
          <h3>Could you live without a salary?</h3>
          <Line label="Passive income">{money(f.income)}</Line>
          <Line label="All expenses, including interest">{money(-f.expenses)}</Line>
          <p className="note">
            {f.income > f.expenses
              ? `Investments cover all expenses with ${money(f.income - f.expenses)} to spare.`
              : `Earn another ${money(f.expenses - f.income + 1)} per month to get ahead of expenses.`}
          </p>
          <p>Passive income is rent, interest, dividends and business payouts. Your salary, savings, borrowed money and sale profits do not count. Once it exceeds expenses, check the Club invitation before rolling.</p>
          <p>Pay down a loan to reduce interest or invest for more income. Compare what you would keep after interest, not just what an investment pays.</p>
        </>
      ) : (
        <>
          <h3>What counts towards the goal?</h3>
          <Line label="Trust payout on entry">{money(player.freeAt)}</Line>
          <Line label="Added monthly income">{money(f.flow - player.freeAt)}</Line>
          <p>Each port pays the trust payout plus all Club project income. Add {money(goal)} per month from projects or land at your dream port and fund it to win.</p>
        </>
      )}
    </Review>
  )
}

export function Receipt({ game, seat, showChange }: { game: Game; seat: number; showChange?: () => void }) {
  const r = game.receipt
  const player = game.players[game.roller]
  const space = currentSpace(player)
  if (!r) return <p>{game.news}</p>
  const delta = r.closing - r.opening
  const other = game.roller !== seat
  const pay = r.paydays * r.flow + (r.extra ?? 0)
  const settlement = delta - pay + (r.loss ?? 0) - (r.event?.delta ?? 0)
  return (
    <article className="postcard" aria-label="Landing story">
      <div className="scene">
        <img src={`/${game.story?.scene ?? 'pier'}.webp`} alt="" />
        <div className="roll-heading">
          <b>
            {other ? `${player.name} rolled` : 'Rolled'} {game.roll} · {spaceName(space)}
          </b>
          <strong>
            {other ? `Turn ${game.turn}` : delta ? `${delta > 0 ? '+' : ''}${money(delta)} cash` : 'Cash unchanged'}
          </strong>
        </div>
      </div>
      <div className="story-copy">
        <h3>{game.story?.title ?? spaceName(space)}</h3>
        {game.bid && <b>{game.bid.buyer}</b>}
        <p>{currentStory(game)?.text ?? game.news}</p>
        {space === 'Baby' && !r.childAdded && <strong>No extra costs this time.</strong>}
        {r.updates.map((text, i) => <strong key={i}>{text}</strong>)}
      </div>
      <Review
        title={game.story?.title ?? `${spaceName(space)} · Turn ${game.turn}`}
        decision={showChange ? { label: 'View statements', run: showChange } : undefined}
        className="receipt"
        trigger={
          <>
            {!!r.paydays && !other && (
              <span className="receipt-line">
                {r.paydays === 1 ? 'Payday' : `${r.paydays} paydays`}
                <b>{money(pay)}</b>
              </span>
            )}
            {!other && r.loss !== undefined && (
              <span className="receipt-line">
                {r.loss ? 'Income lost this payday' : 'Risk passed without loss'}
                <b>{money(-r.loss || 0)}</b>
              </span>
            )}
            {!other && r.event && (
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
              {other ? `${player.name}’s roll details` : delta || r.event || r.childAdded || r.paydays ? 'See what changed' : 'Roll details'}
              <ChevronRight size={16} />
            </small>
          </>
        }
      >
        <p>
          {other ? player.name : 'You'} rolled {game.dice.join(' + ')} and landed on {spaceName(space)}.{' '}
          {r.paydays
            ? 'Paydays settle before the landing event.'
            : 'No payday was crossed.'}
        </p>
        <div className="math">
          <Line label="Cash before roll">{money(r.opening)}</Line>
          {!!r.paydays && (
            <Line label={`${r.paydays} × ${money(r.flow)} payday`}>
              {money(r.paydays * r.flow)}
            </Line>
          )}
          {!!r.extra && <Line label="Income from projects just opened">{money(r.extra)}</Line>}
          {!!settlement && <Line label="Market settlements">{money(settlement)}</Line>}
          {r.loss !== undefined && <Line label="One-time income loss">{money(-r.loss || 0)}</Line>}
          {r.event && <Line label={r.event.name}>{money(r.event.delta)}</Line>}
          <Line label="Cash just after roll">{money(r.closing)}</Line>
        </div>
        {r.event && <p>The cash payment happens once. Check the statement for changes to regular income or bills.</p>}
        {r.updates.map((text, i) => <p key={i}>{text}</p>)}
        {r.loss !== undefined && (
          <p>
            Last time you took a risk.{' '}
            {r.loss
              ? `You lost ${money(r.loss)} of investment income for one payday. Interest was still due.`
              : 'All your investments paid in full.'}{' '}
            The risk has now passed.
          </p>
        )}
        {space === 'Baby' && (
          <p>
            {r.childAdded
              ? `Each child adds ${money(jobs[player.job].child)} to monthly expenses, up to three children.`
              : 'You already have three children. No additional expense applies.'}
          </p>
        )}
        {game.bid && (
          <p>
            Only the named investment has a special offer. Negotiating does not sell anything. The
            buyer leaves when this turn ends.
          </p>
        )}
        {game.risk && (
          <p>
            Without protection, this type of investment may pay half as much next payday. Income
            then returns to normal. The amount at risk depends on what you own on payday.
          </p>
        )}
        {space === 'Charity' && (
          <p>
            A donation pays for a choice of dice. It does not increase passive income.
          </p>
        )}
        {space === 'Downsized' && (
          <p>
            The bill is your total monthly expenses, paid once. Your salary and regular bills
            stay the same while you miss two turns.
          </p>
        )}
        {!!game.offers.length && (
          <p>
            Open the offer to compare cash needed, debt and income. The investment starts paying
            only after purchase.
          </p>
        )}
        <small>This receipt excludes any transactions made after rolling.</small>
      </Review>
    </article>
  )
}
