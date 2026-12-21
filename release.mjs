import { execFileSync } from 'node:child_process'
import { loadEnv } from 'vite'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit' })
const phase = process.argv[2]
if (process.argv.length !== 3 || !['staging', 'prepare', 'live'].includes(phase))
  throw Error('Choose a target: npm run deploy -- staging | prepare | live')

const staging = phase === 'staging'
const branch = staging ? git('branch', '--show-current') : 'mobile/bay-exchange'
const commit = git('rev-parse', 'HEAD')
const environment = ['--env', staging ? 'staging' : '']
const tag = `${commit.slice(0, 12)}-${phase}`
const deploy = ['deploy', ...environment, '--tag', tag]
if (phase === 'live') deploy.push('--var', 'LIVE_ROOMS:on', '--var', 'LIVE_SOCKETS:on', '--var', 'TABLE_CHAT:preset')

function checkSource() {
  if (!branch || branch === 'main' || git('branch', '--show-current') !== branch || git('rev-parse', 'HEAD') !== commit)
    throw Error(`Use the reviewed ${branch} checkout, not main or detached HEAD.`)
  if (loadEnv('production', process.cwd()).VITE_ROOM_ORIGIN)
    throw Error('Unset VITE_ROOM_ORIGIN. Web builds must use their own room service.')
  if (git('status', '--porcelain', '--', '.', ':(exclude)trailer/'))
    throw Error('Commit your changes before deploying.')
  if (git('ls-remote', 'origin', `refs/heads/${branch}`).split(/\s/)[0] !== commit)
    throw Error(`Your checkout must match origin/${branch}.`)
}

async function deployedTag(name) {
  const response = await fetch(`https://${name}.azhrr-khan-3557440.workers.dev/health`, {
    signal: AbortSignal.timeout(15000), redirect: 'error',
  })
  if (!response.ok || (await response.json()).status !== 'ok') throw Error(`Check ${name} health before proceeding.`)
  return response.headers.get('X-Capital-Bay-Release')
}

checkSource()
for (const task of ['lint', 'test', 'build', 'test:ui', 'test:cloud']) run('npm', 'run', task)
run('wrangler', ...deploy, '--dry-run')
checkSource()
if (!staging) {
  // A PR merge can change the commit ID without changing the tested files.
  const staged = (await deployedTag('capital-bay-staging'))?.match(/^([a-f0-9]{12})-staging$/)
  if (!staged || git('rev-parse', `${staged[1]}^{tree}`) !== git('rev-parse', `${commit}^{tree}`))
    throw Error('Stage this exact source tree before promoting it.')
  const current = await deployedTag('capital-bay')
  if (phase === 'live' && current !== `${commit.slice(0, 12)}-prepare` && !current?.endsWith('-live'))
    throw Error('Provision GameRoom with prepare before enabling new live tables.')
  if (phase === 'prepare' && current?.endsWith('-live'))
    throw Error('Live tables already exist. Do not disable them during an ordinary update.')
  const [check] = JSON.parse(execFileSync('wrangler', [
    'd1', 'execute', 'ROOMS', ...environment, '--remote', '--json', '--command',
    "SELECT COUNT(*) AS conflicts FROM exchange_rooms WHERE code GLOB '1*'",
  ], { encoding: 'utf8' }))
  if (check?.results?.[0]?.conflicts !== 0) throw Error('Check legacy room codes before enabling object routing.')
}
run('wrangler', 'd1', 'migrations', 'apply', 'ROOMS', ...environment, '--remote')
run('wrangler', ...deploy)
console.log(`Check the ${tag} release with npm run smoke:web -- ${phase}`)
