import type { D1Database } from '@cloudflare/workers-types'

export const addOne = `INSERT INTO tallies(day,name,n) VALUES(date('now'),?,1)
  ON CONFLICT(day,name) DO UPDATE SET n=n+1`

// A lost count is better than a failed move.
export const count = (db: D1Database, name: string) => db.prepare(addOne).bind(name).run()
  .then(() => undefined, () => console.warn('Count missed'))
