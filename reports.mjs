// Review chat reports with your own Cloudflare login. No reviewer secret is needed or stored.
import { execFileSync } from 'node:child_process'

const [action = 'list', id] = process.argv.slice(2)
if (!['list', 'close'].includes(action) || (action === 'close' && !/^[0-9a-f-]{36}$/.test(id ?? '')))
  throw Error('Use: npm run reports, or npm run reports -- close <report id>')
const query = action === 'list'
  ? "SELECT id, datetime(created/1000,'unixepoch') AS reported, reason, evidence FROM chat_reports WHERE resolution IS NULL ORDER BY created LIMIT 50"
  : `UPDATE chat_reports SET resolution='dismiss', resolved=unixepoch()*1000 WHERE id='${id}' AND resolution IS NULL`
const [{ results, meta }] = JSON.parse(execFileSync('wrangler', [
  'd1', 'execute', 'ROOMS', '--env', '', '--remote', '--json', '--command', query,
], { encoding: 'utf8' }))
if (action === 'close') console.log(meta.changes ? 'Report closed.' : 'No open report with that id.')
else if (results.length) console.table(results)
else console.log('No open reports.')
