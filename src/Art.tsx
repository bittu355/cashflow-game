import type { CSSProperties, ReactNode } from 'react'
import { dreams, stages } from './dreams'
import { jobs } from './economy'
import { pictureName } from './pictures'
import { seatColors } from './room'
import './art.css'

const vars = (values: Record<string, string | number>) => values as CSSProperties

// The character is the profession, so you can tell the chef from the pilot at a glance.
// The rim and its number belong to the seat. Before the jobs are dealt the coin is blank.
export function Piece({ seat, job, name, size = 30 }: { seat?: number; job?: number; name?: string; size?: number }) {
  return (
    <span className="piece" style={vars({ width: size, height: size, fontSize: size, '--seat': seat === undefined ? '#f7e3bd' : seatColors[seat] })}
      role={name ? 'img' : undefined} aria-label={name} aria-hidden={name ? undefined : true}>
      {job === undefined || job < 0 ? <i>?</i> : <img src={`/icons/job-${pictureName(jobs[job].name)}.webp`} alt="" />}
      {seat !== undefined && <b>{seat + 1}</b>}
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
export function City({ share, told, children }: { share: number; told: boolean; children: ReactNode }) {
  return <div className={told ? 'center told' : 'center'} style={vars({ '--dawn': share })}>{children}</div>
}

// What just happened, drawn. If a picture cannot be fetched, the plainer one that ships with the app stands in.
export function StoryPicture({ picture, scene = 'market', className = 'story-picture' }: { picture?: string; scene?: string; className?: string }) {
  const plain = `/${scene}.webp`
  return <img className={className} alt="" src={picture ? `/stories/${picture}.webp` : plain}
    onError={(e) => { if (!e.currentTarget.src.endsWith(plain)) e.currentTarget.src = plain }} />
}
