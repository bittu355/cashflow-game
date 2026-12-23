import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Bot,
  ChevronRight,
  CircleDollarSign,
  Dices,
  Globe2,
  House,
  Sailboat,
  SlidersHorizontal,
  Ticket,
  Trophy,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { buyout, clubGift, createGame, creditRate, dreams, goal, jobs, loanStep, money, profileSchema, rescueRate } from './game'
import { portName } from './landing'
import { propertyFee } from './listings'
import type { Profile } from './game'
import { roomCode, tableNames, type OpenRoom } from './room'
import { onlineReady, openRooms, paces, useSession } from './session'
import type { Session } from './session'
import { sound } from './audio'
import type { Cue } from './audio'
import { Invite } from './Invite'
import { reportCrash } from './crash'
import { LeaveTable } from './LeaveTable'
import { Review } from './Review'
import TableChat, { ChatButton } from './TableChat'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/dm-sans'
import './styles.css'
import './exchange.css'
import './playbook.css'

const Board = lazy(() => import('./Board'))
const PracticeTable = lazy(() => import('./PracticeTable'))

const choices = {
  solo: { label: 'Play solo', icon: UserRound, hint: 'On your own or against bots' },
  local: { label: 'Pass & play', icon: UsersRound, hint: '2–6 players on this device' },
  online: { label: 'Play online', icon: Globe2, hint: onlineReady ? 'Private and open rooms' : 'Unavailable in this offline build' },
}
type Mode = keyof typeof choices
const modes = Object.keys(choices) as Mode[]

// The sound a button makes by itself. Dice and game moves bring their own.
function pressed(button: HTMLButtonElement): Cue | undefined {
  if (button.matches('.roll, .die, .ferry-dice button')) return
  if (button.getAttribute('aria-haspopup') === 'dialog') return 'open'
  if (button.closest('.guide, .review-head') || button.matches('.review-foot .quiet')) return 'close'
  if (button.closest('nav, .tabs')) return 'tab'
  if (button.getAttribute('role') === 'switch') return 'toggle'
  return 'tap'
}

function invitation() {
  const code = new URLSearchParams(location.hash.slice(1)).get('join')?.toUpperCase()
  return onlineReady && code && roomCode.test(code) ? { mode: 'online' as const, code } : null
}

function clearInvite() {
  if (invitation()) history.replaceState(history.state, '', location.pathname + location.search)
}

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

function Setup({ mode, session, back, initialCode = '' }: {
  mode: Mode; session: Session; back: () => void; initialCode?: string
}) {
  const [count, setCount] = useState(2)
  const [bots, setBots] = useState(0)
  const [lab, setLab] = useState(false)
  const [listed, setListed] = useState(false)
  const [join, setJoin] = useState(!!initialCode)
  const [code, setCode] = useState(initialCode)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [name, setName] = useState('')
  const [job, setJob] = useState(-1)
  const [dream, setDream] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const rejoin = join && session.ticket?.code === code
  const fallback = join ? 'Guest' : `Player ${profiles.length + 1}`
  const current = { name: name.trim() || fallback, job, dream }
  const more = mode === 'local' && profiles.length + 1 < count
  const maxBots = mode === 'solo' ? 5 : 6 - count
  function chooseRoom(next: string) {
    setConfirm(false)
    session.setError('')
    setCode(next.toUpperCase())
  }
  function submit() {
    session.setError('')
    if (rejoin) return session.setMode('online')
    if (join && !roomCode.test(code)) return session.setError('Enter the eight letters or numbers in the room code.')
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
          ? { action: 'join', profile: current, code }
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
          <button type="button" aria-pressed={!join} onClick={() => { setConfirm(false); setJoin(false) }}>
            Create room
          </button>
          <button type="button" aria-pressed={join} onClick={() => { setConfirm(false); setJoin(true) }}>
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
              aria-describedby={code.startsWith('1') ? 'live-code-note' : undefined}
              autoComplete="off"
              spellCheck={false}
              value={code}
              onChange={(e) => chooseRoom(e.target.value)}
            />
          </label>
          {code.startsWith('1') && <small id="live-code-note">Live codes start with the number 1.</small>}
          {!initialCode && <Directory choose={chooseRoom} />}
        </>
      )}
      {rejoin ? (
        <>
          <p>This device already has a seat in this room.</p>
          <button className="primary" disabled={session.busy}>Rejoin {code}<ChevronRight /></button>
        </>
      ) : <>
      <label>
        {mode === 'local' ? `Player ${profiles.length + 1} of ${count}` : 'Your name'}
        <input
          placeholder={fallback}
          list={mode === 'online' ? 'table-names' : undefined}
          maxLength={16}
          value={name}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
        {mode === 'online' && <datalist id="table-names">{tableNames.map(alias => <option key={alias} value={alias} />)}</datalist>}
      </label>
      {mode === 'online' && <small>Choose a nickname, not your real name. Live tables use the suggested names or assign a harbour animal.</small>}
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
            ? `Continuing replaces your saved seat in ${session.ticket?.code}.`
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
      </>}
    </form>
  )
}

function Waiting({ session }: { session: Session }) {
  const [bots, setBots] = useState(0)
  useEffect(() => { window.scrollTo(0, 0) }, [])
  const room = session.room
  const count = room?.profiles.length ?? 0
  const seated = useRef(count)
  useEffect(() => {
    if (seated.current && count > seated.current) sound.cue('join')
    seated.current = count
  }, [count])
  const maxBots = 6 - (room?.profiles.length ?? 0)
  const availableBots = Math.min(bots, maxBots)
  return (
    <section className={room ? 'sheet setup lobby' : 'sheet setup'}>
      {!room && <h2>Reconnecting…</h2>}
      {room && (
        <>
          <div className="lobby-title">
            <h2>{room.listed ? 'Open room' : 'Private room'}</h2>
            <small>{room.lab ? 'Market Lab' : 'Standard game'}</small>
          </div>
          {maxBots > 0 ? <Invite room={room} /> : <p>Room full · {room.code}</p>}
          <div className="lobby-players" aria-live="polite">
            <div className="lobby-heading">
              <b>Players ({room.profiles.length}/6)</b>
              {session.chat && <ChatButton feed={session.chat} />}
            </div>
            {room.profiles.map((p, i) => (
              <div className="lobby-player" key={p.name}>
                <b>{p.name} {room.seat === i && '(you)'}</b>
                <small>{i === 0 && 'Host · '}{portName(p.dream)}</small>
              </div>
            ))}
          </div>
          {!room.live && <small>This table uses standard updates. Chat is available on live tables.</small>}
          {room.seat === 0 || room.idle ? (
            <>
              {room.seat !== 0 && <p>{room.profiles[0].name} has not started yet. You can start for the table.</p>}
              <BotCount max={maxBots} bots={availableBots} set={setBots} />
              <button
                className="primary"
                disabled={room.profiles.length + availableBots < 2 || session.busy || session.offline}
                onClick={() => session.command('start', availableBots)}
              >
                {room.profiles.length + availableBots < 2 ? 'Waiting for players…' : 'Start game'}
              </button>
            </>
          ) : (
            <p>Waiting for {room.profiles[0].name} to start…</p>
          )}
          <LeaveTable session={session} />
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
      <p>Roll one die to move. Each Payday you pass or land on pays your monthly cashflow: income minus expenses. Tap a space to see what happens there.</p>
      <p>Every second space is a Deal. Choose a local deal ({money(5000)} or less) or a major deal ({money(6000)} or more down) before you see it. Compare the cash you need with what you keep each month. Buy, offer an eligible deal to a neighbour or pass.</p>
      <details>
        <summary>Work it out</summary>
        <p>Try the Practice table from the menu to start with a specific deal. You can also play short stories there. Neither replaces your saved game.</p>
        <p>Turn on Work it out in Game settings to try a property or business deal before seeing the calculation. Check your numbers or choose Show me how. Your working stays on this device and never changes your accounts.</p>
        <p>The loan attached to an investment is separate from the bank credit you take to pay for it. Borrow is a real move. If you pass or a counteroffer fails, you still owe the bank.</p>
        <p>Open a decision receipt in History to check both loans together or practise placing an entry. Rates here are per game month.</p>
      </details>
      <p>Make your <b>passive income</b> (rent, interest, dividends and business payouts) higher than all your monthly expenses. Sales and salary do not count. Join the Harbor Club before your next roll.</p>
      <h3>Then win at the harbour</h3>
      <p>Land at the port for your dream and pay for it, or earn another <b>{money(goal)} a month</b> from Club projects. The first player to do either wins.</p>
      <details>
        <summary>Playing with friends</summary>
        <p>Before the host starts, scan the room QR code or open the invite link. Choose your name and dream, then tap Join room. To return, use Rejoin in the same app or browser.</p>
        <p>Tap Players to compare both boards and open a statement. A gold dot on Board means you need to act. Tap the gold turn button to go back without losing your decision.</p>
        <p>After a game, tap any player to review their final statements. Last local result stays on the menu until you start another local game.</p>
      </details>
      <details>
        <summary>Sound effects</summary>
        <p>Every roll, landing, deal, bill, sale and win has its own sound. Other players’ moves are quieter than yours, and a chime tells you when it is your turn.</p>
        <p>Tap the speaker at the top to turn sound off or on. Your choice is remembered on this device. On an iPhone, sound follows the ring/silent switch.</p>
      </details>
      <details>
        <summary>Starting money and statements</summary>
        <p>Start with one payday plus savings. Savings are paid only once. In multiplayer the highest opening die goes first. Ties are broken at random.</p>
        <p>Open Finances to see Income and Expenses per month, then Assets (what you own) and Liabilities (what you owe) today. Assets are cash and investments. Your home and car are not assets, because they pay you nothing, but their loans are liabilities. Assets minus liabilities is net worth, so most players start below zero. Tap Details for the arithmetic.</p>
      </details>
      <details>
        <summary>Share cards and the Market</summary>
        <p>There are 56 local deals, 42 major deals, 42 Market cards and 42 Spending cards. Several deals share a name but differ in price, loan and income, so compare each one.</p>
        <p>Two in five local deals are share cards. Each names one of five stocks and funds, or gold, at one price. Only the player who drew the card can buy, as many units as they can afford. Everyone in the city who owns units can sell at that price. Dividends are monthly income. A capital gain is a profit from selling for more than you paid.</p>
        <p>Other investments sell only when a Market card brings a buyer, except deposits and sales to cover a shortfall. Some buyers want homes, small blocks, apartments, commercial property, businesses or land, and pay more for them. If nobody owns that kind, they pay less for something else. Everyone who owns the named investment may respond. Subtract debt and {propertyFee}% property closing costs. Negotiate once at the risk of losing the offer. Market cards can also bring repairs, put one payday at risk or lift the income of every business.</p>
        <p>Transfer a deal for a fee only if the recipient buys it. They can make a lower, binding offer. A refusal closes the deal without payment.</p>
      </details>
      <details>
        <summary>Loans and bankruptcy</summary>
        <p>Leverage means investing with borrowed money. Bank credit costs {creditRate}% a month in {money(loanStep)} steps. A {money(1000)} loan costs {money(creditRate * 10)} every payday until repaid. Other personal debts must be cleared in full.</p>
        <p>If cash goes negative, borrow or sell investments to the bank for {rescueRate}% of the cash you put in. With nothing left to sell, declare bankruptcy. The bank writes off the unpaid balance and half of your bank, vehicle, card, store and consumer debts, and you miss three turns. If your monthly cashflow is still not positive, you are out of the game.</p>
      </details>
      <details>
        <summary>Bills, children, layoffs and giving</summary>
        <p>Spending bills are automatic. Some can go on credit. New arrival adds childcare for up to three children. On Laid off, pay one month of total expenses and miss two turns. It also ends a ferry pass.</p>
        <p>On Community, give 10% of total monthly income to choose one or two dice for your next three rolls. In the Club, a {money(clubGift)} gift gives a permanent choice of one to three dice.</p>
      </details>
      <details>
        <summary>Ports, businesses and dreams</summary>
        <p>The trust takes over your city accounts and pays {buyout} times your investment income after investment loan and bank credit interest. Collect once on entry and at every port you pass. Bank borrowing stops.</p>
        <p>Roll two dice. Each business is sold once. A matching flag shows its owner, and nobody else can buy it. A tax review or a court claim takes half your cash and a separation takes all of it. Your businesses stay.</p>
        <p>Each port has two dreams. When a rival lands at the port of your dream, their marker adds its original price to what you must pay. Each rival counts once.</p>
      </details>
      <details>
        <summary>Optional Market Lab</summary>
        <p>Start with a market investment. When you draw a share card you can take a contract instead of trading units. Calls gain from rises, puts from falls and straddles from either direction. A short locks collateral and profits from a fall. All settle at the next share card.</p>
        <p>On a property bid, you may reinvest the proceeds in a different listing in one transaction. There is no tax rule attached.</p>
      </details>
      <p><small>These game rates, events and returns are fictional. They are not forecasts or investment advice.</small></p>
      <button className="primary" onClick={close}>
        Got it
      </button>
    </dialog>
  )
}

function Preferences({ session, loud }: { session: Session; loud: boolean }) {
  const [options, setOptions] = useState({ ...sound.settings })
  function change<K extends keyof typeof options>(key: K, value: typeof options[K]) {
    sound.configure(key, value)
    setOptions({ ...sound.settings })
  }
  return (
    <Review className="icon" title="Game settings" trigger={<SlidersHorizontal aria-label="Game settings" />}>
      <div className="preferences">
        <button className="switch" role="switch" aria-checked={session.workItOut}
          onClick={() => session.setWorkItOut(!session.workItOut)}>
          Work it out{session.sharedSeat && ` · ${session.sharedSeat}`} <i />
        </button>
        <small>Try the numbers first on property and business deals. Skip any time with Show me how. {session.sharedSeat ? 'Just for this seat.' : 'Only on this device.'}</small>
        <label>Volume · {options.level}%
          <input type="range" min="0" max="100" step="5" value={options.level} aria-label="Volume"
            onChange={e => change('level', +e.target.value)} onPointerUp={() => sound.cue('toggle')} />
        </label>
        {!loud && <small>The speaker is muted. Turn it back on to hear effects and music.</small>}
        <button className="switch" role="switch" aria-checked={options.music}
          onClick={() => change('music', !options.music)}>Harbour music <i /></button>
        {typeof navigator.vibrate === 'function' &&
          <button className="switch" role="switch" aria-checked={options.vibration}
            onClick={() => { if (!options.vibration) navigator.vibrate(28); change('vibration', !options.vibration) }}>
            Vibrate on moves <i />
          </button>}
        <label>Local bot pace
          <select value={session.pace} onChange={e => session.setPace(e.target.value as Session['pace'])}>
            {Object.keys(paces).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <small>Slower bots give you more time to read each card. Online bots play on the server.</small>
      </div>
    </Review>
  )
}

export function App() {
  const [setup, setSetup] = useState<{ mode: Mode; code?: string } | null>(invitation)
  // The form that opened the room is still set, so clear it or leaving would reopen it.
  const s = useSession(useCallback(() => setSetup(null), []))
  const [guide, setGuide] = useState(false)
  const [loud, setLoud] = useState(sound.on)
  useEffect(() => {
    if (s.mode !== 'home') {
      clearInvite()
      return
    }
    const changed = () => setSetup(invitation())
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [s.mode])
  const failed = !!s.error || s.offline
  useEffect(() => {
    if (failed) sound.cue('error')
  }, [failed])
  const home = () => {
    clearInvite()
    setSetup(null)
    s.home()
  }
  const playing = !!s.game
  const practising = s.mode === 'practice'
  return (
    <main
      className={playing ? 'playing' : 'landing'}
      onPointerDownCapture={sound.unlock}
      onKeyDownCapture={sound.unlock}
      onClickCapture={(e) => {
        // Some phones only allow sound once a tap has finished.
        sound.unlock()
        const button = (e.target as Element).closest('button')
        const cue = button && !button.disabled && pressed(button)
        if (cue) sound.cue(cue)
      }}
    >
      <header>
        {playing && (
          <button className="icon" aria-label={practising ? 'Back to practice' : 'Save and return to menu'}
            onClick={practising ? () => s.rehearse() : home}>
            {practising ? <ArrowLeft /> : <House />}
          </button>
        )}
        {(playing || practising || setup || s.mode === 'online') && (
          <strong className={playing ? 'brand' : 'brand unseen'} role="heading" aria-level={1}>
            {practising && playing ? 'Practice' : 'Capital Bay'}
          </strong>
        )}
        <button
          className="icon"
          aria-pressed={loud}
          aria-label="Sound effects"
          onClick={() => {
            sound.set(!loud)
            setLoud(!loud)
            sound.unlock()
            sound.cue('toggle', true)
          }}
        >
          {loud ? <Volume2 /> : <VolumeX />}
        </button>
        <Preferences session={s} loud={loud} />
        <button className="icon help" aria-label="How to play" aria-haspopup="dialog" onClick={() => setGuide(true)}>
          <BookOpen />
          <span>How to play</span>
        </button>
      </header>
      {s.game || practising ? (
        <Suspense fallback={<p className="sheet" role="status">{s.game ? 'Opening the board...' : 'Opening the practice table...'}</p>}>
          {s.game ? <Board game={s.game} session={s} home={home} /> : <PracticeTable home={home} rehearse={s.rehearse} />}
        </Suspense>
      ) : s.mode === 'online' ? (
        <Waiting session={{ ...s, home }} />
      ) : setup ? (
        <Setup key={setup.code ?? setup.mode} mode={setup.mode} initialCode={setup.code} session={s} back={home} />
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
            {(s.hasSave || s.hasResult) && (
              <button className="resume" onClick={() => s.setMode('local')}>
                {s.hasSave ? <><Sailboat /> Resume local game</> : <><Trophy /> Last local result</>}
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
                    setSetup({ mode: m })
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
            <button className="practice-link" onClick={() => s.rehearse()}>
              <Ticket size={22} /> Practice table <ChevronRight size={18} />
            </button>
            <a className="privacy-link" href="/privacy.html">Privacy</a>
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
      {s.chat && s.room && <TableChat feed={s.chat} room={s.room} connected={s.connected} />}
    </main>
  )
}

export class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    reportCrash(error)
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
