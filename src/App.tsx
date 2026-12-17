import { Component, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleDollarSign,
  Dices,
  Globe2,
  House,
  Sailboat,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { createGame, creditRate, dreams, goal, jobs, loanStep, money, profileSchema, rescueRate, trustRoutes, ventureFee } from './game'
import { portName } from './landing'
import { propertyFee } from './listings'
import type { Profile } from './game'
import type { OpenRoom } from './room'
import { onlineReady, openRooms, useSession } from './session'
import type { Session } from './session'
import { Board } from './Board'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/dm-sans'
import './styles.css'
import './exchange.css'

const choices = {
  solo: { label: 'Play solo', icon: UserRound, hint: 'On your own or against bots' },
  local: { label: 'Pass & play', icon: UsersRound, hint: '2–6 players on this device' },
  online: { label: 'Play online', icon: Globe2, hint: onlineReady ? 'Private and open rooms' : 'Unavailable in this offline build' },
}
type Mode = keyof typeof choices
const modes = Object.keys(choices) as Mode[]

function BotCount({ max, bots, set }: { max: number; bots: number; set: (n: number) => void }) {
  if (!max) return null
  return (
    <label className="bot-count">
      <Bot size={20} /> Bot opponents
      <select value={bots} onChange={(e) => set(+e.target.value)}>
        {Array.from({ length: max + 1 }, (_, i) => (
          <option key={i} value={i}>{i === 0 ? 'None' : i === 1 ? '1 · Marina' : i}</option>
        ))}
      </select>
    </label>
  )
}

function Directory({ choose }: { choose: (code: string) => void }) {
  const [rooms, setRooms] = useState<OpenRoom[]>()
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <div className="directory">
      <button type="button" className="quiet" disabled={loading} onClick={async () => {
        setLoading(true)
        setFailed(false)
        try { setRooms(await openRooms()) }
        catch { setFailed(true) }
        finally { setLoading(false) }
      }}>
        <Globe2 size={18} /> {loading ? 'Checking rooms…' : rooms ? 'Refresh open rooms' : 'Find an open room'}
      </button>
      {failed && <small role="alert">Could not load rooms. Try again or use a code.</small>}
      {rooms?.length === 0 && <small role="status">No open rooms yet. Create one or join with a code.</small>}
      {rooms?.map((room) => (
        <button key={room.code} type="button" onClick={() => choose(room.code)}>
          <b>{room.code}</b> {room.players}/6 {room.lab ? 'Market Lab' : 'Standard'} <ChevronRight size={18} />
        </button>
      ))}
    </div>
  )
}

function Setup({ mode, session, back }: { mode: Mode; session: Session; back: () => void }) {
  const [count, setCount] = useState(2)
  const [bots, setBots] = useState(0)
  const [lab, setLab] = useState(false)
  const [listed, setListed] = useState(false)
  const [join, setJoin] = useState(false)
  const [code, setCode] = useState('')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [name, setName] = useState('')
  const [job, setJob] = useState(-1)
  const [dream, setDream] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const fallback = join ? 'Guest' : `Player ${profiles.length + 1}`
  const current = { name: name.trim() || fallback, job, dream }
  const more = mode === 'local' && profiles.length + 1 < count
  const maxBots = mode === 'solo' ? 5 : 6 - count
  function submit() {
    session.setError('')
    if (!profileSchema.safeParse(current).success)
      return session.setError('Use letters, numbers, spaces, dots, hyphens or apostrophes.')
    if (profiles.some((p) => p.name.toLowerCase() === current.name.toLowerCase()))
      return session.setError('Use different names for each player.')
    if (more) {
      setProfiles([...profiles, current])
      setName('')
      setDream((dream + 1) % dreams.length)
      return
    }
    if (!confirm && (mode === 'online' ? session.ticket : session.hasSave)) return setConfirm(true)
    if (mode === 'online') {
      void session.connect(
        join
          ? { action: 'join', profile: current, code: code.trim().toUpperCase() }
          : { action: 'create', profile: current, listed, lab },
      )
    } else {
      session.start(createGame([...profiles, current], Math.min(maxBots, bots), undefined, lab), true)
    }
  }
  return (
    <form
      className="sheet setup"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="sheet-title">
        <button type="button" className="icon" aria-label="Back" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>{choices[mode].label}</h2>
      </div>
      {mode === 'local' && !profiles.length && (
        <label>
          Players
          <select value={count} onChange={(e) => setCount(+e.target.value)}>
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      {mode === 'online' && (
        <div className="tabs">
          <button type="button" aria-pressed={!join} onClick={() => setJoin(false)}>
            Create room
          </button>
          <button type="button" aria-pressed={join} onClick={() => setJoin(true)}>
            Join room
          </button>
        </div>
      )}
      {join && (
        <>
          <label>
            Room code
            <input
              required
              minLength={8}
              maxLength={8}
              autoCapitalize="characters"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </label>
          <Directory choose={setCode} />
        </>
      )}
      <label>
        {mode === 'local' ? `Player ${profiles.length + 1} of ${count}` : 'Your name'}
        <input
          placeholder={fallback}
          maxLength={16}
          value={name}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Your dream <b className="price">{money(dreams[dream].price)}</b>
        <select value={dream} onChange={(e) => setDream(+e.target.value)}>
          {dreams.map((d, i) => (
            <option value={i} key={d.name}>
              {d.name}
            </option>
          ))}
        </select>
        <small>Fund it at {portName(dream)} in the Harbor Club.</small>
      </label>
      <div className="deal-note">
        <Dices size={24} />
        {job < 0 ? `Your profession is dealt at the start. Each of the ${jobs.length} jobs has its own budget.` : `Practise as a ${jobs[job].name.toLowerCase()} with a ${money(jobs[job].salary)} salary.`}
      </div>
      {mode !== 'online' && !profiles.length && (
        <BotCount max={maxBots} bots={Math.min(bots, maxBots)} set={setBots} />
      )}
      {!join && !profiles.length && (
        <details className="options">
          <summary>Game options{lab ? ' · Market Lab' : ''}{listed ? ' · Open room' : ''}</summary>
          {mode === 'solo' && (
            <label>
              Profession
              <select value={job} onChange={(e) => setJob(+e.target.value)}>
                <option value={-1}>Deal at random</option>
                {jobs.map((j, i) => <option value={i} key={j.name}>{j.name}</option>)}
              </select>
            </label>
          )}
          <button type="button" role="switch" aria-checked={lab} className="switch" onClick={() => setLab(!lab)}>
            Market Lab <i />
          </button>
          <small>Advanced play adds a starter investment, property swaps and contracts on price changes.</small>
          {mode === 'online' && (
            <>
              <button type="button" role="switch" aria-checked={listed} className="switch" onClick={() => setListed(!listed)}>
                List as an open room <i />
              </button>
              <small>When listed, anyone can find the code and join. Use nicknames. Other players can see your statements.</small>
            </>
          )}
        </details>
      )}
      {confirm && (
        <p role="alert">
          {mode === 'online'
            ? 'Continuing replaces your saved online seat.'
            : 'Starting replaces your saved local game.'}
        </p>
      )}
      <button disabled={session.busy} className="primary">
        {session.busy
          ? 'Connecting…'
          : confirm
            ? 'Replace and continue'
            : more
              ? 'Next player'
              : mode === 'online'
                ? join
                  ? 'Join room'
                  : 'Create room'
                : 'Start game'}
        <ChevronRight />
      </button>
    </form>
  )
}

function Waiting({ session }: { session: Session }) {
  const [copied, setCopied] = useState(false)
  const [bots, setBots] = useState(0)
  const room = session.room
  const maxBots = 6 - (room?.profiles.length ?? 0)
  const availableBots = Math.min(bots, maxBots)
  return (
    <section className="sheet setup">
      <h2>{room ? room.listed ? 'Open room' : 'Private room' : 'Reconnecting…'}</h2>
      {room && (
        <>
          <p>{room.lab ? 'Market Lab' : 'Standard game'} · Share the code with up to five friends.</p>
          <button
            className="code"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(room.code)
                setCopied(true)
              } catch {
                session.setError(`Share code ${room.code}`)
              }
            }}
          >
            {room.code} {copied ? <Check /> : <small>Copy</small>}
          </button>
          {room.profiles.map((p, i) => (
            <div className="row" key={p.name}>
              <b>
                {p.name} {room.seat === i && '(you)'}
              </b>
              <small>{portName(p.dream)}</small>
            </div>
          ))}
          {room.seat === 0 ? (
            <>
              <BotCount max={maxBots} bots={availableBots} set={setBots} />
              <button
                className="primary"
                disabled={room.profiles.length + availableBots < 2 || session.busy}
                onClick={() => session.command('start', availableBots)}
              >
                {room.profiles.length + availableBots < 2 ? 'Waiting for players…' : 'Start game'}
              </button>
            </>
          ) : (
            <p>Waiting for the host to start…</p>
          )}
        </>
      )}
      <button className="quiet" onClick={session.home}>
        Back to menu
      </button>
    </section>
  )
}

function Guide({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} onClose={close} className="sheet guide" aria-label="How to play">
      <div className="sheet-title">
        <h2>How to play</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <h3>First, replace your salary</h3>
      <p>Roll to move. Each Payday you pass or land on pays your monthly cashflow: income minus expenses. Tap a space to see what happens there.</p>
      <p>On Deal, choose a small or big deal before you see it. Compare the cash you need with what you keep each month. Buy, offer an eligible deal to a neighbour or pass.</p>
      <p>Make your <b>passive income</b> (rent, interest, dividends and business payouts) higher than all your monthly expenses. Sales and salary do not count. Join the Harbor Club before your next roll.</p>
      <h3>Then win at the harbour</h3>
      <p>Land at the port for your dream and pay for it, or earn another <b>{money(goal)} a month</b> from Club projects. The first player to do either wins.</p>
      <details>
        <summary>Starting money and statements</summary>
        <p>Start with one payday plus savings. Savings are paid only once. In multiplayer the highest opening die goes first. Ties are broken at random.</p>
        <p>Open Finances to see Income and Expenses per month, then Assets (what you own) and Liabilities (what you owe) today. Assets minus liabilities is net worth. Tap Details for the arithmetic.</p>
      </details>
      <details>
        <summary>The exchange and shared offers</summary>
        <p>The exchange opens to every city player in turn, even during someone else’s roll. Buy or sell one order, or pass. Dividends are monthly income. A capital gain is a profit from selling for more than you paid.</p>
        <p>Other investments need a matching buyer, except deposits and emergency sales. Everyone who owns the named investment may respond. Subtract debt and {propertyFee}% property closing costs. Negotiate once at the risk of losing the offer.</p>
        <p>Transfer a deal for a fee only if the recipient buys it. They can make a lower, binding offer. A refusal closes the deal without payment.</p>
      </details>
      <details>
        <summary>Loans and a cash shortfall</summary>
        <p>Leverage means investing with borrowed money. Bank credit costs {creditRate}% a month in {money(loanStep)} steps. A {money(1000)} loan costs {money(creditRate * 10)} every payday until repaid. Other personal debts must be cleared in full.</p>
        <p>If cash goes negative, review a shift, a loan or an emergency sale at {rescueRate}% of the original cash invested. With no investments left, a recovery plan cuts some debts and costs two turns. A failed repeat recovery can end your game.</p>
      </details>
      <details>
        <summary>Household events and charity</summary>
        <p>Spending bills are automatic. Some can go on credit. Family adds childcare for up to three children. Risk can interrupt one payday. A layoff pauses salary and tax, cancels a ferry pass and costs two turns unless you retrain.</p>
        <p>On Community, donate one twelfth of total monthly income to choose one or two dice for two rolls. In the Club, a $28,000 donation gives a permanent choice of one to three dice.</p>
      </details>
      <details>
        <summary>Ports, businesses and dreams</summary>
        <p>The trust takes over your city accounts and pays {trustRoutes} times your investment income after investment loan and bank credit interest. Collect once on entry and at every port you pass. Bank borrowing stops.</p>
        <p>Roll two dice. A project has one owner, identified by a matching flag. Rivals landing there pay the owner up to {money(ventureFee)}. Land on your own site to expand. Setbacks take a share of cash, not your businesses.</p>
        <p>Each port has two dreams. Sponsor someone else’s site for a permanent pass. Their dream is still possible, but the next site costs more.</p>
      </details>
      <details>
        <summary>Optional Market Lab</summary>
        <p>Start with a market investment. At the exchange you can take a contract instead of trading units. Calls gain from rises, puts from falls and straddles from either direction. A short locks collateral and profits from a fall. All settle at the next opening.</p>
        <p>On a property bid, you may reinvest the proceeds in a different listing in one transaction. There is no tax rule attached.</p>
      </details>
      <p><small>These game rates, events and returns are fictional. They are not forecasts or investment advice.</small></p>
      <button className="primary" onClick={close}>
        Got it
      </button>
    </dialog>
  )
}

export function App() {
  const s = useSession()
  const [setup, setSetup] = useState<Mode | null>(null)
  const [guide, setGuide] = useState(false)
  const [sound, setSound] = useState(true)
  const audio = useRef<AudioContext | null>(null)
  function click() {
    if (!sound || !window.AudioContext) return
    const ctx = (audio.current ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume()
    const tone = ctx.createOscillator()
    const gain = ctx.createGain()
    tone.frequency.value = 540
    tone.frequency.exponentialRampToValueAtTime(820, ctx.currentTime + 0.07)
    gain.gain.setValueAtTime(0.035, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1)
    tone.connect(gain).connect(ctx.destination)
    tone.start()
    tone.stop(ctx.currentTime + 0.12)
  }
  const home = () => {
    setSetup(null)
    s.home()
  }
  const playing = !!s.game
  return (
    <main
      className={playing ? 'playing' : 'landing'}
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button')) click()
      }}
    >
      <header>
        {playing && (
          <button className="icon" aria-label="Save and return to menu" onClick={home}>
            <House />
          </button>
        )}
        {playing && <strong className="brand">Capital Bay</strong>}
        <button
          className="icon"
          aria-pressed={sound}
          aria-label="Sound"
          onClick={() => setSound(!sound)}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button className="icon help" aria-label="How to play" onClick={() => setGuide(true)}>
          <BookOpen />
          <span>How to play</span>
        </button>
      </header>
      {s.game ? (
        <Board game={s.game} session={s} home={home} />
      ) : s.mode === 'online' ? (
        <Waiting session={{ ...s, home }} />
      ) : setup ? (
        <Setup mode={setup} session={s} back={home} />
      ) : (
        <div className="menu">
          <div className="title">
            <div className="crest">
              <span />
              <CircleDollarSign />
              <span />
            </div>
            <h1>Capital Bay</h1>
            <p>The game of financial freedom</p>
          </div>
          <div className="modes">
            {s.hasSave && (
              <button className="resume" onClick={() => s.setMode('local')}>
                <Sailboat />
                Resume local game
                <ChevronRight />
              </button>
            )}
            {onlineReady && s.ticket && (
              <button className="resume" onClick={() => s.setMode('online')}>
                <Globe2 />
                Rejoin {s.ticket.code}
                <ChevronRight />
              </button>
            )}
            {modes.map((m) => {
              const { label, hint, icon: Icon } = choices[m]
              return (
                <button
                  key={m}
                  className={`mode ${m}`}
                  disabled={m === 'online' && !onlineReady}
                  onClick={() => {
                    s.setError('')
                    setSetup(m)
                  }}
                >
                  <i>
                    <Icon />
                  </i>
                  <span>
                    {label}
                    <small>{hint}</small>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
          </div>
        </div>
      )}
      {(s.error || s.offline || s.unsaved) && (
        <aside role="alert">
          {s.error ||
            (s.offline
              ? 'Connection lost. Reconnecting…'
              : 'Storage unavailable. Progress may not survive a reload.')}
          {s.error && (
            <button aria-label="Dismiss" onClick={() => s.setError('')}>
              <X />
            </button>
          )}
        </aside>
      )}
      {guide && <Guide close={() => setGuide(false)} />}
    </main>
  )
}

export class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="landing">
        <section className="sheet">
          <h2>Couldn’t open this game</h2>
          <p>Return to the menu to start a new game or try resuming.</p>
          <button className="primary" onClick={() => location.reload()}>
            Reload menu
          </button>
        </section>
      </main>
    ) : (
      this.props.children
    )
  }
}
