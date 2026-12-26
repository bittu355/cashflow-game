// Read chat reports and game counts with your own Cloudflare login. No reviewer secret is needed or stored.
import { execFileSync } from 'node:child_process'

const [action = 'list', id] = process.argv.slice(2)
if (!['list', 'close', 'games'].includes(action) || (action === 'close' && !/^[0-9a-f-]{36}$/.test(id ?? '')))
  throw Error('Use: npm run games, npm run reports, or npm run reports -- close <report id>')
const query = {
  games: 'SELECT day, name, n FROM tallies ORDER BY day DESC, name LIMIT 500',
  list: "SELECT id, datetime(created/1000,'unixepoch') AS reported, reason, evidence FROM chat_reports WHERE resolution IS NULL ORDER BY created LIMIT 50",
  close: `UPDATE chat_reports SET resolution='dismiss', resolved=unixepoch()*1000 WHERE id='${id}' AND resolution IS NULL`,
}[action]
const [{ results, meta }] = JSON.parse(execFileSync('wrangler', [
  'd1', 'execute', 'ROOMS', '--env', process.env.TARGET === 'staging' ? 'staging' : '', '--remote', '--json', '--command', query,
], { encoding: 'utf8' }))
if (action === 'close') console.log(meta.changes ? 'Report closed.' : 'No open report with that id.')
else if (!results.length) console.log(action === 'games' ? 'No games counted yet.' : 'No open reports.')
else if (action === 'list') console.table(results)
else {
  const rows = new Map()
  for (const { day, name, n } of results) {
    const [kind, length, step] = name.split('-')
    const row = rows.get(`${day} ${kind} ${length}`) ?? { day, game: `${kind}, ${length}`, started: 0, 'left the Loop': 0, finished: 0 }
    row[{ start: 'started', left: 'left the Loop', finish: 'finished' }[step]] += n
    rows.set(`${day} ${kind} ${length}`, row)
  }
  console.table([...rows.values()])
}
