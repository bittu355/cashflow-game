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
    help: 'Cash and each investment at its full purchase price, not today’s sale price.',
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
    meaning: 'Left each payday',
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
            <dt>No debts</dt>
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
        <small>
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
  if (change.transition === 'entered')
    return `Your investments now pay the bills. Your salary and salary tax stop. Your regular payday changes by ${signed(change.flow)} in the Harbor Club.`
  if (change.transition === 'returned')
    return `Investment income fell below expenses. Salary and salary tax restart in the Rat Race. Your regular payday changes by ${signed(change.flow)}.`
  const income = Math.abs(total(change.entries.income))
  const costs = Math.abs(total(change.entries.expenses))
  switch (change.action) {
    case 'buy':
      return `Each payday you collect ${money(income)}${costs ? ` and pay ${money(costs)} in interest` : ''}. You keep ${money(change.flow)} more.`
    case 'sell':
      return `You lose ${money(income)} in income${costs ? ` but save ${money(costs)} in interest` : ''}. Your payday drops by ${money(-change.flow)}. ${change.worth < 0 ? 'Loss' : 'Gain'} on sale: ${money(Math.abs(change.worth))}.`
    case 'borrow':
      return `Cash and debt both rose by ${money(change.cash)}. Interest takes ${money(costs)} from each payday.`
    case 'repay':
      return `You used ${money(-change.cash)} to clear debt. You keep ${money(costs)} more each payday.`
    case 'roll':
      return costs
        ? `Childcare adds ${money(costs)} to your monthly bills starting next payday.`
        : 'Only your cash changed. Your regular income and bills stayed the same.'
    case 'give':
      return 'The sponsorship is a one-time cost. The next two bonuses are not regular income.'
    case 'protect':
      return 'You paid once to protect your next payday. Your regular income and expenses stay the same.'
    case 'restructure':
      return 'The bank cleared your credit balance and reset your cash to zero.'
    case 'dream':
      return 'You used cash to fund your dream. Your recurring income stayed the same.'
  }
}

export function EntryPreview({ entries }: { entries: Accounts }) {
  return (
    <details className="entry-preview">
      <summary>What changes on my statements?</summary>
      {pages.map((page) => (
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
          {amount < 0 ? (left === 'assets' ? 'Debts exceed assets' : 'Short each payday') : meaning}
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

export function Worksheet({ player, guide = false }: { player: Player; guide?: boolean }) {
  const [highlight, setHighlight] = useState(true)
  const rows = accounts(player)
  const last = guide ? undefined : player.lastChange
  const delta = highlight ? last?.entries : undefined
  return (
    <div className="worksheet">
      <div className="books">
        {pages.map((page) => (
          <StatementPair key={page.title} page={page} rows={rows} delta={delta} />
        ))}
      </div>
      {last && (
        <>
          <div className="posting" role="status">
            <span>
              <small>Last change · Turn {last.turn}</small>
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
              {explainChange(last)}
            </p>
          )}
        </>
      )}
      {delta && (
        <small className="key-note">Gold marks the last change. Totals already include it.</small>
      )}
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
