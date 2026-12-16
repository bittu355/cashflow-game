import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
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
    help: 'Salary, rent, dividends and business payouts come in every payday. Borrowing is not income: you owe that money back.',
  },
  expenses: {
    name: 'Expenses',
    hint: 'Money going out',
    icon: ArrowUpRight,
    help: 'These are recurring bills. Interest is the cost of borrowing, not a payment toward the loan balance. One-time bills reduce cash instead.',
  },
  assets: {
    name: 'Assets',
    hint: 'What you own',
    icon: Wallet,
    help: 'Cash plus your investments at their full purchase prices. Buying a property trades cash for an asset. The part you borrowed appears under liabilities.',
  },
  liabilities: {
    name: 'Liabilities',
    hint: 'What you owe',
    icon: Landmark,
    help: 'These balances are still owed. Repaying a loan reduces cash and debt equally. Selling a property removes its mortgage and the interest expense.',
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
    meaning: 'What you keep each payday',
  },
  {
    title: 'Balance sheet',
    period: 'Right now',
    left: 'assets',
    right: 'liabilities',
    result: 'Net worth',
    meaning: 'What you own after debts',
  },
] as const

function signed(n: number) {
  return n > 0 ? `+${money(n)}` : money(n)
}

function Column({ side, rows, delta }: { side: Side; rows: Accounts; delta?: Accounts }) {
  const { name, icon: Icon, hint, help } = sides[side]
  const values = rows[side]
  const changed = delta?.[side] ?? {}
  const labels = Object.keys({ ...values, ...changed }).filter(
    (label) => values[label] || changed[label] || label === 'Cash',
  )
  return (
    <section className={`account ${side}`} aria-label={name}>
      <details>
        <summary>
          <Icon size={18} />
          <span>
            {name}
            <small>{hint}</small>
          </span>
          <CircleHelp size={15} />
        </summary>
        <p>{help}</p>
      </details>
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
            <dt>None</dt>
            <dd>{money(0)}</dd>
          </div>
        )}
      </dl>
      <div className="subtotal">
        <span>Total {name.toLowerCase()}</span>
        <b>{money(total(values))}</b>
      </div>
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
          Cash {signed(change.cash)} · {change.flow ? `Payday ${signed(change.flow)}` : 'Same payday'}
        </small>
        <strong>View statement changes</strong>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}

function explainChange(change: StatementChange) {
  const income = Math.abs(total(change.entries.income))
  const costs = Math.abs(total(change.entries.expenses))
  switch (change.action) {
    case 'buy':
      return `Each payday you collect ${money(income)}${costs ? ` and pay ${money(costs)} in interest` : ''}. You keep ${money(change.flow)} more.`
    case 'sell':
      return `You lose ${money(income)} in income${costs ? ` but save ${money(costs)} in interest` : ''}. Your payday drops by ${money(-change.flow)}.`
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
    case 'restructure':
      return 'The bank cleared your credit balance and reset your cash to zero.'
    case 'dream':
      return 'You used cash to fund your dream. Your recurring income stayed the same.'
  }
}

export function EntryPreview({ entries }: { entries: Accounts }) {
  return (
    <details className="entry-preview">
      <summary>Where does this go on my sheets?</summary>
      {pages.map((page) => (
        <div key={page.title}>
          <b>{page.title}</b>
          {[page.left, page.right].map((side) => (
            <div key={side}>
              <strong>{sides[side].name}</strong>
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

export function Worksheet({ player }: { player: Player }) {
  const [highlight, setHighlight] = useState(true)
  const rows = accounts(player)
  const last = player.lastChange
  const delta = highlight ? last?.entries : undefined
  return (
    <div className="worksheet">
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
          {highlight && <p className="change-story">{explainChange(last)}</p>}
        </>
      )}
      <div className="books">
        {pages.map(({ title, period, left, right, result, meaning }) => {
          const plus = total(rows[left])
          const minus = total(rows[right])
          const amount = plus - minus
          const diff = delta ? total(delta[left]) - total(delta[right]) : undefined
          return (
            <article className="book" key={title} id={`book-${left}`}>
              <div className="book-heading">
                <h3>{title}</h3>
                <small>{period}</small>
              </div>
              <div className="spread">
                <Column side={left} rows={rows} delta={delta} />
                <Column side={right} rows={rows} delta={delta} />
              </div>
              <div className="book-result">
                <div>
                  <b>{result}</b>
                  <strong>{money(amount)}</strong>
                </div>
                <small>
                  {money(plus)} − {money(minus)} = {money(amount)}
                </small>
                <p>
                  {amount < 0
                    ? left === 'assets'
                      ? 'Your debts exceed what you own.'
                      : 'Your bills exceed your income.'
                    : meaning}
                  {diff !== undefined && (
                    <em>{diff ? `${signed(diff)} this transaction` : 'No change'}</em>
                  )}
                </p>
              </div>
            </article>
          )
        })}
      </div>
      {delta && (
        <small className="key-note">Gold rows changed. Bold numbers are current balances.</small>
      )}
    </div>
  )
}
