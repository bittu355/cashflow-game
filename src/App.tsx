import { Component, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleDollarSign,
  Globe2,
  House,
  Sailboat,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { createGame, dreams, finances, goal, jobs, money, profileSchema } from './game'
import { propertyFee } from './listings'
import type { Profile } from './game'
import { onlineReady, useSession } from './session'
import type { Session } from './session'
import { Board } from './Board'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/dm-sans'
import './styles.css'

const choices = {
  solo: { label: 'Play solo', icon: UserRound, hint: 'On your own or against a bot' },
  local: { label: 'Pass & play', icon: UsersRound, hint: '2–4 players on this device' },
  online: { label: 'Play online', icon: Globe2, hint: 'Create or join a private room' },
}
type Mode = keyof typeof choices
const modes = Object.keys(choices) as Mode[]

function Setup({ mode, session, back }: { mode: Mode; session: Session; back: () => void }) {
  const [count, setCount] = useState(2)
  const [bot, setBot] = useState(false)
  const [join, setJoin] = useState(false)
  const [code, setCode] = useState('')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [name, setName] = useState('')
  const [job, setJob] = useState(0)
  const [dream, setDream] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const fallback = join ? 'Guest' : `Player ${profiles.length + 1}`
  const current = { name: name.trim() || fallback, job, dream }
  const f = finances(createGame([{ ...current, name: 'Preview' }]).players[0])
  const more = mode === 'local' && profiles.length + 1 < count
  function submit() {
    session.setError('')
    if (!profileSchema.safeParse(current).success)
      return session.setError('Use letters, numbers, spaces, dots, hyphens or apostrophes.')
    if (profiles.some((p) => p.name.toLowerCase() === current.name.toLowerCase()))
      return session.setError('Use different names for each player.')
    if (more) {
      setProfiles([...profiles, current])
      setName('')
      setJob((job + 1) % jobs.length)
      setDream((dream + 1) % dreams.length)
      return
    }
    if (!confirm && (mode === 'online' ? session.ticket : session.hasSave)) return setConfirm(true)
    if (mode === 'online') {
      void session.connect(
        join
          ? { action: 'join', profile: current, code: code.trim().toUpperCase() }
          : { action: 'create', profile: current },
      )
    } else {
      const players = [...profiles, current]
      if (bot) players.push({ name: 'Marina Bot', job, dream })
      session.start(createGame(players, bot))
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
            {[2, 3, 4].map((n) => (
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
        Profession
        <select value={job} onChange={(e) => setJob(+e.target.value)}>
          {jobs.map((j, i) => (
            <option value={i} key={j.name}>
              {j.name}
            </option>
          ))}
        </select>
      </label>
      <div className="numbers">
        {[
          ['Salary', jobs[job].salary],
          ['Expenses', f.expenses],
          ['Payday', f.flow],
          ['Savings', jobs[job].savings],
        ].map(([label, n]) => (
          <div key={label}>
            {label}
            <strong>{money(+n)}</strong>
          </div>
        ))}
      </div>
      <label>
        Your dream <b className="price">{money(dreams[dream].price)}</b>
        <select value={dream} onChange={(e) => setDream(+e.target.value)}>
          {dreams.map((d, i) => (
            <option value={i} key={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      {mode === 'solo' && (
        <button
          type="button"
          role="switch"
          aria-checked={bot}
          className="switch"
          onClick={() => setBot(!bot)}
        >
          <Bot /> Play against Marina <i />
        </button>
      )}
      {confirm && (
        <p role="alert">
          {mode === 'online'
            ? 'Continuing replaces your saved online seat.'
            : 'Starting replaces your saved local game.'}
        </p>
      )}
      {mode === 'online' && !onlineReady ? (
        <p>
          Online rooms need a configured game server in this build. Solo and pass & play work
          offline.
        </p>
      ) : (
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
      )}
    </form>
  )
}

function Waiting({ session }: { session: Session }) {
  const [copied, setCopied] = useState(false)
  const room = session.room
  return (
    <section className="sheet setup">
      <h2>{room ? 'Private room' : 'Reconnecting…'}</h2>
      {room && (
        <>
          <p>Share the code with up to three friends.</p>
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
              {jobs[p.job].name}
            </div>
          ))}
          {room.seat === 0 ? (
            <button
              className="primary"
              disabled={room.profiles.length < 2 || session.busy}
              onClick={() => session.command('start')}
            >
              {room.profiles.length < 2 ? 'Waiting for players…' : 'Start game'}
            </button>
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
    <dialog ref={ref} onClose={close} className="sheet guide">
      <div className="sheet-title">
        <h2>How to play</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <h3>1. Make every payday count</h3>
      <p>
        Roll and move clockwise. On the Rat Race board, every fifth space pays your salary plus
        investment income minus monthly expenses. Passing a payday counts. Tap any space to see what
        it does.
      </p>
      <p>
        Read the story when you land. Tap “See what changed” to check the numbers. Open a deal to
        compare its full price, down payment, debt and monthly income. Buying ends your turn. You
        can also keep your cash.
      </p>
      <h3>2. Escape the Rat Race</h3>
      <p>
        Cover all your expenses with investments alone for two paydays in a row. Salary, bonuses and
        sales do not count. Finish a turn with one month of expenses in cash plus any bank credit
        you still owe. Dropping below income coverage resets the streak.
      </p>
      <p>
        Open Finances to see monthly Income and Expenses, what you own (Assets) and what you owe
        (Liabilities). Loan payments cover interest only. Balances stay the same until repaid.
      </p>
      <h3>3. Choose when to sell</h3>
      <p>
        Sell through Finances on your turn. The market index changes every four rounds and affects
        the full sale price. Deduct the mortgage and {propertyFee}% closing costs on property.
        Market and Buyer spaces can bring a special bid on one investment or homes for sale. Counter
        once: a 50% chance of a better price, otherwise the buyer leaves.
      </p>
      <h3>4. Plan for setbacks</h3>
      <p>
        Life brings bills or windfalls. Family adds $240 a month per child, up to three. Community
        sponsorship rewards your next two paydays. Risk can hit all investments of one type at once.
        Pay for protection or take a 50% chance of losing half their income next payday.
      </p>
      <h3>5. Win in the Harbor Club</h3>
      <p>
        Salary and its tax stop. The new board pays every four spaces. Compare bigger projects and
        earn contract fees for owning different types of investments. Selling below income coverage
        sends you back to the Rat Race.
      </p>
      <p>
        Buy a Club investment, collect two payouts while you own a Club investment and fund your
        dream with your reserve intact. Or add {money(goal)} in monthly investment income after
        mortgage interest compared to when you joined. First to either goal wins.
      </p>
      <h3>Game vs. real life</h3>
      <p>
        Returns are accelerated and the economy is simplified. Risk lasts just one payday. The
        calculator on each card is only an illustration. There are no taxes on investments or
        waiting periods to sell. Reaching the Club is not a test of retirement readiness.
      </p>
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
            {s.ticket && (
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
