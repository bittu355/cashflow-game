import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft, BookOpen, Bot, ChevronRight, Globe2, House, SlidersHorizontal, X,
} from 'lucide-react'
import {
  createGame, creditRate, dreams, headStart, jobs, loanStep, money, profileSchema, rescueRate, taxRate,
} from './game'
import type { Profile } from './game'
import { DreamArt, Logo, Piece } from './Art'
import { propertyFee } from './listings'
import { coinOf, coins, roomCode, tableNames, type OpenRoom } from './room'
import { onlineReady, openRooms, paces, useSession } from './session'
import type { Session } from './session'
import { sound } from './audio'
import type { Cue } from './audio'
import { Invite } from './Invite'
import { reportCrash } from './crash'
import { LeaveTable } from './LeaveTable'
import { Review } from './Review'
import TableChat, { ChatButton } from './TableChat'
import './styles.css'

const Board = lazy(() => import('./Board'))
const PracticeTable = lazy(() => import('./PracticeTable'))

const choices = {
  solo: { label: 'Play solo', hint: 'On your own or against bots' },
  local: { label: 'Pass & play', hint: '2 to 6 on this device' },
  online: { label: 'Play online', hint: onlineReady ? 'Private and open tables' : 'Unavailable in this offline build' },
}
type Mode = keyof typeof choices
const modes = Object.keys(choices) as Mode[]

// Typical decisions in a whole game for one to six seats, from simulated games. People take 10 to 20 seconds each.
const lengths = { quick: [58, 101, 141, 175, 209, 249], full: [165, 281, 393, 470, 592, 700] }
function minutes(kind: keyof typeof lengths, seats: number) {
  const [low, high] = [10, 20].map((seconds) => Math.max(1, Math.round(lengths[kind][seats - 1] * seconds / 300)) * 5)
  return high >= 100 ? `About ${Math.max(1, Math.round(low / 60))} to ${Math.round(high / 60)} hours` : `About ${low} to ${high} minutes`
}

// The sound a button makes by itself. Dice and game moves bring their own.
function pressed(button: HTMLButtonElement): Cue | undefined {
  if (button.matches('.roll, .die, .dice-choice button, .pill.stay')) return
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
          <option key={i} value={i}>{i === 0 ? 'None' : i === 1 ? '1 · Mona' : i}</option>
        ))}
      </select>
    </label>
  )
}

function Directory({ choose }: { choose: (code: string, quick: boolean) => void }) {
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
        <button key={room.code} type="button" onClick={() => choose(room.code, room.quick)}>
          <b>{room.code}</b> {room.players}/6 · {room.quick ? 'Quick' : 'Full'}{room.lab && ' · Market Lab'} <ChevronRight size={18} />
        </button>
      ))}
    </div>
  )
}

function DreamPicker({ dream, set, quick }: { dream: number; set: (index: number) => void; quick?: boolean }) {
  const { name, why, price, monthly } = dreams[dream]
  return (
    <fieldset className="dreams">
      <legend>What would you do with a free life?</legend>
      <DreamArt key={dream} dream={dream} />
      <h3>{name}</h3>
      <p>{why}</p>
      <p className="dream-price">{quick === undefined
        ? `Quick ${money(price / 2)} · Full ${money(price)}`
        : `${money(price / (quick ? 2 : 1))} to make it happen`}, then {money(monthly)} a month</p>
      <div className="dream-rail">
        {dreams.map((d, i) => (
          <label key={d.id}>
            <input type="radio" name="dream" value={i} checked={i === dream} onChange={() => set(i)} aria-label={d.name} />
            <DreamArt dream={i} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function CoinPicker({ coin, set, taken }: { coin: number; set: (coin: number) => void; taken: number[] }) {
  return (
    <fieldset className="coins">
      <legend>Choose a token</legend>
      {coins.map((name, i) => (
        <label key={name}>
          <input type="radio" name="coin" value={i} checked={i === coin} disabled={taken.includes(i)} onChange={() => set(i)}
            aria-label={`${name[0].toUpperCase()}${name.slice(1)}${taken.includes(i) ? ', taken' : ''}`} />
          <img src={`/icons/${name}.webp`} alt="" />
        </label>
      ))}
    </fieldset>
  )
}

function Setup({ mode, session, back, initialCode = '' }: {
  mode: Mode; session: Session; back: () => void; initialCode?: string
}) {
  const [count, setCount] = useState(2)
  const [bots, setBots] = useState(0)
  const [lab, setLab] = useState(false)
  const [quick, setQuick] = useState(true)
  const [listed, setListed] = useState(false)
  const [join, setJoin] = useState(!!initialCode)
  const [code, setCode] = useState(initialCode)
  const [roomQuick, setRoomQuick] = useState<boolean>()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [name, setName] = useState('')
  const [job, setJob] = useState(-1)
  const [dream, setDream] = useState(() => Math.floor(Math.random() * dreams.length))
  const [wanted, setWanted] = useState(() => mode === 'online' ? Math.floor(Math.random() * coins.length) : 0)
  const [confirm, setConfirm] = useState(false)
  const taken = profiles.map((p) => p.token!)
  const coin = taken.includes(wanted) ? coins.findIndex((_, i) => !taken.includes(i)) : wanted
  const rejoin = join && session.ticket?.code === code
  const fallback = join ? 'Guest' : `Player ${profiles.length + 1}`
  const current = { name: name.trim() || fallback, job, dream, token: coin }
  const more = mode === 'local' && profiles.length + 1 < count
  const maxBots = mode === 'solo' ? 5 : 6 - count
  function chooseRoom(next: string, quickGame?: boolean) {
    setRoomQuick(quickGame)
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
          : { action: 'create', profile: current, listed, lab, quick },
      )
    } else {
      session.start(createGame([...profiles, current], Math.min(maxBots, bots), undefined, lab, quick), true)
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
      {mode === 'online' && <small>Choose a nickname, not your real name. Live tables use the suggested names or give you an animal.</small>}
      <CoinPicker coin={coin} set={setWanted} taken={taken} />
      {mode === 'online' && join && <small>If someone at the table has this token, you get the next free one.</small>}
      {!join && !profiles.length && (
        <div className="pace" role="group" aria-label="Game length">
          {(['quick', 'full'] as const).map((kind) => (
            <button key={kind} type="button" aria-label={`${kind === 'quick' ? 'Quick' : 'Full'} game`}
              aria-pressed={quick === (kind === 'quick')} onClick={() => setQuick(kind === 'quick')}>
              <b>{kind === 'quick' ? 'Quick' : 'Full'}</b>
              <small>{minutes(kind, mode === 'local' ? count : mode === 'solo' ? 1 + Math.min(bots, maxBots) : 2)}
                {mode === 'online' && ' for two'}</small>
              <small>{kind === 'quick' ? `${money(headStart)} saved, two dice, dreams at half price` : 'Start from your first payday with one die'}</small>
            </button>
          ))}
        </div>
      )}
      <DreamPicker dream={dream} set={setDream} quick={join ? roomQuick : quick} />
      <small>
        {job < 0 ? `Your job is dealt at the start. Each of the ${jobs.length} has its own salary and bills.` : `You start as a ${jobs[job].name.toLowerCase()} on ${money(jobs[job].salary)} a month.`}
      </small>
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
            <small>{room.quick ? 'Quick game' : 'Full game'}{room.lab && ' · Market Lab'}</small>
          </div>
          {maxBots > 0 ? <Invite room={room} /> : <p>Room full · {room.code}</p>}
          <div className="lobby-players" aria-live="polite">
            <div className="lobby-heading">
              <b>Players ({room.profiles.length}/6)</b>
              {session.chat && <ChatButton feed={session.chat} />}
            </div>
            {room.profiles.map((p, i) => (
              <div className="lobby-player" key={p.name}>
                <Piece seat={i} coin={coinOf(room.profiles, i)} size={44} />
                <b>{p.name} {room.seat === i && '(you)'}</b>
                <small>{i === 0 && 'Host · '}{dreams[p.dream].name}</small>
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
      <h3>1. Escape the Matrix</h3>
      <p>You start with a job. Roll to move. Each Payday you pass pays what is left of your salary after bills. Tap a space to see what happens there.</p>
      <p>Every second space is a Deal. Pick a local deal ({money(5000)} or less) or a major deal ({money(6000)} or more down) before you see it. Then buy it, offer it to someone else for a fee, or pass.</p>
      <p>Rent, interest, dividends and business payouts keep coming when you stop working. When they pay for your whole life, <b>you can quit</b>. The closer you get, the brighter the sky over the city.</p>
      <h3>2. Live in the Real World</h3>
      <p>Your salary stops, but you keep everything else: your investments, your bills and your debts. Roll two dice along the road. Each <b>Payout</b> you pass pays twelve months of whatever is left after bills. In a slump it can be a loss.</p>
      <p>Buy real businesses. Each has sales, costs, a loan and a manager. News moves their sales, and costs move only half as far, so a thin margin can vanish. Life happens too.</p>
      <h3>3. Pay for your dream</h3>
      <p>Your dream has three stages. Pay for one on any turn you can afford it. The last stage also needs enough left each month to keep the dream going. The first player to pay for all three wins.</p>
      <details>
        <summary>Quick or full game</summary>
        <p>A quick game starts with {money(headStart)} saved and two dice, and dreams cost half as much. A full game starts from your first payday with one die.</p>
      </details>
      <details>
        <summary>Quitting the job</summary>
        <p>You can quit before any roll when three things are true: your investments pay for every bill including their own loans, you owe the bank nothing, and your cash is not below zero.</p>
        <p>Quitting early is not always quicker. Before you decide, the game shows how many payouts away your dream would be.</p>
        <p>There is no payroll tax outside. You pay {taxRate}% on what your investments make after interest. The bank does not give new credit to people without a salary.</p>
        <p>If it goes wrong, sell something or go back to work. You keep what you own and any dream stages you have paid for.</p>
      </details>
      <details>
        <summary>Running a business</summary>
        <p>The costs already include a manager. Run one place yourself and their pay is yours, but you roll one die instead of two and time passes more slowly. If you fall ill you pay for cover.</p>
        <p>Each business has one owner, who can open one more branch. A buyer in the news can offer more than you paid.</p>
      </details>
      <details>
        <summary>Work it out</summary>
        <p>With Work it out on, you try the sums on a property or business deal before you see the answer. Check your numbers or choose Show me how. Your working stays on this device and never changes your accounts.</p>
        <p>The loan attached to an investment is separate from the bank credit you take to pay for it. Borrow is a real move. If you pass or a counteroffer fails, you still owe the bank.</p>
        <p>The Practice table in the menu starts from a specific deal. It never replaces your saved game.</p>
      </details>
      <details>
        <summary>Playing with friends</summary>
        <p>Before the host starts, scan the room QR code or open the invite link. Choose your name and dream, then tap Join room. To return, use Rejoin in the same app or browser.</p>
        <p>Tap Players to compare everyone and open a statement. A dot on Board means you need to act. Tap the turn button to go back without losing your decision.</p>
      </details>
      <details>
        <summary>Starting money and statements</summary>
        <p>Start with one payday plus savings. In multiplayer the highest opening die goes first. Ties are broken at random.</p>
        <p>Open Finances to see Income and Expenses per month, then Assets (what you own) and Liabilities (what you owe) today. Your home and car are not assets, because they pay you nothing, but their loans are liabilities. Assets minus liabilities is net worth, so most players start below zero.</p>
      </details>
      <details>
        <summary>Share cards and the Market</summary>
        <p>There are 56 local deals, 42 major deals, 42 Market cards and 42 Spending cards. Several deals share a name but differ in price, loan and income, so compare each one.</p>
        <p>Two in five local deals are share cards. Each names one of five stocks and funds, or gold, at one price. Only the player who drew the card can buy. Everyone who owns units can sell at that price.</p>
        <p>Other investments sell only when a card brings a buyer, except deposits and sales to cover a shortfall. Some buyers want one kind and pay more for it. Subtract debt and {propertyFee}% property closing costs. You can negotiate once, at the risk of losing the offer.</p>
        <p>Transfer a deal for a fee only if the other player buys it. They can make a lower, binding offer. A refusal closes the deal without payment.</p>
      </details>
      <details>
        <summary>Loans and bankruptcy</summary>
        <p>Bank credit costs {creditRate}% a month in {money(loanStep)} steps. A {money(1000)} loan costs {money(creditRate * 10)} every payday until repaid. Other personal debts must be cleared in full.</p>
        <p>If cash goes negative, borrow or sell investments to the bank for {rescueRate}% of the cash you put in. With nothing left to sell, declare bankruptcy. The bank writes off the unpaid balance and half of your bank, vehicle, card, store and consumer debts, and you miss three turns. If nothing would be left each month even then, you are out of the game.</p>
      </details>
      <details>
        <summary>Bills, children, layoffs and favours</summary>
        <p>Spending bills are automatic. Some can go on credit. New arrival adds childcare for up to three children. On Laid off, pay one month of expenses and miss two turns.</p>
        <p>On Community, give 10% of your monthly income and people owe you favours: you choose how many dice to roll on your next three turns. Some Life cards do the same.</p>
      </details>
      <details>
        <summary>Optional Market Lab</summary>
        <p>Start with a market investment. When you draw a share card you can take a contract instead of trading units. Calls gain from rises, puts from falls and straddles from either direction. A short locks collateral and profits from a fall. All settle at the next share card.</p>
        <p>On a property bid, you may reinvest the proceeds in a different listing in one transaction.</p>
      </details>
      <p><small>These game rates, events and returns are fictional. They are not forecasts or investment advice.</small></p>
      <button className="primary" onClick={close}>
        Got it
      </button>
    </dialog>
  )
}

function Preferences({ session }: { session: Session }) {
  const [loud, setLoud] = useState(sound.on)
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
        <button className="switch" role="switch" aria-checked={loud} onClick={() => {
          sound.set(!loud)
          setLoud(!loud)
          sound.unlock()
          sound.cue('toggle', true)
        }}>Sound effects <i /></button>
        <label>Volume · {options.level}%
          <input type="range" min="0" max="100" step="5" value={options.level} aria-label="Volume"
            onChange={e => change('level', +e.target.value)} onPointerUp={() => sound.cue('toggle')} />
        </label>
        <button className="switch" role="switch" aria-checked={options.music}
          onClick={() => change('music', !options.music)}>Music <i /></button>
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
          <h1 className={playing ? 'brand' : 'unseen'}>
            {practising && playing ? 'Practice' : playing ? <><span className="unseen">Red Pill</span><Logo /></> : 'Red Pill'}
          </h1>
        )}
        <Preferences session={s} />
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
            <h1><span className="unseen">Red Pill</span><Logo /></h1>
            <img src="/hero.webp" alt="Escape the Matrix" />
          </div>
          <div className="cast">{[0, 1, 2, 3, 4, 5].map((i) => <Piece key={i} seat={i} size={64} />)}</div>
          <div className="modes">
            {(s.hasSave || s.hasResult) && (
              <button className="resume" onClick={() => s.setMode('local')}>
                {s.hasSave ? 'Resume local game' : 'Last local result'}
                <ChevronRight />
              </button>
            )}
            {onlineReady && s.ticket && (
              <button className="resume" onClick={() => s.setMode('online')}>
                Rejoin {s.ticket.code}
                <ChevronRight />
              </button>
            )}
            {modes.map((m) => {
              const { label, hint } = choices[m]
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
                  {label}
                  <small>{hint}</small>
                </button>
              )
            })}
            <div className="menu-links">
              <button onClick={() => s.rehearse()}>Practice table</button>
              <a href="/privacy.html">Privacy</a>
            </div>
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
