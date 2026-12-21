// Reproduce the solo playtest with the same starting seeds across rules changes.
import { botMove, createGame, dreams, jobs, play } from './src/game.ts'

const runs = []
for (let run = 0; run < 5 * jobs.length * dreams.length; run++) {
  const job = run % jobs.length
  const dream = Math.floor(run / jobs.length) % dreams.length
  let seed = (run + 1) * 7919
  const rng = (limit) => {
    seed = (seed * 16807) % 2147483647
    return seed % limit
  }
  let game = createGame([{ name: 'Sam', job, dream }])
  let rolls = 0
  let escape = 0
  let bankruptcies = 0
  for (let i = 0; i < 4000 && game.winner === null; i++) {
    const action = botMove(game)
    if (action.type === 'roll') rolls++
    if (action.type === 'restructure') bankruptcies++
    game = play(game, action, rng)
    if (game.players[0].freeAt !== null && !escape) escape = rolls
  }
  // A bankruptcy that still leaves no spare income retires the player. Anything else must finish.
  if (game.winner === null) throw Error(`Unfinished: run ${run}, ${jobs[job].name}`)
  runs.push({ job, escape, rolls, bankruptcies, won: game.winner === 0,
    incomeWin: game.players[0].lastChange?.action !== 'dream' })
}

function percentiles(values) {
  values.sort((a, b) => a - b)
  return values.length ? [0.1, 0.5, 0.9].map((p) => values[Math.floor(values.length * p)]).join(' / ') : 'none'
}

console.table(
  [-1, ...jobs.keys()].map((job) => {
    const group = runs.filter((r) => job === -1 || r.job === job)
    const wins = group.filter((r) => r.won)
    return {
      profession: jobs[job]?.name ?? 'All',
      games: group.length,
      'escape p10 / 50 / 90': percentiles(wins.map((r) => r.escape)),
      'finish p10 / 50 / 90': percentiles(wins.map((r) => r.rolls)),
      'income wins': wins.filter((r) => r.incomeWin).length,
      'dream wins': wins.filter((r) => !r.incomeWin).length,
      retired: group.length - wins.length,
      bankruptcies: group.reduce((sum, r) => sum + r.bankruptcies, 0),
    }
  }),
)
