import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Anchor, ArrowLeft, ChevronRight, Coffee, Handshake, TrainFront, Wallet } from 'lucide-react'
import { buyout, dreamPrice, dreams, finances, goal, money, play } from './game'
import type { Game } from './game'
import { incomeScenario } from './investments'
import {
  clubCase, earlyDelivery, exitPrice, firstTrain, kiosk, managerPay, months, partnership,
  perCup, permit, platform, practiceDeal, shiftIncome, sports,
} from './practice'
import type { StationPlan } from './practice'
import { leads, spending, variants } from './tales'
import type { Scene } from './tales'
import { Line } from './Review'
import './deals.css'
import './practice.css'

type Back = { back: () => void }
type Case = 'table' | 'train' | 'power' | 'work' | 'partners' | 'club'
const signed = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`

function Page({ title, scene, back, children }: Back & { title: string; scene: Scene; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [title])
  return (
    <section className="sheet practice" aria-label={title}>
      <div className="sheet-title">
        <button className="icon" aria-label={title === 'Practice table' ? 'Back to menu' : 'Back to practice'} onClick={back}>
          <ArrowLeft />
        </button>
        <h2 tabIndex={-1} ref={heading}>{title}</h2>
      </div>
      <img alt="" src={`/${scene}.webp`} />
      <div className="practice-body" key={title}>{children}</div>
    </section>
  )
}

const notice = 'During ferry repairs, commuters are taking the 5:40 am train. The station cafe opens at 8.'
const budget = 2000
const festival = spending[0]
const listings = {
  kiosk: { asset: kiosk, story: leads[kiosk.name], place: 'Station square' },
  platform: { asset: platform, story: leads[platform.name], place: 'Both platforms' },
  sports: { asset: sports, story: variants[sports.name][0], place: 'Sports centre' },
}
type Listing = keyof typeof listings
const plans: Record<StationPlan, string> = {
  permit: 'Buy and pay for the permit', split: 'Buy and split with Inez',
  daytime: 'Buy for daytime only', restock: 'Move the delivery earlier',
  sports: 'Buy the sports centre machines', wait: 'Keep the cash',
}

function PermitMath() {
  const [cups, setCups] = useState('')
  const [checked, setChecked] = useState(false)
  const answer = Math.ceil(permit / perCup)
  return (
    <details className="archive">
      <summary>Work out the permit</summary>
      <label>Extra cups to cover the permit alone
        <input inputMode="numeric" autoComplete="off" value={cups} onChange={e => {
          if (/^\d{0,6}$/.test(e.target.value)) setCups(e.target.value)
          setChecked(false)
        }} />
      </label>
      <button className="explain" onClick={() => setChecked(true)}>{cups ? 'Check cups' : 'Show permit maths'}</button>
      {checked && <p role="status">
        {cups && (Number(cups) === answer ? 'That matches. ' : `You estimated ${cups}. `)}
        {money(permit)} divided by {money(perCup)} per cup takes {answer} extra cups.
        That covers the permit, not the {money(kiosk.price)} kiosk.
      </p>}
    </details>
  )
}

function Investigation({ listing, open, cash, units, setUnits, choose, compare }: {
  listing: Listing; open: boolean; cash: number; units: number; setUnits: (n: number) => void
  choose: (plan: StationPlan) => void; compare: () => void
}) {
  const [review, setReview] = useState(false)
  const terms = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!review) return
    terms.current?.focus({ preventScroll: true })
    terms.current?.scrollIntoView({ block: 'start' })
  }, [review])
  const { story, asset } = listings[listing]
  const owned = listing === 'platform'
  const checks = {
    kiosk: [
      open ? `The square opens at 5:15. An early permit costs ${money(permit)} once.` : 'The square is locked until 8. The council will not issue early permits here.',
      `Inez can start at 5:20. After supplies, each extra cup contributes ${money(perCup)}.`,
    ],
    platform: [
      'Both platforms open at 5. The machines can trade as soon as the doors open.',
      `Your supplier arrives at 7. For ${money(earlyDelivery)} once, they can restock at 5 instead. Each extra snack contributes $1.`,
    ],
    sports: [
      'The machines must stay inside the members-only sports centre, a mile from the station.',
      'The caretaker opens at 9. The supplier cannot move the machines to another site.',
    ],
  }
  const facts = [...checks[listing], 'The ferry company expects ten weekday mornings of repairs. It may finish sooner.']
  const options: StationPlan[] = listing === 'kiosk' ? ['permit', 'split', 'daytime'] : owned ? ['restock'] : ['sports']
  return (
    <>
      {!review && <p>{owned ? `You already own the machines on both platforms. Their ${money(asset.income)} monthly payout is already in your budget.` : story.text}</p>}
      <div className="case-terms" ref={terms} tabIndex={-1} aria-label="Terms">
        <Line label="Cash on hand">{money(cash)}</Line>
        {owned ? <Line label="Already earning">{money(asset.income)}/mo</Line> : <>
          <Line label={asset.name}>{money(asset.price)}</Line>
          <Line label="Regular payout">{money(asset.income)}/mo</Line>
        </>}
        {review && facts.map(fact => <p key={fact}>{fact}</p>)}
      </div>
      {!review ? <>
        <h3>What would you check?</h3>
        <div>
          {['Check site access', 'Ask who can work', 'Read the repair schedule'].map((label, i) =>
            <details className="archive" key={label}><summary>{label}</summary><p>{facts[i]}</p></details>)}
        </div>
        <button className="primary" onClick={() => setReview(true)}>Review options</button>
      </> : <>
        {listing === 'kiosk' && open && <>
          <p>Inez will cover the permit if you split the extra {money(perCup)} equally. Your regular payout stays the same.</p>
          <PermitMath />
        </>}
        {(owned || (listing === 'kiosk' && open)) && <label>Assume extra {owned ? 'snacks' : 'cups'} per morning
          <select value={units} onChange={e => setUnits(+e.target.value)}>
            {[2, 4, 6, 10, 15].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>}
        {options.map(plan => {
          const { due, possible } = firstTrain(plan, cash, open, 0, 0)
          return <div key={plan}>
            <button className="quiet" disabled={!possible} onClick={() => choose(plan)}>{plans[plan]}: {money(due)}</button>
            {!possible && <small>{listing === 'kiosk' && !open && plan !== 'daytime' ? 'No early access.' :
              `${money(due - cash)} short. There is no borrowing in this exercise.`}</small>}
          </div>
        })}
      </>}
      <button className="explain" onClick={compare}><ArrowLeft size={17} /> Compare other listings</button>
    </>
  )
}

function FirstTrain({ back, transfer }: Back & { transfer: () => void }) {
  const [step, setStep] = useState<'notice' | 'evening' | 'list' | Listing | 'result'>('notice')
  const [open, setOpen] = useState(true)
  const [note, setNote] = useState('')
  const [spent, setSpent] = useState(0)
  const [plan, setPlan] = useState<StationPlan>('wait')
  const [units, setUnits] = useState(6)
  const cash = budget - spent
  const choose = (choice: StationPlan) => { setPlan(choice); setStep('result') }
  const archive = <details className="archive">
    <summary>History</summary>
    <p>{notice}</p>
    {note && <p>Your note: {note}</p>}
    {step !== 'evening' && <p>{spent ? `You spent ${money(spent)} on festival tickets.` : 'You chose a free evening on the pier.'}</p>}
  </details>
  if (step === 'notice') return (
    <Page title="First train" scene="rail" back={back}>
      <h3>City notice</h3>
      <p>{notice}</p>
      <label>What stands out? (optional)
        <textarea rows={2} maxLength={240} autoComplete="off" value={note} onChange={e => setNote(e.target.value)} />
      </label>
      <button className="primary" onClick={() => setStep('evening')}>Continue to the evening</button>
    </Page>
  )
  if (step === 'evening') return (
    <Page title={festival.title} scene={festival.scene} back={back}>
      <p>You promised your family a night out. There are two festival tickets left, or you could pack a picnic and hear the band from the pier.</p>
      <Line label="Cash on hand">{money(budget)}</Line>
      <small>In this practice story you can choose. The tickets are non-refundable.</small>
      <button className="quiet" onClick={() => { setSpent(festival.cost); setStep('list') }}>Buy tickets for {money(festival.cost)}</button>
      <button className="quiet" onClick={() => { setSpent(0); setStep('list') }}>Picnic on the pier</button>
      {archive}
    </Page>
  )
  if (step === 'list') return (
    <Page title="The next morning" scene="market" back={back}>
      <Line label="Cash on hand">{money(cash)}</Line>
      <p>Three files arrive on your desk. Which, if any, are worth a closer look?</p>
      <div className="case-list">
        {(Object.keys(listings) as Listing[]).map(key => {
          const { asset, place, story } = listings[key]
          return <button key={key} onClick={() => setStep(key)}>
            <img src={`/${story.scene}.webp`} alt="" />
            <span>{asset.name}<small>{place} · {key === 'platform' ? 'Owned' : money(asset.price)}</small></span>
            <ChevronRight size={18} />
          </button>
        })}
      </div>
      <button className="quiet" onClick={() => choose('wait')}>Keep the cash</button>
      {archive}
    </Page>
  )
  if (step !== 'result') return (
    <Page title={listings[step].place} scene={listings[step].story.scene} back={back}>
      <Investigation listing={step} open={open} cash={cash} units={units} setUnits={setUnits}
        choose={choose} compare={() => setStep('list')} />
      {archive}
    </Page>
  )
  const actual = firstTrain(plan, cash, open, 4, units)
  const expected = firstTrain(plan, cash, open, 10, units)
  return (
    <Page title="The ferry is back" scene="pier" back={back}>
      <h3>{plans[plan]}</h3>
      <p>The repair crew finished after four mornings. The early crowd has gone back to the ferry.</p>
      <div className="deal-result">
        <Line label="Cash after upfront costs">{money(actual.cash)}</Line>
        {!!actual.margin && <>
          <Line label={`${actual.sales} sales at ${money(actual.margin)} each`}>{signed(actual.takings)}</Line>
          <Line label="Cash after four mornings">{money(actual.closing)}</Line>
        </>}
        <Line label="Regular income added">{signed(actual.monthly)}/mo</Line>
      </div>
      {actual.margin ? <>
        <p>At {units} extra sales a morning, what did the early trade earn after costs?</p>
        <div className="case-terms">
          <Line label="Your one-time cost">{money(actual.cost)}</Line>
          <Line label="Ten mornings, after cost">{signed(expected.extra)}</Line>
          <Line label="Four mornings, after cost">{signed(actual.extra)}</Line>
          {plan === 'split' && <Line label="Inez after paying the permit">{signed(actual.operator)}</Line>}
        </div>
        <small>These gains or losses are temporary. Upfront costs already include your one-time fee. Regular payouts start next payday.</small>
        {plan === 'split' && <p>Would Inez agree to the same terms next time? Who took the risk if the ferry came back early?</p>}
      </> : <p>{plan === 'sports' ? 'The sports centre serves a different crowd. Its normal payout stands.' :
        plan === 'wait' ? 'No business changed hands. What would you need to know before acting?' :
        'Daytime trade continues. The new timetable brought no extra early sales.'}</p>}
      <details className="archive">
        <summary>What did the evening out change?</summary>
        <Line label="After tickets">{money(budget - festival.cost)}</Line>
        <Line label="After a picnic">{money(budget)}</Line>
        <Line label="Kiosk and early permit">{open ? money(kiosk.price + permit) : 'Gate locked'}</Line>
        <p>What was the festival worth to you? Could you serve the same commuters with something you already own?</p>
      </details>
      <button className="primary" onClick={transfer}>Next story: the power cuts</button>
      <button className="quiet" onClick={() => setStep('list')}>Compare another choice</button>
      <button className="quiet" onClick={() => { setOpen(!open); setStep('notice'); setNote(''); setUnits(6) }}>Replay with different terms</button>
      {archive}
    </Page>
  )
}

function PowerCuts({ back }: Back) {
  const [shown, setShown] = useState(false)
  return (
    <Page title="The power cuts" scene="blackout" back={back}>
      <p>For three evenings the lights have gone out on Market Street. The fish stalls close early. Food goes to waste, but the hotel across the bridge still has power.</p>
      <p>Make a proposal, on your own or out loud.</p>
      {['What service could you offer?', 'Who would pay for it?', 'What could make it fail?'].map(label =>
        <label key={label}>{label}<textarea rows={2} maxLength={200} autoComplete="off" /></label>)}
      {shown ? <>
        <p className="case-terms" role="status">The bridge closes to vehicles at 5. The stalls have no budget for a monthly contract. Which part of your plan still holds?</p>
        <button className="primary" onClick={back}>Back to the table</button>
      </> : <button className="primary" onClick={() => setShown(true)}>Read the next notice</button>}
    </Page>
  )
}

function Shifts({ back, partner }: Back & { partner: () => void }) {
  const [hire, setHire] = useState<boolean>()
  return (
    <Page title="The morning shift" scene="foodcart" back={back}>
      <p>Imagine you own the whole kiosk. After supplies and rent it earns {money(shiftIncome)} a month before staffing. A manager asks for {money(managerPay)}.</p>
      <p>If you stopped showing up, what would continue?</p>
      <div className="tabs" role="group" aria-label="Staffing">
        <button aria-pressed={hire === false} onClick={() => setHire(false)}>Run it yourself</button>
        <button aria-pressed={hire === true} onClick={() => setHire(true)}>Hire a manager</button>
      </div>
      {hire !== undefined && <>
        <div className="deal-result" role="status">
          <Line label="This month">{money(hire ? shiftIncome - managerPay : shiftIncome)}</Line>
          <Line label="A month away">{money(hire ? shiftIncome - managerPay : 0)}</Line>
        </div>
        <p>{hire ? 'The manager keeps the shutters up. The remaining payout is passive while they run the kiosk. What if they leave?' :
          'The kiosk closes without you. This is active income: it depends on working the shift. What is your time worth?'}</p>
        <button className="primary" onClick={partner}>Consider a partner</button>
      </>}
      <small>Illustration only. In a match, the {money(kiosk.income)} kiosk payout already counts as investment income. There is no staffing rule.</small>
    </Page>
  )
}

function Partners({ back }: Back) {
  const [share, setShare] = useState('')
  const [maker, setMaker] = useState('Ana')
  const [stage, setStage] = useState<'draft' | 'offered' | 'accepted' | 'declined'>('draft')
  const other = maker === 'Ana' ? 'Ben' : 'Ana'
  const valid = /^[1-9]\d?$/.test(share)
  const accepted = stage === 'accepted'
  return (
    <Page title="A partner's offer" scene="partnership" back={back}>
      <p>Ana and Ben can put in {money(kiosk.price / 2)} each. After paying a manager, the kiosk pays {money(shiftIncome - managerPay)} a month. They must sell it for {money(exitPrice)} after {months} months.</p>
      <p>Pick a split for both the payouts and the sale. No money moves until both agree. Try both roles or pass the device.</p>
      {stage === 'draft' && <label>{maker}, propose a share for Ana (1 to 99%)
        <input inputMode="numeric" autoComplete="off" value={share} onChange={e => setShare(e.target.value)} />
      </label>}
      {valid && stage !== 'declined' && <div className="case-terms">
        {partnership(+share).map((side, i) => <div key={i}>
          <b>{i ? `Ben: ${100 - +share}%` : `Ana: ${share}%`}</b>
          <Line label="Each month">{money(side.monthly)}</Line>
          <Line label="Sale proceeds">{money(side.proceeds)}</Line>
          {accepted && <Line label="Payouts + sale - cost">{signed(side.result)}</Line>}
        </div>)}
      </div>}
      {stage === 'draft' ? <button className="primary" disabled={!valid} onClick={() => setStage('offered')}>Offer to {other}</button>
        : stage === 'offered' ? <>
          <h3>{other}, your decision</h3>
          <button className="primary" onClick={() => setStage('accepted')}>Agree to the split</button>
          <button className="quiet" onClick={() => { setMaker(other); setStage('draft') }}>Counter with a different split</button>
          <button className="explain" onClick={() => setStage('declined')}>Decline partnership</button>
        </> : <>
          <p role="status">{accepted ? 'Each result includes three payouts plus the sale, less the initial contribution. How would you handle an early exit?' :
            'Both keep their cash. What would need to change for you to agree?'}</p>
          <button className="primary" onClick={back}>Back to the table</button>
        </>}
      <small>Round Ana's share to the nearest dollar. Ben gets the rest. Match partnerships have different buyout terms.</small>
    </Page>
  )
}

function Club({ back }: Back) {
  const [{ city, wash, offer }] = useState(clubCase)
  const [cut, setCut] = useState<number>()
  const [entered, setEntered] = useState(false)
  const [arrived, setArrived] = useState<Game>()
  const f = finances(city.players[0])
  const p = offer.players[0]
  const fleet = offer.offers[0]
  const price = dreamPrice(offer, p.dream)
  const sail = (expand: boolean) => {
    const next = play(offer, expand ? { type: 'buy', index: 0 } : { type: 'pass' })
    setArrived(play(next, { type: 'roll' }, () => 2))
  }
  if (!entered) return (
    <Page title="A month without salary" scene="carwash" back={back}>
      <p>Ana can join the Club. Two apartment blocks and a car wash pay more than her bills. How much room does she have for a bad month?</p>
      <div className="case-terms">
        <Line label="Investment income">{money(f.income)}</Line>
        <Line label="Monthly bills and interest">{money(f.expenses)}</Line>
        <Line label="Of that income, car wash">{money(wash.income)}</Line>
      </div>
      <div className="tabs" role="group" aria-label="Car wash payout">
        {[0, 50, 100].map(n => <button key={n} aria-pressed={cut === n} onClick={() => setCut(n)}>
          {n === 0 ? 'Full' : n === 50 ? 'Half' : 'None'}
        </button>)}
      </div>
      {cut !== undefined && <div className="deal-result" role="status">
        <Line label="After bills, no salary">{signed(f.income - wash.income + incomeScenario(wash, cut).received - f.expenses)}</Line>
      </div>}
      <small>A stress test only. Her actual entry and trust payout still use normal income.</small>
      <button className="primary" onClick={() => setEntered(true)}>Try the Club crossing</button>
    </Page>
  )
  if (!arrived) return (
    <Page title="Two ports to go" scene="pier" back={back}>
      <p>Ana lands on the {fleet.name}. In this exercise her next roll will take her through two paying ports, landing at her dream.</p>
      <div className="case-terms">
        <Line label="Cash including entry payout">{money(p.cash)}</Line>
        <Line label="Trust payout per port">{money(p.freeAt!)}</Line>
        <Line label={dreams[p.dream].name}>{money(price)}</Line>
        <Line label="Fleet price">{money(fleet.price)}</Line>
        <Line label="Fleet income per port">{money(fleet.income)}</Line>
      </div>
      <details className="archive">
        <summary>Where did the trust payout come from?</summary>
        <p>The trust pays {buyout} times Ana's investment income after loan interest: {money(f.passive)} per month becomes {money(p.freeAt!)} per port. She collected once on entry.</p>
        <p>Only new projects count towards the {money(goal)} income goal. The trust can fund her dream but does not count towards that goal.</p>
      </details>
      <button className="quiet" onClick={() => sail(true)}>Buy the fleet and sail</button>
      <button className="quiet" onClick={() => sail(false)}>Keep cash and sail</button>
    </Page>
  )
  const receipt = arrived.receipt!
  const expanded = arrived.players[0].assets.length > 0
  return (
    <Page title="At the dream port" scene="club" back={back}>
      <div className="case-terms">
        <Line label="Cash before sailing">{money(receipt.opening)}</Line>
        <Line label={`${receipt.paydays} port payouts`}>{money(receipt.paydays * receipt.flow)}</Line>
        <Line label="Cash at the port">{money(receipt.closing)}</Line>
        <Line label="Dream price">{money(price)}</Line>
        <Line label="Project income / goal">{money(receipt.flow - p.freeAt!)} / {money(goal)}</Line>
      </div>
      <p>{receipt.closing < price ? `Ana is ${money(price - receipt.closing)} short. She keeps the fleet and its income.` :
        `Ana can fund the dream and keep ${money(receipt.closing - price)}. She has no new project income.`} What if she missed this port?</p>
      <button className="quiet" onClick={() => sail(!expanded)}>Compare: {expanded ? 'keep cash' : 'buy the fleet'}</button>
      <button className="primary" onClick={back}>Back to the table</button>
    </Page>
  )
}

export default function PracticeTable({ rehearse, home }: { rehearse: (game: Game) => void; home: () => void }) {
  const [page, setPage] = useState<Case>('table')
  const [cash, setCash] = useState(3000)
  const back = () => setPage('table')
  if (page === 'train') return <FirstTrain back={back} transfer={() => setPage('power')} />
  if (page === 'power') return <PowerCuts back={back} />
  if (page === 'work') return <Shifts back={back} partner={() => setPage('partners')} />
  if (page === 'partners') return <Partners back={back} />
  if (page === 'club') return <Club back={back} />
  return (
    <Page title="Practice table" scene="house" back={home}>
      <p>Try a decision without touching your save. Leave to reset.</p>
      <label className="practice-cash">Starting cash
        <select value={cash} onChange={e => setCash(+e.target.value)}>
          {[3000, 4000, 15000].map(n => <option key={n} value={n}>{money(n)}</option>)}
        </select>
      </label>
      <button className="primary" onClick={() => rehearse(practiceDeal(cash))}>Open three-bed house</button>
      <div className="case-list">
        <button onClick={() => rehearse(practiceDeal('referral'))}>
          <Handshake /><span>A referral for Ben<small>Ana asks for $250. Play both seats.</small></span><ChevronRight />
        </button>
        <button onClick={() => rehearse(practiceDeal('debt'))}>
          <Wallet /><span>Buy or repay?<small>One investment, one outstanding loan.</small></span><ChevronRight />
        </button>
        <button onClick={() => setPage('train')}>
          <TrainFront /><span>First train<small>A change to the ferry timetable.</small></span><ChevronRight />
        </button>
        <details className="archive">
          <summary>More situations</summary>
          <button onClick={() => setPage('work')}><Coffee /><span>The morning shift</span><ChevronRight /></button>
          <button onClick={() => setPage('partners')}><Handshake /><span>A partner's offer</span><ChevronRight /></button>
          <button onClick={() => setPage('club')}><Anchor /><span>The Club crossing</span><ChevronRight /></button>
        </details>
      </div>
    </Page>
  )
}
