import type { CSSProperties, ReactNode } from 'react'
import { dreams, stages } from './dreams'
import './art.css'

const ink = '#14204a'
const vars = (values: Record<string, string | number>) => values as CSSProperties

// Each player has a colour, a face and a hat, so nobody has to rely on colour alone.
const looks: [face: string, hat: ReactNode][] = [
  ['#f7d9c4', <><path d="M-18 -61a18 17 0 0 1 36 0z" fill={ink} /><rect x="9" y="-66" width="20" height="6" rx="3" fill={ink} /></>],
  ['#c98d66', <><circle cx="-8" cy="-80" r="8" fill={ink} /><path d="M-18 -58a18 19 0 0 1 36 -1q-7 -9 -17 -9t-19 10z" fill={ink} /></>],
  ['#f3c9a5', <><path d="M-18 -60a18 19 0 0 1 36 0z" fill="#ffcf3d" /><rect x="-20" y="-65" width="40" height="8" rx="4" fill={ink} /><circle cy="-82" r="6" fill="#ffcf3d" /></>],
  ['#8d5a3b', <path d="M-19 -56q-8 -12 2 -20q4 -10 17 -10t17 10q10 8 2 20q-4 -12 -19 -12t-19 12z" fill={ink} />],
  ['#f7d9c4', <><path d="M-18 -58a18 19 0 0 1 36 -1q-7 -9 -17 -9t-19 10z" fill="#c98d3a" /><path d="M-14 -66q-18 4 -15 26q8 -4 11 -18z" fill="#c98d3a" /></>],
  ['#b77953', <><rect x="-13" y="-94" width="26" height="26" rx="3" fill={ink} /><rect x="-22" y="-72" width="44" height="7" rx="3.5" fill={ink} /></>],
]

export function Piece({ seat, color, name, size = 30 }: {
  seat: number; color: string; name?: string; size?: number
}) {
  const [face, hat] = looks[seat]
  return (
    <svg className="piece" viewBox="-30 -98 60 102" height={size * 1.36} width={size * 0.8}
      role={name ? 'img' : undefined} aria-label={name} aria-hidden={name ? undefined : true}>
      <g stroke="#fff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-6 -12V-1M6 -12V-1" strokeWidth="12" /><rect x="-17" y="-76" width="34" height="66" rx="17" />{hat}
      </g>
      <path d="M-6 -12V-1M6 -12V-1" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <rect x="-17" y="-76" width="34" height="66" rx="17" fill={color} />
      <path d="M-17 -59a17 17 0 0 1 34 0v15h-34z" fill={face} />
      <circle cx="1" cy="-58" r="2.8" fill={ink} /><circle cx="11" cy="-58" r="2.8" fill={ink} />
      <path d="M2 -50q4 4 8 0" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
      {hat}
    </svg>
  )
}

export function Logo() {
  return <span className="logo" aria-hidden="true">Red P<i /><i /><i /></span>
}

// A picture in one blue. It gains its colour from the ground up as the share rises from 0 to 1.
export function Wakes({ src, share, className = '', alt = '' }: {
  src: string; share: number; className?: string; alt?: string
}) {
  return <span className={`wakes ${className}`} style={vars({ '--awake': share })}><img src={src} alt={alt} /></span>
}
export function DreamArt({ dream, paid = stages, className }: { dream: number; paid?: number; className?: string }) {
  return <Wakes className={className} src={`/dream-${dreams[dream].id}.webp`} share={paid / stages} />
}

const crowd = 15
const Walker = ({ awake = false, kind = 0 }) => (
  <svg viewBox="-30 -82 60 84">
    <path className="step" d="M-6 -12V-1" /><path className="step" d="M6 -12V-1" />
    <rect x="-17" y="-76" width="34" height="66" rx="17" className="suit" />
    <path d="M-17 -59a17 17 0 0 1 34 0v15h-34z" fill={awake ? '#fff' : '#eaf0fa'} />
    {awake ? <><circle cx="1" cy="-58" r="2.8" fill={ink} /><circle cx="11" cy="-58" r="2.8" fill={ink} />
      <path d="M2 -50q4 4 8 0" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" /></>
      : <path d="M-1 -58h5M8 -58h5" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />}
    {kind === 1 && <path d="M8 -31h20a3 3 0 0 1 3 3v10a3 3 0 0 1 -3 3h-20a3 3 0 0 1 -3 -3v-10a3 3 0 0 1 3 -3zM14 -31v-4h8v4" fill={ink} />}
    {kind === 2 && <rect x="11" y="-37" width="10" height="13" rx="2" fill="#fff" />}
  </svg>
)

// The home screen: everyone going round and round, and one person who has stepped out.
export function Ring() {
  return (
    <div className="ring" aria-hidden="true">
      <div className="ring-track" />
      {Array.from({ length: crowd }, (_, i) => {
        const at = 0.29 + i / crowd * 0.9
        const [x, y] = [Math.cos(2 * Math.PI * at), Math.sin(2 * Math.PI * at)]
        return (
          <span key={i} className="walker" style={vars({ '--at': at, '--x': x, '--y': y, '--look': y > 0 ? -1 : 1, zIndex: Math.round(10 + 9 * y) })}>
            <span><Walker kind={i % 3} /></span>
          </span>
        )
      })}
      <span className="walker out"><Walker awake /></span>
    </div>
  )
}
