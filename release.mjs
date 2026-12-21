import { execFileSync } from 'node:child_process'

const branch = 'mobile/bay-exchange'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit' })
const commit = git('rev-parse', 'HEAD')

function checkSource() {
  if (git('branch', '--show-current') !== branch) throw Error(`Switch to ${branch} to deploy.`)
  if (git('status', '--porcelain', '--', '.', ':(exclude)trailer/'))
    throw Error('Commit your changes before deploying.')
  if (git('ls-remote', 'origin', `refs/heads/${branch}`).split(/\s/)[0] !== commit)
    throw Error(`Your checkout must match origin/${branch}.`)
}

checkSource()
for (const task of ['lint', 'test', 'build', 'test:ui', 'test:cloud']) run('npm', 'run', task)
checkSource()
// Routing switches on the code prefix even when new object creation is disabled.
const [check] = JSON.parse(execFileSync('wrangler', [
  'd1', 'execute', 'ROOMS', '--remote', '--json', '--command',
  "SELECT COUNT(*) AS conflicts FROM exchange_rooms WHERE code GLOB '1*'",
], { encoding: 'utf8' }))
if (check?.results?.[0]?.conflicts !== 0) throw Error('Check legacy room codes before enabling object routing.')
run('wrangler', 'd1', 'migrations', 'apply', 'ROOMS', '--remote')
run('wrangler', 'deploy', '--tag', commit.slice(0, 12))
