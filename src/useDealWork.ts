import { useRef, useState } from 'react'
import { regularOffer } from './deals'
import type { Game } from './game'

export type Estimate = { id: number; seat: number; change: number; first: number; borrowing: boolean }
export type Detail = 'due' | 'gross' | 'attached' | 'interest' | 'reserve' | 'loss'
type Draft = {
  first: string
  direction: 'Down' | 'Same' | 'Up' | ''
  amount: string
  details: Partial<Record<Detail, string>>
  lossSign?: 'up' | 'down'
  reveal?: 'check' | 'example'
}
const blank: Draft = { first: '', direction: '', amount: '', details: {} }

// This hook lives above the remounting Board/Bank panels, never inside a saved Game.
export function useDealWork(game: Game, seat: number, enabled: boolean) {
  const id = game.deal?.id ?? -game.turn
  const involved = game.active === seat && regularOffer(game) && !game.referral?.counter
  const offer = involved ? `${seat}/${id}/${game.referral?.fee ?? 0}` : ''
  const key = `${offer}/${game.last?.n}/${enabled}`
  const [notes, setNotes] = useState<{ key: string; draft: Draft }>()
  const [counter, setCounter] = useState<{ offer: string; fee: string }>()
  const [estimate, setEstimate] = useState<Estimate>()
  const retrying = useRef(false)
  if (counter && counter.offer !== offer) setCounter(undefined)
  if (notes && notes.key !== key) setNotes(undefined)
  const keepEstimate = estimate && enabled && estimate.seat === seat && (game.deal ?
    involved && estimate.id === id :
    game.moments?.some(m => m.decision?.id === estimate.id && m.decision.outcome !== 'timeout'))
  if (estimate && !keepEstimate) setEstimate(undefined)
  const draft = notes?.key === key ? notes.draft : blank
  const entries = game.deal?.sides.find(s => s.seat === seat)?.entries
  const moved = entries && Object.values(entries).some(rows => Object.keys(rows).length)
  const change = draft.direction === 'Same' ? 0 : Number(draft.amount) * (draft.direction === 'Down' ? -1 : 1)
  const update = (values: Partial<Draft>) => setNotes({ key, draft: { ...draft, ...values } })
  return {
    draft, update, change, estimate,
    hidden: involved && enabled && !moved && !draft.reveal,
    counter: counter?.offer === offer ? counter.fee : undefined,
    setCounter: (fee?: string) => setCounter(fee === undefined ? undefined : { offer, fee }),
    check(borrowing: boolean) {
      update({ reveal: 'check' })
      setEstimate({ id, seat, change, first: Number(draft.first), borrowing })
    },
    retry() {
      retrying.current = true
      setEstimate(undefined)
      setNotes(undefined)
    },
    focusOnRetry(field: HTMLInputElement | null) {
      if (!field || !retrying.current) return
      retrying.current = false
      field.focus({ preventScroll: true })
      field.scrollIntoView({ block: 'center' })
    },
  }
}

export type DealWork = ReturnType<typeof useDealWork>
