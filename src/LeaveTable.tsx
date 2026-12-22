import type { Session } from './session'

export function LeaveTable({ session }: { session: Session }) {
  const { room } = session
  if (!room) return null
  return (
    <details className="leave-table">
      <summary>Leave table</summary>
      <p>{room.game ? 'A bot finishes the game for you. You cannot take this seat back.'
        : room.seat === 0 && room.profiles.length > 1 ? `${room.profiles[1].name} becomes the host.`
          : 'Your seat opens up for someone else.'} To take a break and come back, use the menu button instead.</p>
      <button className="quiet" disabled={session.busy || session.offline} onClick={() => session.seat('leave')}>
        Give up my seat
      </button>
    </details>
  )
}
