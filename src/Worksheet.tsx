import { useId, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Landmark,
  Wallet,
} from 'lucide-react'
import { accounts, money, total } from './game'
import type { Accounts, Player, StatementChange } from './game'
import type { Decision } from './deals'
import './worksheet.css'

const sides = {
  income: {
    name: 'Income',
    hint: 'Money coming in',
    icon: ArrowDownLeft,
    help: 'Salary and investment payments count here. Borrowed cash does not.',
  },
  expenses: {
    name: 'Expenses',
    hint: 'Money going out',
    icon: ArrowUpRight,
    help: 'Monthly bills and loan interest. One-time bills come out of cash instead.',
  },
  assets: {
    name: 'Assets',
    hint: 'What you own',
    icon: Wallet,
    help: 'Cash and investments that can pay you. Your home and car are not listed, because they cost money each month. Prices show what you paid, not what you might get in a sale.',
  },
  liabilities: {
    name: 'Liabilities',
    hint: 'What you owe',
    icon: Landmark,
    help: 'The amount left to repay on each loan. Monthly interest goes under Expenses.',
  },
}

type Side = keyof Accounts
const pages = [
  {
    title: 'Income statement',
    period: 'Every month',
    left: 'income',
    right: 'expenses',
    result: 'Monthly cashflow',
    meaning: 'Left each month',
  },
  {
    title: 'Balance sheet',
    period: 'Right now',
    left: 'assets',
    right: 'liabilities',
    result: 'Net worth',
    meaning: 'Left after debts',
  },
] as const

function signed(n: number) {
  return n > 0 ? `+${money(n)}` : money(n)
}

function Column({ side, rows, delta }: { side: Side; rows: Accounts; delta?: Accounts }) {
  const { name, icon: Icon, hint } = sides[side]
  const values = rows[side]
  const changed = delta?.[side] ?? {}
  const change = total(changed)
  const labels = Object.keys({ ...values, ...changed }).filter(
    (label) => values[label] || changed[label] || label === 'Cash',
  )
  return (
    <section className={`account ${side}`} aria-label={name}>
      <div className="account-title">
        <h4>
          <Icon size={20} aria-hidden="true" />
          {name}
        </h4>
        <small>{hint}</small>
        <div className="account-total">
          <b>{money(total(values))}</b>
          {change !== 0 && <small>{signed(change)}</small>}
        </div>
      </div>
      <dl>
        {labels.map((label) => {
          const amount = values[label] ?? 0
          const difference = changed[label]
          return (
            <div key={label} className={difference ? 'posted' : ''}>
              <dt>{label}</dt>
              <dd>
                <strong>{money(amount)}</strong>
                {!!difference && (
                  <small>
                    {amount === difference && label !== 'Cash'
                      ? 'New'
                      : `Was ${money(amount - difference)}`}
                  </small>
                )}
              </dd>
            </div>
          )
        })}
        {!labels.length && (
          <div>
            <dt>{side === 'liabilities' ? 'No debts' : side === 'expenses' ? 'No monthly bills' : 'None'}</dt>
            <dd>{money(0)}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

export function ChangeLink({ change, show }: { change: StatementChange; show: () => void }) {
  return (
    <button className="change-link" onClick={show}>
      <BookOpen size={22} />
      <span>
        <b>{change.title}</b>
        {change.closing && change.action === 'buy' && <small>{change.closing}</small>}
        <small>
          {change.action === 'buy' && 'Purchase only: '}
          Cash {signed(change.cash)} ·{' '}
          {change.flow ? `Payday ${signed(change.flow)}` : 'Same payday'}
        </small>
        <strong>View statement changes</strong>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}

function explainChange(change: StatementChange) {
  if (change.transition === 'quit')
    return `Your salary and payroll tax are gone. Everything you own and everything you owe is still here. Tax on profits is new. Monthly cashflow changed by ${signed(change.flow)}.`
  if (change.transition === 'returned')
    return `Your salary and payroll tax are back. Monthly cashflow changed by ${signed(change.flow)}.`
  const income = total(change.entries.income)
  const tax = change.entries.expenses.Taxes ?? 0
  const interest = total(change.entries.expenses) - tax
  const monthly = `Monthly income ${signed(income)}.${interest ? ` Interest ${signed(interest)}.` : ''}${tax ? ` Tax ${signed(tax)}.` : ''} Monthly cashflow changes by ${signed(change.flow)}.`
  const costs = Math.abs(total(change.entries.expenses))
  switch (change.action) {
    case 'buy':
      if (!income && !costs) return 'This transaction adds no regular income today.'
      return monthly
    case 'sell':
      return `${monthly} ${change.worth < 0 ? 'Loss' : 'Gain'} on sale: ${money(Math.abs(change.worth))}.`
    case 'borrow':
      return `Cash and debt both rose by ${money(change.cash)}. Interest takes ${money(costs)} from each payday.`
    case 'repay':
      return `You used ${money(-change.cash)} to reduce debt. You keep ${money(costs)} more each payday.`
    case 'finance':
      return `The cash payment was reversed. You now owe ${money(change.cash)} more and pay an extra ${money(costs)} each month.`
    case 'trade':
      return `Trading changes cash by ${signed(change.cash)}. Your monthly dividends change by ${signed(income)}.${tax ? ` Tax changes by ${signed(tax)}. Monthly cashflow changes by ${signed(change.flow)}.` : ''}`
    case 'contract':
      return 'The contract now counts as an asset. It settles at the next share card, not on payday.'
    case 'swap':
      return `The first loan closed and a new investment replaced the old one. Monthly cashflow changes by ${signed(change.flow)}.`
    case 'refer':
      return 'The referral fee is a one-time payment. You do not receive income from the investment.'
    case 'roll':
    case 'draw':
      return change.entries.expenses.Childcare
        ? `Childcare adds ${money(change.entries.expenses.Childcare)} to your monthly bills starting next payday.`
        : `Cash changed by ${signed(change.cash)}. ${change.flow ? `Monthly cashflow changed by ${signed(change.flow)}.` : 'Your monthly cashflow stayed the same.'}`
    case 'give':
      return 'You paid once for a choice of dice. The donation is not a monthly bill.'
    case 'protect':
      return 'You paid once to protect your next payday. Your regular income and expenses stay the same.'
    case 'restructure':
      return 'The bank wrote off the unpaid balance and half of your bank, vehicle, card, store and consumer debts. The home mortgage and student loan remain.'
    case 'dream':
      return `You paid ${money(-change.cash)} towards your dream.${change.flow ? ` Keeping it going costs ${money(-change.flow)} a month.` : ' Your monthly income and bills stayed the same.'}`
    case 'agree':
      return change.cash ? 'You paid once. Your monthly income and bills stayed the same.' : `Your bills rose by ${money(-change.flow)} a month.`
    case 'run':
    case 'hire':
      return `The manager’s pay changed the profit of that business. Monthly cashflow changed by ${signed(change.flow)} after tax.`
  }
}

export function BookPractice({ entries }: { entries: Accounts }) {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<Side>()
  const order: Side[] = ['liabilities', 'expenses', 'income', 'assets']
  const items = order.flatMap(side => Object.entries(entries[side]).map(([label, value]) => ({ side, label, value })))
  const item = items[index]
  if (!item) return null
  const section = sides[item.side]
  return (
    <details className="book-practice">
      <summary>Check the books</summary>
      <small>Optional practice. Your real accounts are already up to date.</small>
      <div className="practice-entry" aria-live="polite">
        <small>Entry {index + 1} of {items.length}</small>
        <div className="entry-line"><b>{item.label}</b><b>{signed(item.value)}</b></div>
      </div>
      <fieldset>
        <legend>Where does this change belong?</legend>
        <div className="book-choices">
          {(Object.keys(sides) as Side[]).map(side =>
            <button className="quiet" key={side} aria-pressed={answer === side}
              onClick={() => setAnswer(side)}>{sides[side].name}</button>)}
        </div>
      </fieldset>
      {answer && <>
        <div className="book-feedback" role="status">
          <b>{answer === item.side ? 'That matches.' : `You chose ${sides[answer].name}.`} Posted to {section.name}.</b>
          <p>{section.help}</p>
          <div className="entry-line"><span>{item.label}</span><strong>{signed(item.value)}</strong></div>
        </div>
        {items.length > 1 && <button className="explain" onClick={() => {
          setAnswer(undefined)
          setIndex((index + 1) % items.length)
        }}>{index === items.length - 1 ? 'Start again' : 'Next entry'} <ChevronRight size={16} /></button>}
      </>}
    </details>
  )
}

export function EntryPreview({ entries, posted = false }: { entries: Accounts; posted?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="entry-preview" onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>{posted ? 'Posted statement entries' : 'What changes on my statements?'}</summary>
      {open && pages.map((page) => (
        <div key={page.title}>
          <b>{page.title}</b>
          {[page.left, page.right].map((side) => (
            <div key={side}>
              <strong>{sides[side].name}</strong> · {sides[side].hint}
              {Object.entries(entries[side]).map(([label, value]) => (
                <div className="entry-line" key={label}>
                  <span>{label}</span>
                  <b>{signed(value)}</b>
                </div>
              ))}
              {!Object.keys(entries[side]).length && <small>No change</small>}
            </div>
          ))}
        </div>
      ))}
    </details>
  )
}

function StatementPair({
  page,
  rows,
  delta,
}: {
  page: (typeof pages)[number]
  rows: Accounts
  delta?: Accounts
}) {
  const { title, period, left, right, result, meaning } = page
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  const plus = total(rows[left])
  const minus = total(rows[right])
  const amount = plus - minus
  const diff = delta ? total(delta[left]) - total(delta[right]) : undefined
  return (
    <article className="book" data-expanded={expanded} aria-label={title}>
      <div className="book-heading">
        <h3>{title}</h3>
        <small>{period}</small>
        <button
          aria-controls={id}
          aria-expanded={expanded}
          aria-label={`${expanded ? 'Hide' : 'Show'} ${sides[left].name.toLowerCase()} and ${sides[right].name.toLowerCase()}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Hide' : 'Details'} <ChevronDown size={17} />
        </button>
      </div>
      <div className="spread" id={id}>
        <Column side={left} rows={rows} delta={delta} />
        <Column side={right} rows={rows} delta={delta} />
      </div>
      <div className="book-result">
        <div>
          <b>{result}</b>
          <strong>{money(amount)}</strong>
        </div>
        <small>
          {amount < 0 ? (left === 'assets' ? 'Debts exceed assets' : 'Short each month') : meaning}
          {diff !== undefined && <em>{diff ? `${signed(diff)} change` : 'No change'}</em>}
        </small>
      </div>
      <div className="book-math">
        <b>
          {sides[left].name} − {sides[right].name.toLowerCase()} = {result.toLowerCase()}
        </b>
        <span>
          {money(plus)} − {money(minus)} = {money(amount)}
        </span>
      </div>
    </article>
  )
}

export function Worksheet({ player, guide = false, decision }: {
  player: Player; guide?: boolean; decision?: Decision['sides'][number]
}) {
  const [highlight, setHighlight] = useState(true)
  const [lastOnly, setLastOnly] = useState(false)
  const rows = accounts(player)
  const last = guide ? undefined : player.lastChange
  const multiple = decision && last && (decision.after.flow - decision.before.flow !== last.flow ||
    decision.after.cash - decision.before.cash !== last.cash)
  const together = multiple && !lastOnly
  const delta = highlight ? together ? decision.entries : last?.entries : undefined
  return (
    <div className="worksheet">
      {player.freeAt !== null && <small className="outside-note">No salary out here. These are monthly figures, and the money arrives twelve months at a time.</small>}
      {multiple && <div className="tabs posting-period" role="group" aria-label="Compare changes">
        <button aria-pressed={together} onClick={() => setLastOnly(false)}>Whole decision</button>
        <button aria-pressed={lastOnly} onClick={() => setLastOnly(true)}>Last move only</button>
      </div>}
      <div className="books">
        {pages.map((page) => (
          <StatementPair key={page.title} page={page} rows={rows} delta={delta} />
        ))}
      </div>
      {last && (
        <>
          <div className="posting" role="status">
            <span>
              <small>{together ? 'Since the offer' : 'Last change'} · Turn {last.turn}</small>
              <b>{last.title}</b>
            </span>
            <button role="switch" aria-checked={highlight} onClick={() => setHighlight(!highlight)}>
              Highlights
              <i />
            </button>
          </div>
          {highlight && (
            <p className="change-story">
              {last.closing && `${last.closing} `}
              {together
                ? `Monthly cashflow changed by ${signed(decision.after.flow - decision.before.flow)} since the offer. The last move alone changed it by ${signed(last.flow)}. Both views use the same balances.`
                : explainChange(last)}
            </p>
          )}
        </>
      )}
      {delta && (
        <small className="key-note">Gold marks {together ? 'the combined changes' : 'the last change'}. Totals already include it.</small>
      )}
      {delta && <BookPractice key={`${last?.turn}-${last?.action}-${together}`} entries={delta} />}
      {guide && (
        <dl className="account-help">
          {Object.values(sides).map((side) => (
            <div key={side.name}>
              <dt>{side.name}</dt>
              <dd>{side.help}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
