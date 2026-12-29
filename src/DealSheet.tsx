import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Building2, Calculator, ChevronRight, Store } from 'lucide-react'
import {
  availableCredit, creditRate, debtCost, debtKeys, debts, disruptionCost,
  interest as loanInterest, loanRate, loanStep, money, net, quitting, repayableCredit, roundLoan,
} from './game'
import type { Game } from './game'
import { dealPreview, incomeScenario, stories } from './investments'
import type { DealPreview } from './investments'
import { topPremium } from './landing'
import { marketLevels, propertyFee, quote } from './listings'
import { StoryPicture } from './Art'
import { pictureKey } from './pictures'
import { Change, Essentials, Line, Review, StressTest } from './Review'
import type { DealWork, Detail } from './useDealWork'
import type { TableFeed } from './useTableChat'
import { EntryPreview } from './Worksheet'
import './deals.css'

const signed = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`
const percent = (share: number) => `${Math.floor(share * 100)}%`
const digits = (text: string) => /^\d{1,9}$/.test(text)

export function DealRisk({ deal, termsOnly }: { deal: DealPreview; termsOnly?: boolean }) {
  const { player, asset } = deal
  if (player.disruption !== asset.kind) return null
  if (termsOnly) return <p className="note">Active disruption: a 50% chance of losing half this category’s income next payday. Interest is still due.</p>
  const loss = disruptionCost({ ...player, assets: [...player.assets, asset] }).loss
  return <p className="note">Active disruption: if bought, this category has a 50% chance of losing {money(loss)} next payday. Interest is still due.</p>
}

function Terms({ deal, feeTo, solving }: { deal: DealPreview; feeTo?: string; solving: boolean }) {
  const { player, asset: a, fee } = deal
  const property = a.kind === 'Property'
  return (
    <section className="deal-terms" aria-label="Deal terms">
      <h3>Today</h3>
      <Line label={a.mortgage ? 'Full price' : 'Cash price'}>{money(a.price + a.mortgage)}</Line>
      {!!a.mortgage && <Line label="Down payment">{money(a.price)}</Line>}
      {feeTo && <Line label={`Fee to ${feeTo} (once)`}>{money(fee)}</Line>}
      {deal.before.cash !== player.cash && <Line label="Cash at offer">{money(deal.before.cash)}</Line>}
      <Line label={`${player.name}’s cash now`}>{money(player.cash)}</Line>
      <Line label="Bank credit available">{money(availableCredit(player))}</Line>
      {!!player.credit && <Line label="Already owed to bank">{money(player.credit)}</Line>}
      <h3>Each game month</h3>
      <Line label={property ? 'Rent' : 'Business payout'}>{money(a.income)}</Line>
      {!!a.mortgage && <Line label={property ? 'Mortgage' : 'Business loan'}>{money(a.mortgage)} at {loanRate}%</Line>}
      <Line label={`Bank · ${money(loanStep)} steps`}>{creditRate}%</Line>
      <small>From the next payday. Interest does not reduce what you owe.</small>
      <DealRisk deal={deal} termsOnly={solving} />
    </section>
  )
}

function Scratch() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [op, setOp] = useState('-')
  const a = Number(left)
  const b = Number(right)
  const result = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : op === '%' ? a * b / 100 : a / b
  return (
    <details className="scratch">
      <summary><Calculator size={17} /> Hint &amp; scratch calculator</summary>
      <p>Subtract cash from the amount due, including any fee. Round a shortfall up to a full bank step. Subtract each monthly interest charge from the payout.</p>
      <div className="scratch-row">
        <input aria-label="First number" inputMode="decimal" value={left} onChange={e => setLeft(e.target.value)} />
        <select aria-label="Operation" value={op} onChange={e => setOp(e.target.value)}>
          {['-', '+', '×', '÷', '%'].map(sign => <option key={sign}>{sign}</option>)}
        </select>
        <input aria-label="Second number" inputMode="decimal" value={right} onChange={e => setRight(e.target.value)} />
      </div>
      <small>For a rate, enter the balance, then % and the rate.</small>
      {left.trim() && right.trim() && <output>{Number.isFinite(result) ? `= ${Number(result.toFixed(4))}` : 'Check your numbers.'}</output>}
    </details>
  )
}

const questions: Record<Detail, string> = {
  due: 'Cash due including fees',
  gross: 'Gross monthly income',
  attached: 'Attached loan interest',
  interest: 'Bank interest per month',
  reserve: 'Cash left after buying',
  loss: 'Change with half the payout',
}

function Working({ work, deal }: { work: DealWork; deal: DealPreview }) {
  const { draft, update, focusOnRetry } = work
  const borrowing = !!deal.shortfall
  return (
    <section className="working" aria-label="Work it out">
      <div className="work-heading">
        <h3>Work it out</h3>
        <button className="explain" onClick={() => update({ reveal: 'example' })}>Show me how <ChevronRight size={17} /></button>
      </div>
      <small>Use {borrowing ? 'the smallest loan that covers the gap' : 'cash, without extra borrowing'}. All answers in whole dollars.</small>
      <label>{borrowing ? 'Smallest bank loan' : 'Cash left after buying'}
        <input ref={focusOnRetry} inputMode="numeric" autoComplete="off" placeholder="$" value={draft.first}
          onChange={e => update({ first: e.target.value })} />
      </label>
      <b>Monthly cashflow change after interest</b>
      <div className="tabs" role="group" aria-label="Direction of change">
        {(['Down', 'Same', 'Up'] as const).map(direction => (
          <button key={direction} aria-pressed={direction === draft.direction}
            onClick={() => update({ direction })}>{direction}</button>
        ))}
      </div>
      {draft.direction !== 'Same' && <label>By how much?
        <input inputMode="numeric" autoComplete="off" placeholder="$" value={draft.amount}
          onChange={e => update({ amount: e.target.value })} />
      </label>}
      <details>
        <summary>Try the breakdown &amp; downside</summary>
        <small>Fill in any lines you want checked. For half income, round the lost amount up before subtracting it.</small>
        {(Object.keys(questions) as Detail[]).map(key => {
          if ((!deal.asset.mortgage && key === 'attached') || (!borrowing && ['interest', 'reserve'].includes(key))) return null
          return <div key={key}>
            {key === 'loss' && <label>Half payout direction
              <select value={draft.lossSign ?? ''} onChange={e => update({ lossSign: e.target.value as 'up' | 'down' })}>
                <option value="" disabled>Choose</option><option value="down">Down</option><option value="up">Up or same</option>
              </select>
            </label>}
            <label>{questions[key]}
              <input inputMode="numeric" autoComplete="off" placeholder="$" value={draft.details[key] ?? ''}
                onChange={e => {
                  const text = e.target.value
                  if (!text || digits(text)) update({ details: { ...draft.details, [key]: text } })
                }} />
            </label>
          </div>
        })}
      </details>
      <Scratch />
    </section>
  )
}

function Feedback({ work, deal }: { work: DealWork; deal: DealPreview }) {
  const { change, draft } = work
  const { shortfall, loan, cash, asset, interest, combined } = deal
  const target = shortfall ? loan : cash
  const correct = Number(draft.first) === target
  const answers: Record<Detail, number> = {
    due: asset.price + deal.fee, gross: asset.income, attached: loanInterest(asset),
    interest, reserve: cash, loss: combined - asset.income + incomeScenario(asset, 50).received,
  }
  return (
    <div className="checked-work" role="status">
      <b>Your working</b>
      <Line label={shortfall ? 'Bank loan' : 'Cash left'}>{money(Number(draft.first))} {correct ? 'matches' : `vs ${money(target)}`}</Line>
      <Line label="Monthly change">{signed(change)} {change === combined ? 'matches' : `vs ${signed(combined)}`}</Line>
      {(Object.keys(answers) as Detail[]).map(key => {
        if (!draft.details[key]) return null
        const attempt = Number(draft.details[key]) * (key === 'loss' && draft.lossSign === 'down' ? -1 : 1)
        return <Line key={key} label={questions[key]}>
          {money(attempt)} {attempt === answers[key] ? 'matches' : `vs ${money(answers[key])}`}
        </Line>
      })}
      {!correct && <p>{shortfall ? `The gap is ${money(shortfall)}. Round up in ${money(loanStep)} steps.` : 'Take the upfront payment and any one-time fee out of cash.'}</p>}
      {change !== combined && <p>{interest && change === net(asset)
        ? `You found the income after the attached loan. Bank credit also costs ${money(interest)} each payday.`
        : 'Start with the payout. Only the interest repeats, not the down payment or the loan principal.'}</p>}
      <button className="explain" onClick={work.retry}>Try again</button>
    </div>
  )
}

export function Impact({ deal, feeTo, children }: { deal: DealPreview; feeTo?: string; children?: ReactNode }) {
  const { asset: a, before, after, cash, combined, interest, credit, fromStart, player, fee } = deal
  const other = combined - net(a) + interest
  const bank = credit - before.credit
  return (
    <div className="deal-math">
      <div className="deal-result">
        <Line label={fromStart ? other ? 'Since this offer' : bank ? 'Including bank credit' : 'Monthly change' : 'Change from now'}>{signed(combined)}/mo</Line>
        <Change label="Household cashflow" before={before.flow} after={after.flow} />
        <Line label="Cash left">{money(cash)}</Line>
        <Line label="Your life, paid for by investments">{percent(quitting(player).share)} <ArrowRight aria-label="becomes" size={15} /> {percent(deal.progress.share)}</Line>
      </div>
      {cash < after.expenses && <small>{cash === 0 ? 'No cash reserve remains.' : 'Less than one month of bills remains in cash.'} What would cover a repair?</small>}
      {children}
      <h3>Each game month</h3>
      <Line label={a.kind === 'Property' ? 'Rent' : 'Payout'}>{signed(a.income)}</Line>
      {!!a.mortgage && <Line label={`${a.kind === 'Property' ? 'Mortgage' : 'Business loan'} · ${loanRate}% of ${money(a.mortgage)}`}>{money(-loanInterest(a))}</Line>}
      {(!!a.mortgage || !!interest) && <Line label="Investment alone">{signed(net(a))}/mo</Line>}
      {!!interest && <Line label={`Bank · ${creditRate}% ${bank < 0 ? 'saved' : 'on'} ${money(Math.abs(bank))}`}>{signed(-interest)}/mo</Line>}
      {bank > 0 && net(a) > 0 && <small>The bank interest stops when you repay the {money(bank)}. {a.name} alone then adds {money(net(a))} a month.</small>}
      {!!other && <Line label="Other changes since offer">{signed(other)}/mo</Line>}
      {combined <= 0 && <small>{combined === 0 ? 'Monthly cashflow stays level.' :
        `This costs you ${money(-combined)} each month after interest.`} This is not a forecast of a sale.</small>}
      <h3>At closing</h3>
      {fromStart && before.cash !== player.cash && <Line label="Cash at offer">{money(before.cash)}</Line>}
      <Line label="Cash now">{money(player.cash)}</Line>
      {deal.loan > 0 && <Line label="Additional borrowing">{signed(deal.loan)}</Line>}
      {!!a.mortgage && <Line label="Full price">{money(a.price + a.mortgage)}</Line>}
      <Line label={a.mortgage ? 'Down payment' : 'Cash price'}>{money(a.price)}</Line>
      {feeTo && <Line label={`Fee to ${feeTo} (once)`}>{money(fee)}</Line>}
      {!!fee && <Line label="Total due including fee">{money(a.price + fee)}</Line>}
      {credit > 0 && <Line label="Bank balance owed">{money(credit)}</Line>}
      <Change label="Total debt" before={before.liabilities} after={after.liabilities} />
    </div>
  )
}

function ExitScenario({ game, deal }: { game: Game; deal: DealPreview }) {
  const [open, setOpen] = useState(false)
  const [market, setMarket] = useState(game.market)
  const [premium, setPremium] = useState(0)
  const a = deal.asset
  const highest = topPremium(a)
  const sale = quote({ ...a, boughtAt: game.market }, market, premium)
  return (
    <details onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>What could I get if I sell later?</summary>
      <p>A matching buyer pays up to {highest}% above its market value. These are examples, not guaranteed offers.</p>
      <div className="scenario-fields">
        <label>Market index
          <select value={market} onChange={e => setMarket(+e.target.value)}>
            {marketLevels.map(n => <option key={n} value={n}>{n}{n === game.market ? ' (now)' : ''}</option>)}
          </select>
        </label>
        <label>Buyer premium
          <select value={premium} onChange={e => setPremium(+e.target.value)}>
            {[0, 6, highest].map(n => <option key={n} value={n}>{n}%</option>)}
          </select>
        </label>
      </div>
      {open && <div aria-live="polite">
        <Line label="Sale price">{money(sale.offer)}</Line>
        {!!sale.fee && <Line label={`Closing costs (${propertyFee}%)`}>{money(-sale.fee)}</Line>}
        {!!a.mortgage && <Line label="Clear attached loan">{money(-a.mortgage)}</Line>}
        <Line label={sale.proceeds < 0 ? 'Cash required to sell' : 'Cash proceeds'}>{money(Math.abs(sale.proceeds))}</Line>
        <Line label="Original cash price">{money(a.price)}</Line>
        <Line label="Gain or loss on sale">{signed(sale.profit)}</Line>
        <Line label="Monthly change on sale">{signed(-net(a))}</Line>
      </div>}
      <p>Past income, interest and referral fees are excluded. A sale does not clear separate bank credit{deal.credit ? ` (${money(deal.credit)} after buying)` : ''}.</p>
    </details>
  )
}

function Alternatives({ game, deal }: { game: Game; deal: DealPreview }) {
  const { player: p, asset, fee } = deal
  const [reserve, setReserve] = useState('')
  const target = digits(reserve) ? Number(reserve) : 0
  const loan = roundLoan(Math.max(0, asset.price + fee + target - p.cash))
  const scenario = dealPreview(game, { loan })
  const options = game.referral ? [] : debtKeys.filter(key => p[key] && p.cash >= (key === 'credit' ? loanStep : p[key]))
  return (
    <details>
      <summary>What else could I do?</summary>
      <p>Compare from your cash and bills right now. Passing does not cancel a loan already taken.</p>
      <div className="choices-grid">
        <b>Choice</b><b>Cash left</b><b>Per month</b>
        <span>Keep cash</span><span>{money(p.cash)}</span><span>$0</span>
        {deal.possible && <>
          <span>{deal.shortfall ? 'Borrow & buy' : 'Buy'}</span><span>{money(deal.cash)}</span><span>{signed(deal.increase)}</span>
        </>}
        {options.map(key => {
          const payment = key === 'credit' ? repayableCredit(p) : p[key]
          return <div className="choice-row" key={key}>
            <span>Repay {debts[key].toLowerCase()}<small>{money(payment)}</small></span>
            <span>{money(p.cash - payment)}</span><span>{signed(debtCost(key, p[key]) - debtCost(key, p[key] - payment))}</span>
          </div>
        })}
      </div>
      <label>Cash to keep in reserve
        <input inputMode="numeric" placeholder="$" value={reserve} onChange={e => setReserve(e.target.value)} />
      </label>
      {reserve && <p aria-live="polite">{!digits(reserve) ? 'Enter whole dollars.' : !scenario.possible
        ? 'Available credit cannot leave that much in reserve.'
        : `${money(loan)} in extra borrowing would leave ${money(scenario.cash)} cash. Monthly change from now: ${signed(scenario.increase)}.`}</p>}
      <small>This comparison never moves money.</small>
    </details>
  )
}

function Analysis({ game, deal }: { game: Game; deal: DealPreview }) {
  const { after, before, asset: a, entries, progress, fee } = deal
  return (
    <>
      <StressTest asset={a} impact={deal} />
      <ExitScenario game={game} deal={deal} />
      <details>
        <summary>Net worth and quitting</summary>
        <Change label="Net worth" before={before.worth} after={after.worth} />
        <p>Cash and debt fund an investment recorded at cost.{fee ? ` The ${money(fee)} fee reduces net worth once.` : ' Buying it does not by itself create wealth.'}</p>
        <Change label="Passive income" before={before.income} after={after.income} />
        <Change label="Monthly expenses" before={before.expenses} after={after.expenses} />
        <Change label="Monthly cashflow without the job" before={quitting(deal.player).flow} after={progress.flow} />
        <p>{progress.ready ? 'You could quit before your next roll.' : progress.covered ?
          'Your investments would pay for your life. Clear the bank loan or contract first, then you can quit.' :
          `Quit then and you would be ${money(-progress.flow)} short every month.`}</p>
        {net(a) > 0 && <p>Investment alone: {money(net(a))} per month on {money(a.price)} down, or {(100 * net(a) / a.price).toFixed(1)}% per game month. That recovers the down payment in {Math.ceil(a.price / net(a))} paydays at a constant payout, before bank credit or fees. Rates are accelerated for play.</p>}
      </details>
      <EntryPreview entries={entries} />
    </>
  )
}

function Reveal({ deal, game, work }: { deal: DealPreview; game: Game; work: DealWork }) {
  const result = useRef<HTMLDivElement>(null)
  const stage = work.draft.reveal
  useEffect(() => {
    if (stage) {
      result.current?.focus({ preventScroll: true })
      result.current?.scrollIntoView({ block: 'start' })
    }
  }, [stage])
  return (
    <div className="reveal" ref={result} tabIndex={-1} aria-label="Calculation">
      <Impact deal={deal} feeTo={game.referral ? game.players[game.roller].name : undefined}>
        <DealRisk deal={deal} />
        {!deal.fromStart && <small>Earlier steps are unavailable. This compares with your current balances.</small>}
        {stage === 'check' && <Feedback deal={deal} work={work} />}
        {!!deal.shortfall && <p>You need {money(deal.shortfall)} more. The smallest available loan is {money(deal.loan)}. Nothing is borrowed automatically.</p>}
      </Impact>
      <small>Starts next payday. Interest does not reduce debt. Ordinary sales need a Market buyer.</small>
      <Alternatives game={game} deal={deal} />
      <Analysis game={game} deal={deal} />
    </div>
  )
}

export function DealSheet({ game, work, buy, bank, chat }: {
  game: Game; work?: DealWork; buy?: () => void; bank?: (loan: number) => void; chat?: TableFeed
}) {
  const deal = dealPreview(game)
  const { asset: a, fee, shortfall, possible } = deal
  const Icon = a.kind === 'Property' ? Building2 : Store
  const solving = !!work?.hidden && possible
  const { first, direction, amount } = work?.draft ?? { first: '', direction: '', amount: '' }
  const valid = digits(first) && (direction === 'Same' || (!!direction && digits(amount) && Number(amount) > 0))
    && (!work?.draft.details.loss || !!work.draft.lossSign)
  const decision = solving || !possible || !buy || !bank ? undefined :
    shortfall ? { label: 'Visit bank', run: () => { work?.setCounter(); bank(deal.loan) } } :
      { label: `Buy · ${money(a.price + fee)}${a.mortgage && !fee ? ' down' : ''}`, run: buy }
  return (
    <Review title={a.name} className="offer deal-offer" decision={decision}
      discuss={chat && game.deal ? restore => chat.show(game.deal!.id, restore) : undefined}
      footer={solving && work && <button className="primary" disabled={!valid} onClick={() => work.check(!!shortfall)}>Check my numbers</button>}
      trigger={<>
        <span className={`stamp ${a.kind}`}><Icon /></span>
        <span><b>{a.name}</b>
          <small>{!work ? 'View terms' : work.hidden ? 'Work it out' : `${a.kind === 'Property' ? 'Rent' : 'Payout'} ${money(a.income)}/mo`}</small>
        </span>
        <span className="outlay">{money(a.price + (work?.hidden ? 0 : fee))}<small>{fee ? work?.hidden ? 'plus fee' : 'incl. fee' : a.mortgage ? 'down' : 'cash'}</small></span>
        <ChevronRight size={17} />
      </>}>
      <StoryPicture picture={pictureKey(game)} scene={game.story?.scene} />
      <Essentials cost={a.price + (solving ? 0 : fee)} costNote={fee ? solving ? 'plus the fee' : 'including the fee' : a.mortgage ? 'down payment' : undefined}
        monthly={work && !solving ? net(a) : a.income} monthlyNote={!a.mortgage ? undefined : work && !solving ? 'after its loan' : 'before its loan'}
        risk={stories[a.name]?.[1]} />
      {(!work || solving || !possible) && <Terms deal={deal} feeTo={game.referral ? game.players[game.roller].name : undefined} solving={solving} />}
      {!work ? <p>Viewing only. {game.players[game.active].name} is deciding. What would you want to check?</p>
        : !possible ? <>
          <p className="note">Your available bank credit cannot cover the gap. No purchase or loan has been made here.</p>
          <Alternatives game={game} deal={deal} />
        </> : solving ? <Working work={work} deal={deal} /> :
          <Reveal game={game} deal={deal} work={work} />}
    </Review>
  )
}
