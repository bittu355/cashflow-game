import { useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { dreams, stages } from './dreams'
import { openHall } from './hall'
import './art.css'

const vars = (values: Record<string, string | number>) => values as CSSProperties

// Every player is a capsule. The spots count the seat, as on a die, so nobody has to rely on colour alone.
const spots: [x: number, y: number][][] = [
  [[0, -24]], [[-7, -31], [7, -17]], [[-8, -33], [0, -24], [8, -15]], [[-7, -31], [7, -31], [-7, -17], [7, -17]],
  [[-8, -33], [8, -33], [0, -24], [-8, -15], [8, -15]], [[-7, -34], [7, -34], [-7, -24], [7, -24], [-7, -14], [7, -14]],
]

export function Piece({ seat, color, name, size = 30 }: {
  seat: number; color: string; name?: string; size?: number
}) {
  return (
    <svg className="piece" viewBox="-30 -98 60 102" height={size * 1.36} width={size * 0.8}
      role={name ? 'img' : undefined} aria-label={name} aria-hidden={name ? undefined : true}>
      <rect x="-24" y="-94" width="48" height="94" rx="24" fill="#000" opacity="0.55" />
      <path d="M-21 -47V-24a21 21 0 0 0 42 0V-47z" fill="#f4f7f5" />
      <path d="M-22 -45V-69a22 22 0 0 1 44 0V-45z" fill={color} />
      <path d="M9 -45V-69a22 22 0 0 0 -9 -21a22 22 0 0 1 22 21V-45zM9 -45h12V-24a21 21 0 0 1 -21 21a22 22 0 0 0 9 -21z" fill="#000" opacity="0.2" />
      <rect x="-15" y="-82" width="6" height="30" rx="3" fill="#fff" opacity="0.75" />
      {spots[seat].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.3" fill="#0b0f0d" />)}
    </svg>
  )
}

export function Logo() {
  return <span className="logo" aria-hidden="true">Red P<i /><i /><i /></span>
}

const Code = ({ src }: { src: string }) => <i className="rain" style={vars({ '--src': `url(${src})` })} />

// A picture that begins as code. It becomes real from the ground up as the share rises from 0 to 1.
export function Wakes({ src, share, className = '', alt = '' }: {
  src: string; share: number; className?: string; alt?: string
}) {
  return <span className={`wakes ${className}`} style={vars({ '--awake': share })}><img src={src} alt={alt} />{share < 1 && <Code src={src} />}</span>
}
export function DreamArt({ dream, paid = stages, className }: { dream: number; paid?: number; className?: string }) {
  return <Wakes className={className} src={`/dream-${dreams[dream].id}.webp`} share={paid / stages} />
}
export function City({ share, children }: { share: number; children: ReactNode }) {
  return <div className="center wakes" style={vars({ '--awake': share })}><Code src="/city.webp" />{children}</div>
}

// The corridor behind the menu. On a wide screen the door stands to the right of the words.
export function Hall() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => openHall(ref.current!, matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => innerWidth > innerHeight ? innerHeight < 521 ? [0.26, 0.64] : [0.7, 0.52] : [0.5, innerHeight < 700 ? 0.74 : 0.66]), [])
  return <canvas ref={ref} className="hall" aria-hidden="true" />
}
