import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import type { Random } from '../src/game.ts'
import { roomService } from './room-service.ts'

export function rooms(path: string, clock = Date.now, rng?: Random) {
  const inviteOrigin = process.env.INVITE_ORIGIN
  if (inviteOrigin && (!/^https?:\/\//.test(inviteOrigin) || new URL(inviteOrigin).origin !== inviteOrigin))
    throw Error('INVITE_ORIGIN must be a web origin such as https://play.example.com')
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;')
  db.exec(readFileSync(new URL('../migrations/0001_rooms.sql', import.meta.url), 'utf8'))
  const service = roomService({
    async read(sql, code, cutoff) {
      const row = db.prepare(sql).get(code, cutoff)
      return row ? String(row.state) : null
    },
    async run(sql, ...values) {
      return Number(db.prepare(sql).run(...values).changes)
    },
    async list(sql, cutoff) {
      return db.prepare(sql).all(cutoff).map(({ code, players, lab, quick }) => ({
        code: String(code), players: Number(players), lab: !!lab, quick: !!quick,
      }))
    },
  }, inviteOrigin, clock, rng)
  const api = express.Router()
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const origin = req.get('origin')
    if (origin && ['capacitor://localhost', 'https://localhost', process.env.APP_ORIGIN].includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin)
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      res.set('Access-Control-Allow-Methods', 'GET, POST')
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
  })
  api.use(
    rateLimit({ limit: 300, windowMs: 60000, message: { error: 'Slow down and try again shortly.' } }),
  )
  api.use(express.json({ limit: '4kb' }))
  api.get('/open', async (_req, res) => {
    res.json(await service.list())
  })
  // The hosted site counts games and crashes. A server at home keeps neither.
  api.post(['/count', '/crash'], (_req, res) => { res.sendStatus(204) })
  api.post(
    '/room',
    rateLimit({
      limit: 20,
      windowMs: 60000,
      skip: (req) => !['create', 'join'].includes(req.body?.action),
      message: { error: 'Too many room requests. Please wait a minute.' },
    }),
    async (req, res) => {
      const { status, body } = await service.command(req.body, req.get('authorization'))
      res.status(status).json(body)
    },
  )
  return { api, close: () => db.close() }
}
