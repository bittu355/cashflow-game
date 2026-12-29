import type { CSSProperties, ReactNode } from 'react'
import { dreams, stages } from './dreams'
import { coins } from './room'
import './art.css'

const vars = (values: Record<string, string | number>) => values as CSSProperties

// The character is the player's choice. The number on the rim is the seat, so two games can share a fox.
export function Piece({ seat, coin = seat, name, size = 30 }: { seat: number; coin?: number; name?: string; size?: number }) {
  return (
    <span className="piece" style={{ width: size, height: size, fontSize: size }}
      role={name ? 'img' : undefined} aria-label={name} aria-hidden={name ? undefined : true}>
      <img src={`/icons/${coins[coin]}.webp`} alt="" /><b>{seat + 1}</b>
    </span>
  )
}

const pips = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
export function DieFace({ value, label }: { value: number; label?: string }) {
  return (
    <svg className="die-face" viewBox="0 0 64 64" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect x="3" y="3" width="58" height="58" rx="15" fill="#cdb182" stroke="#2b1a1e" strokeWidth="4.5" />
      <rect x="6" y="5.5" width="52" height="49" rx="12.5" fill="#fbeccb" />
      <path d="M15 12.5h22" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      {pips[value].map((n) => <circle key={n} cx={17 + (n % 3) * 15} cy={16 + Math.floor(n / 3) * 14.5} r="5.4" fill="#2b1a1e" />)}
    </svg>
  )
}

export const Icon = ({ name }: { name: string }) => <img className="pic" src={`/icons/${name}.webp`} alt="" />

export function Logo() {
  return <span className="logo" aria-hidden="true">Red Pill</span>
}

// A picture that begins as a pencil sketch and is painted in from the ground up as the share rises from 0 to 1.
export function Wakes({ src, share = 1, className = '', alt = '' }: {
  src: string; share?: number; className?: string; alt?: string
}) {
  return <span className={`wakes ${className}`} style={vars({ '--awake': share })}><img src={src} alt={alt} />{share < 1 && <i className="sketch" style={vars({ '--src': `url(${src})` })} />}</span>
}
export function DreamArt({ dream, paid = stages, className }: { dream: number; paid?: number; className?: string }) {
  return <Wakes className={className} src={`/dream-${dreams[dream].id}.webp`} share={paid / stages} />
}
// Night over the city. The sun comes up as investments cover more of the bills.
export function City({ share, children }: { share: number; children: ReactNode }) {
  return <div className="center" style={vars({ '--dawn': share })}>{children}</div>
}
