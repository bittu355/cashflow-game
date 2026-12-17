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
  for (let i = 0; i < 600 && game.winner === null; i++) {
    const action = botMove(game)
    if (action.type === 'roll') rolls++
    game = play(game, action, rng)
    if (game.players[0].freeAt !== null && !escape) escape = rolls
  }
  if (game.winner !== 0 || !escape) throw Error(`No win: run ${run}, ${jobs[job].name}`)
  runs.push({ job, escape, rolls, incomeWin: game.players[0].lastChange?.action !== 'dream' })
}

function percentiles(values) {
  values.sort((a, b) => a - b)
  return [0.1, 0.5, 0.9].map((p) => values[Math.floor(values.length * p)]).join(' / ')
}

console.table(
  [-1, ...jobs.keys()].map((job) => {
    const group = runs.filter((r) => job === -1 || r.job === job)
    return {
      profession: jobs[job]?.name ?? 'All',
      games: group.length,
      'escape p10 / 50 / 90': percentiles(group.map((r) => r.escape)),
      'finish p10 / 50 / 90': percentiles(group.map((r) => r.rolls)),
      'income wins': group.filter((r) => r.incomeWin).length,
    }
  }),
)
