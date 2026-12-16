import express from 'express'
import { rooms } from './rooms.ts'

const app = express()
const service = rooms(process.env.ROOM_DB || 'capital-bay.sqlite')
app.disable('x-powered-by')
app.get('/health', (_req, res) => res.json({ status: 'ok' }))
if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS))
app.use('/api', service.api)
app.use('/assets', express.static('dist/assets', { immutable: true, maxAge: '1y' }))
app.use(express.static('dist'))
const server = app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1')
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(service.close))
