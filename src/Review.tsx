import { Wakes } from './Art'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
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
  interest,
  jobs,
  loanRate,
  money,
  net,
  quitting,
  rescueRate,
  saleBuyer,
  taxRate,
} from './game'
import type { Game, Holding, Player } from './game'
import { issuers } from './exchange'
import { incomeScenario, purchasePreview, salePreview, stories } from './investments'
import { currentSpace, currentStory, spaceName, topPremium } from './landing'
import { marketLevels, propertyFee, quote } from './listings'
import { EntryPreview, Worksheet } from './Worksheet'
import { sectors, trading } from './world'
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
    // Some browsers report the new window size before the sheet has shrunk to fit it, so watch the sheet too.
    const sheet = new ResizeObserver(keepInView)
    sheet.observe(dialog.querySelector('.review-body')!)
    window.visualViewport?.addEventListener('resize', keepInView)
    return () => {
      sheet.disconnect()
      window.visualViewport?.removeEventListener('resize', keepInView)
    }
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
  if (a.sector) return `${sectors[a.sector]} business`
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
        {!!asset.mortgage && <Line label="Loan interest">{money(-interest(asset))}</Line>}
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

// A business is judged on what is left after its costs, its loan and a slump.
function Business({ asset: a, game, mine }: { asset: Holding; game: Game; mine?: boolean }) {
  const [extra, setExtra] = useState(0)
  const { percent, sales, costs, profit } = trading(game, a, extra)
  const left = profit + (mine ? a.wage! : 0) - interest(a)
  return (
    <>
      <div className="story Business">
        <Store size={32} />
        <div><b>{kind(a)}</b><p>{stories[a.name]?.[0]}</p></div>
      </div>
      <h3>One month here</h3>
      <div className="tabs" role="group" aria-label="Change in sales">
        {[10, 0, -10, -20].map((n) => (
          <button key={n} aria-pressed={n === extra} onClick={() => setExtra(n)}>{n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}%` : 'Today'}</button>
        ))}
      </div>
      <div className="math" aria-live="polite">
        <Line label={percent ? `Sales, ${Math.abs(percent)}% ${percent > 0 ? 'above' : 'below'} normal` : 'Sales'}>{money(sales)}</Line>
        <Line label={a.wage ? 'Costs, with a manager' : 'Costs'}>{money(-costs)}</Line>
        {mine && <Line label="You do the manager’s job">+{money(a.wage!)}</Line>}
        <Line label={`Interest, ${a.rate}% of ${money(a.mortgage)}`}>{money(-interest(a))}</Line>
        <Line label={left < 0 ? 'Costs you each month' : 'Left before tax'}>{money(left)}</Line>
      </div>
      <p>{stories[a.name]?.[1]} When sales change, costs only change half as much.</p>
      {left > 0 ? <p>After {taxRate}% tax that is {money(Math.round(left * (100 - taxRate) / 100) * 12)} each payout. It pays back the {money(a.price)} you put in after {(a.price / (left * (100 - taxRate) / 100 * 12)).toFixed(1)} payouts like this.</p>
        : <p className="note">In a month like this you would pay for it out of your other income.</p>}
      {!!a.wage && !mine && <p className="note">The manager costs {money(a.wage)} a month. You can do the job yourself before any roll, and roll one die instead of two.</p>}
    </>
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
            {money(-interest(a))}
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
      {a.kind !== 'Shares' && <p className="note">It sells only when a Market card brings a buyer. One who wants this kind of investment pays up to {topPremium(a)}% above its market value.</p>}
      {a.income > 0 && a.special !== 'deposit' && <StressTest asset={a} />}
    </>
  )
}

// The three things to know before anything else: what it costs, what it pays and what could go wrong.
export function Essentials({ label = 'Cost', cost, costNote, monthly, monthlyNote, risk }: {
  label?: string; cost: number; costNote?: string; monthly: number; monthlyNote?: string; risk?: string
}) {
  return (
    <section className="essentials" aria-label="At a glance">
      <div><small>{label}</small><b>{money(cost)}</b>{costNote && <small>{costNote}</small>}</div>
      <div><small>Each month</small><b className={monthly < 0 ? 'sale-loss' : monthly ? 'sale-gain' : ''}>{monthly > 0 ? '+' : ''}{money(monthly)}</b>{monthlyNote && <small>{monthlyNote}</small>}</div>
      {risk && <p><b>The risk</b> {risk}</p>}
    </section>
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
  const decision = !shortfall
    ? { label: `Buy · ${money(a.price + fee)}${a.mortgage && !fee ? ' down' : ''}`, run: buy }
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
              {kind(a)} · {net(a) > 0 ? '+' : ''}{money(net(a))}/mo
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
      <Essentials cost={a.price + fee} costNote={fee ? 'including the fee' : a.mortgage ? 'down payment' : undefined}
        monthly={net(a)} monthlyNote={a.remaining ? 'until it opens' : a.mortgage ? 'after its loan' : undefined}
        risk={stories[a.name]?.[1]} />
      {game.referral && <Line label={`Fee to ${game.players[game.roller].name}`}>{money(fee)}</Line>}
      {shortfall > 0 && (
        <p className="note">
          You have {money(p.cash)} and need {money(shortfall)} more.
          {canFinance
            ? ` The smallest available loan is ${money(loan)}. It costs ${money(creditCost(loan))} per month. The preview assumes that loan.`
            : p.freeAt !== null
              ? ' The bank does not lend without a salary. Come back next time around.'
              : ' Available credit cannot cover the gap.'}
        </p>
      )}
      {a.sector && <Business asset={a} game={game} />}
      {!a.sector && <Investment asset={a} />}
      {cash >= 0 && <details>
        <summary>What buying it changes</summary>
        <InvestmentImpact player={p} cash={cash} after={after} />
      </details>}
      {fee > 0 && <small>The fee reduces net worth once. It does not buy any extra income.</small>}
      {canFinance && increase <= 0 && (
        <p className="note">
          {increase < 0
            ? `Borrowing to buy would reduce your cashflow by ${money(-increase)} per month.`
            : 'Bank interest would use all the extra income from this deal.'}
        </p>
      )}
      {!a.sector && a.special !== 'deposit' && <details>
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
            {p.freeAt !== null ? `You would have ${money(after.flow)} left each month.`
              : progress.covered
                ? 'Your investments would pay for your whole life. You could quit before your next roll.'
                : `If you quit then, you would be ${money(-progress.flow)} short every month.`}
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
      {a.sector ? <Business asset={a} game={game} mine={player.runs === a.name && index === player.assets.findIndex((x) => x.name === a.name)} /> : <Investment asset={a} />}
    </Review>
  )
}

export function MoneyGuide({ player }: { player: Player }) {
  const f = finances(player)
  const after = quitting(player)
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
          <Line label="Your investments pay">{money(after.income)}</Line>
          <Line label="Your life would cost">{money(-after.bills)}</Line>
          <p className="note">
            {after.covered
              ? `Yes, with ${money(after.flow)} a month to spare.`
              : `Not yet. You would be ${money(-after.flow)} short every month.`}
          </p>
          <p>Rent, interest, dividends and business payouts keep coming when you stop work. Your salary, savings, borrowed money and sale profits do not count. Payroll tax would stop. {taxRate}% tax on what your investments make would start.</p>
          <p>Pay down a loan to cut your bills, or invest for more income. Compare what you would keep after interest, not just what an investment pays.</p>
        </>
      ) : (
        <>
          <h3>How money works out here</h3>
          <Line label="Monthly cashflow">{money(f.flow)}</Line>
          <Line label="Each payout, twelve months at once">{money(f.flow * 12)}</Line>
          <p>There is no salary and no payroll tax. You pay {taxRate}% on what your investments make after interest. If the total is below zero, each payout takes money from you.</p>
        </>
      )}
    </Review>
  )
}

// A story must never slide under the buttons. When space runs out the picture goes first,
// then some of the board, and last of all the buttons stop floating.
function useRoomForStory() {
  const card = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = card.current
    const dock = el?.parentElement?.querySelector('.dock')
    const text = el?.querySelector('.story-copy')
    if (!el || !dock || !text || !matchMedia('(max-width: 900px) and (orientation: portrait)').matches) return
    for (const step of ['1', '2', '3']) {
      if (text.getBoundingClientRect().bottom <= dock.getBoundingClientRect().top + 12) break
      el.dataset.tight = step
    }
  }, [])
  return card
}

export function Receipt({ game, seat, showChange }: { game: Game; seat: number; showChange?: () => void }) {
  const card = useRoomForStory()
  const r = game.receipt
  const player = game.players[game.roller]
  const space = currentSpace(player)
  if (!r) return <p>{game.news}</p>
  const delta = r.closing - r.opening
  const other = game.roller !== seat
  const months = r.months ?? 1
  const yearly = months > 1
  const pay = r.paydays * r.flow * months + (r.extra ?? 0)
  const itemised = !other && (!!r.paydays || r.loss !== undefined || !!r.event)
  const direction = other || !delta ? 'level' : (r.event?.delta ?? delta) > 0 ? 'up' : 'down'
  // A bill is shown as the bill, even when the same roll also passed a payday.
  const shown = r.event?.delta ?? delta
  const mood = space === 'Payday' || space === 'Year' || shown > 0 && r.event ? 'pay'
    : r.event || space === 'Downsized' ? 'bill' : space === 'Market' || space === 'News' ? 'news' : undefined
  const settlement = delta - pay + (r.loss ?? 0) - (r.event?.delta ?? 0)
  const details = (
      <Review
        title={game.story?.title ?? `${spaceName(space)} · Turn ${game.turn}`}
        decision={showChange ? { label: 'View statements', run: showChange } : undefined}
        className={itemised ? 'receipt' : 'receipt plain'}
        trigger={
          <>
            {!!r.paydays && !other && (
              <span className="receipt-line">
                {yearly ? `${r.paydays === 1 ? 'Payout' : `${r.paydays} payouts`} · ${r.paydays * months} months` : r.paydays === 1 ? 'Payday' : `${r.paydays} paydays`}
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
            {itemised && !!r.paydays && !!r.event && (
              <span className="receipt-line total">Cash after both<b>{money(r.closing)}</b></span>
            )}
            {itemised ? <small><ReceiptText size={16} /> See what changed <ChevronRight size={16} /></small>
              : <small><span className="unseen">{other ? `${player.name}’s roll. ` : 'Your roll. '}</span>{other ? 'Details' : 'Cash unchanged'} <ReceiptText size={16} /></small>}
          </>
        }
      >
        <p>
          {other ? player.name : 'You'} rolled {game.dice.join(' + ')} and landed on {spaceName(space)}.{' '}
          {r.paydays
            ? `${yearly ? 'Payouts' : 'Paydays'} settle before the landing event.`
            : `No ${yearly ? 'payout' : 'payday'} was crossed.`}
        </p>
        <div className="math">
          <Line label="Cash before roll">{money(r.opening)}</Line>
          {!!r.paydays && (
            <Line label={yearly ? `${r.paydays * months} months × ${money(r.flow)}` : `${r.paydays} × ${money(r.flow)} payday`}>
              {money(r.paydays * r.flow * months)}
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
  )
  return (
    <article ref={card} className="postcard" data-mood={other ? undefined : mood} aria-label="Landing story">
      <div className="scene">
        <Wakes src={`/${game.story?.scene ?? 'market'}.webp`} />
        <div className={`roll-heading ${direction}`}>
          <b>
            {other ? `${player.name} rolled` : 'Rolled'} {game.roll} · {spaceName(space)}
          </b>
          {itemised && <strong>{!r.event && !!r.paydays && <small>{yearly ? 'Payout' : 'Payday'}</small>}{shown ? `${shown > 0 ? '+' : ''}${money(shown)}` : 'Cash unchanged'}</strong>}
        </div>
        {!itemised && details}
      </div>
      <div className="story-copy">
        {currentStory(game)?.text.startsWith('Nell, the agent') && <img className="nell" src="/nell.webp" alt="" />}
        <h3>{game.story?.title ?? spaceName(space)}</h3>
        {game.bid && <b>{game.bid.buyer}</b>}
        <p>{currentStory(game)?.text ?? game.news}</p>
        {space === 'Baby' && !r.childAdded && <strong>No extra costs this time.</strong>}
        {r.updates.map((text, i) => <strong key={i}>{text}</strong>)}
      </div>
      {itemised && details}
    </article>
  )
}
