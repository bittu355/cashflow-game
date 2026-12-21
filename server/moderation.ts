import { timingSafeEqual } from 'node:crypto'
import type { D1Database, DurableObjectNamespace } from '@cloudflare/workers-types'
import { z } from 'zod'
import { roomCode } from '../src/room.ts'

type Report = { instance: string; target: number; seq: number; reason: string; evidence: string }
export async function report(db: D1Database, code: string, seat: number, item: Report) {
  await db.prepare(`INSERT OR IGNORE INTO chat_reports
    (id,code,instance,reporter,target,seq,reason,evidence,created) VALUES(?,?,?,?,?,?,?,?,?)`)
    .bind(crypto.randomUUID(), code, item.instance, seat, item.target, item.seq, item.reason, item.evidence, Date.now()).run()
}

const actions = z.discriminatedUnion('action', [
  z.object({ action: z.literal('queue') }),
  z.object({ action: z.enum(['dismiss', 'remove', 'restrict']), id: z.uuid() }),
  z.object({ action: z.enum(['invite', 'revoke']), code: z.string().regex(roomCode).startsWith('1'), target: z.int().min(0).max(5) }),
])

// Operator-only API. Never put the independent reviewer secret in a client build.
export async function moderate(db: D1Database, rooms: DurableObjectNamespace, secret: string | undefined,
  auth: string, body: unknown) {
  const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
  const provided = Buffer.from(auth)
  const expected = Buffer.from(`Bearer ${secret}`)
  if (!secret || secret.length < 32 || expected.length !== provided.length || !timingSafeEqual(expected, provided))
    return reply({ error: 'Reviewer access required.' }, 403)
  const result = actions.safeParse(body)
  if (!result.success) return reply({ error: 'Invalid review action.' }, 400)
  const cmd = result.data
  if (cmd.action === 'queue') {
    const { results } = await db.prepare(`SELECT id,code,target,seq,reason,evidence,created
      FROM chat_reports WHERE resolution IS NULL ORDER BY created LIMIT 50`).all()
    return reply(results)
  }
  const apply = async (code: string, change: object) => {
    const response = await rooms.getByName(code).fetch('https://room/review', {
      method: 'POST', body: JSON.stringify(change),
    })
    return response.status
  }
  if ('code' in cmd) {
    const status = await apply(cmd.code, cmd)
    return reply({ ok: status === 200 }, status)
  }
  const row = await db.prepare('SELECT * FROM chat_reports WHERE id=? AND resolution IS NULL')
    .bind(cmd.id).first<Report & { code: string }>()
  if (!row) return reply({ error: 'No open report.' }, 404)
  if (cmd.action !== 'dismiss') {
    const status = await apply(row.code, { action: cmd.action, target: row.target, seq: row.seq, instance: row.instance })
    if (status !== 200) return reply({ error: 'Not applied. Check room and message.' }, status)
  }
  await db.prepare('UPDATE chat_reports SET resolution=?, resolved=? WHERE id=? AND resolution IS NULL')
    .bind(cmd.action, Date.now(), cmd.id).run()
  return reply({ ok: true })
}
