import { useState } from 'react'
import { ChevronRight, ReceiptText } from 'lucide-react'
import { funding } from './deals'
import type { Decision, Report } from './deals'
import { creditCost, interest as loanInterest, money, net, repayableCredit } from './game'
import type { Game } from './game'
import { Change, Line, Review } from './Review'
import type { Estimate } from './useDealWork'
import { BookPractice, EntryPreview } from './Worksheet'

const signed = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`
const outcomes = { bought: 'Bought', passed: 'Passed', declined: 'Offer declined', timeout: 'Time expired' }

function IfBought({ decision }: { decision: Decision }) {
  const terms = decision.declinedTerms
  if (!terms) return null
  const { after, before } = decision.sides.find(s => s.seat === decision.buyer)!
  const { cash, loan, increase } = funding(decision.asset, after.cash, terms.limit, terms.fee)
  return (
    <details>
      <summary>What if the buyer had gone ahead?</summary>
      <p>Hypothetical only. No sale or fee was posted.</p>
      {cash < 0 ? <p>The cash and credit available at that point could not fund this deal.</p> : <>
        <Line label="Fee (once)">{money(terms.fee)}</Line>
        <Line label="Further borrowing">{money(loan)}</Line>
        <Line label="Cash left">{money(cash)}</Line>
        <Line label="Monthly change since offer">{signed(after.flow + increase - before.flow)}</Line>
        <small>Assumes the minimum additional loan, not a future resale.</small>
      </>}
    </details>
  )
}

function PostedSide({ side, decision, estimate }: {
  side: Decision['sides'][number]; decision: Decision; estimate?: Estimate
}) {
  const { before, after, entries, seat } = side
  const asset = decision.asset
  const bought = decision.outcome === 'bought' && seat === decision.buyer
  const monthly = after.flow - before.flow
  const interest = creditCost(after.credit) - creditCost(before.credit)
  const other = monthly + interest - (bought ? net(asset) : 0)
  const repayment = decision.sides.length === 1 ? repayableCredit(before) : 0
  const posted = Object.values(entries).some(rows => Object.keys(rows).length)
  return (
    <>
      <div className="deal-result">
        <Line label="Since this offer">{signed(monthly)}/mo</Line>
        <Change label="Household cashflow" before={before.flow} after={after.flow} />
        <Change label="Cash" before={before.cash} after={after.cash} />
      </div>
      {estimate?.id === decision.id && estimate.seat === seat && <p>
        You estimated {signed(estimate.change)}/mo with {money(estimate.first)} {estimate.borrowing ? 'borrowed' : 'left in cash'}.
        {' '}The receipt uses the moves you actually made.
      </p>}
      {bought && <>
        <Line label={asset.kind === 'Property' ? 'Rent' : 'Business payout'}>{signed(asset.income)}/mo</Line>
        {!!asset.mortgage && <>
          <Line label="Attached loan interest">{money(-loanInterest(asset))}/mo</Line>
          <Line label="Investment alone">{signed(net(asset))}/mo</Line>
        </>}
      </>}
      {!!interest && <Line label="Bank interest change">{signed(-interest)}/mo</Line>}
      {!!other && <Line label="Other changes">{signed(other)}/mo</Line>}
      {!bought && interest > 0 && <p className="note">The loan stays on the books. Interest continues until you repay it.</p>}
      {bought && <details>
        <summary>What else could I have done?</summary>
        <p>Compare with the start of this offer. Only the purchase row happened.</p>
        <div className="choices-grid">
          <b>Choice</b><b>Cash left</b><b>Per month</b>
          <span>Bought</span><span>{money(after.cash)}</span><span>{signed(monthly)}</span>
          <span>Pass at once</span><span>{money(before.cash)}</span><span>$0</span>
          {interest > 0 && <>
            <span>Pass after borrowing</span><span>{money(after.cash + asset.price + decision.fee)}</span>
            <span>{signed(monthly - net(asset))}</span>
          </>}
          {repayment > 0 && <>
            <span>Repay bank credit<small>{money(repayment)}</small></span><span>{money(before.cash - repayment)}</span>
            <span>{signed(creditCost(before.credit) - creditCost(before.credit - repayment))}</span>
          </>}
        </div>
        {interest > 0 && <small>Passing after borrowing keeps every earlier move, including the loan and its interest.</small>}
      </details>}
      {posted && <>
        <BookPractice entries={entries} />
        <EntryPreview entries={entries} posted />
        <Change label="Bank debt" before={before.credit} after={after.credit} />
        <Change label="Total debt" before={before.liabilities} after={after.liabilities} />
        <Change label="Net worth" before={before.worth} after={after.worth} />
        <Change label="Uncovered monthly bills" before={Math.max(0, before.expenses - before.income)}
          after={Math.max(0, after.expenses - after.income)} />
        {bought && <p>The investment enters at cost. {decision.fee ? 'The fee reduces net worth once.' : 'Exchanging cash for it does not create a profit.'} Income starts next payday.</p>}
      </>}
      {!posted && <p>No money changed hands for this player.</p>}
      {seat === decision.buyer && <IfBought decision={decision} />}
      {decision.outcome !== 'timeout' && <small>{after.cash < after.expenses ?
        'What could cover an unexpected bill before the next payday?' : 'What would have changed your decision?'}</small>}
    </>
  )
}

function ReceiptBody({ decision, game, seat, estimate }: Details) {
  const [view, setView] = useState(seat)
  const { outcome, sides, asset, fee, buyer } = decision
  const side = sides.find(s => s.seat === view) ?? sides.find(s => s.seat === buyer)!
  const referrer = sides.find(s => s.seat !== buyer)
  return (
    <>
      <h3>{asset.name}</h3>
      <p>{outcome === 'bought' ? `${game.players[buyer].name} bought for ${money(asset.price)} ${asset.mortgage ? 'down' : 'cash'}.` :
        outcome === 'timeout' ? 'Time expired. No purchase or fee.' : `${outcomes[outcome]}. No purchase or fee.`}
        {referrer && outcome === 'bought' && ` ${game.players[referrer.seat].name} received ${money(fee)} once, not every month.`}</p>
      {referrer && <div className="tabs" role="group" aria-label="Compare players">
        {sides.map(s => <button key={s.seat} aria-pressed={side.seat === s.seat}
          onClick={() => setView(s.seat)}>{game.players[s.seat].name}</button>)}
      </div>}
      <PostedSide key={side.seat} side={side} decision={decision} estimate={estimate} />
    </>
  )
}

type Details = { decision: Decision; game: Game; seat: number; estimate?: Estimate }

export function DecisionReceipt(props: Details) {
  const { decision, seat } = props
  const side = decision.sides.find(s => s.seat === seat) ?? decision.sides.find(s => s.seat === decision.buyer)!
  return (
    <Review className="decision-slip" title="Decision receipt" trigger={<>
      <ReceiptText size={20} />
      <span>Decision receipt · {decision.asset.name}
        <small>{outcomes[decision.outcome]} · {signed(side.after.flow - side.before.flow)}/mo since the offer</small>
      </span>
      <ChevronRight size={17} />
    </>}>
      <ReceiptBody {...props} />
    </Review>
  )
}

export function DecisionReport({ report }: { report?: Report }) {
  if (!report || !(report.bought || report.passed || report.sales || report.fees)) return null
  return (
    <details className="archive decision-report">
      <summary>Decision review</summary>
      <small>Property and business deals from the two decks, not special projects.</small>
      <Line label="Bought / passed or declined">{report.bought} / {report.passed}</Line>
      {!!report.bought && <>
        <Line label="Bought with extra bank debt">{report.borrowed}</Line>
        <Line label="Less than a month of bills left">{report.lowReserve}</Line>
        <Line label="Monthly cashflow fell">{report.negative}</Line>
      </>}
      {!!report.fees && <Line label="One-time fees received">{money(report.fees)}</Line>}
      {!!report.sales && <>
        <h4>Sales including shares</h4>
        <Line label="Sold at a loss">{report.losses} of {report.sales}</Line>
        <Line label="Total realised gain or loss">{signed(report.gain)}</Line>
        <small>Sale prices after debt and costs, less what you put in. Excludes monthly payments and referral fees.</small>
      </>}
      <p>{report.negative ? 'When monthly cashflow fell, were you counting on a buyer? How long could you wait?' :
        report.lowReserve ? 'What could you have done with a larger cash reserve?' :
        report.fees ? 'How did the fee affect the other player’s borrowing?' :
        'Which decision would you repeat if the market moved the other way?'}</p>
    </details>
  )
}
