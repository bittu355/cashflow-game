import { useState } from 'react'
import { Check, Copy, Link2, Share2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Review } from './Review'
import type { Snapshot } from './room'
import { webOrigin } from './session'
import './invite.css'

export function Invite({ room }: { room: Snapshot }) {
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState('')
  const origin = room.inviteOrigin || webOrigin
  const localOnly = /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(new URL(origin).hostname)
  // Only the room code belongs in the invitation, never the seat or the current URL.
  const link = `${origin}/#join=${room.code}`
  const qr = <QRCodeSVG value={link} size={280} marginSize={4} level="M" fgColor="#092f36" title="Room invitation" />
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setManual('')
      setCopied(value)
    } catch {
      setCopied('')
      setManual(value)
    }
  }
  async function share() {
    try {
      await navigator.share({ title: 'Capital Bay', text: `Join my Capital Bay room ${room.code}`, url: link })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setManual(link)
    }
  }
  return (
    <div className="invite">
      <div className="ticket">
        <div>
          <small>Room code</small>
          <button className="code" aria-label={`Copy code ${room.code}`} onClick={() => copy(room.code)}>
            {room.code} {copied === room.code ? <Check size={18} /> : <Copy size={18} />}
          </button>
          <button className="copy-link" onClick={() => copy(link)}>
            {copied === link ? <><Check size={19} /> Link copied</> : <><Link2 size={19} /> Copy link</>}
          </button>
        </div>
        {!localOnly && (
          <Review title="Scan to join" className="ticket-qr" trigger={qr}>
            <div className="large-qr">{qr}</div>
            <p>Scan with your phone camera, or enter <b>{room.code}</b> under Play online, then Join room.</p>
          </Review>
        )}
      </div>
      {room.live && <small>Live codes start with the number 1.</small>}
      {localOnly ? (
        <small>This link only works on this device. Open the game at its Wi-Fi address to invite phones.</small>
      ) : (
        <div className="invite-friends">
          <small>Scan to join or send the link before the game starts.</small>
          {typeof navigator.share === 'function' && (
            <button className="quiet" onClick={share}><Share2 size={18} /> Share</button>
          )}
        </div>
      )}
      {manual && (
        <label>Select and copy {manual === link ? 'the link' : 'the code'}
          <input readOnly value={manual} onFocus={(e) => e.target.select()} onClick={(e) => e.currentTarget.select()} />
        </label>
      )}
      <span role="status" className="copy-status">{copied && (copied === link ? 'Link copied' : 'Code copied')}</span>
    </div>
  )
}
