import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import type { APIRequestContext, Page } from '@playwright/test'
import type { Snapshot } from '../src/room'
import type { ChatPage, ChatAction } from '../src/chat'
import { play } from '../src/game.ts'
import { practiceDeal } from '../src/practice.ts'

// Intercept the request itself for the disconnect and lost-response scenarios.
test.use({ serviceWorkers: 'block' })

function api(request: APIRequestContext) {
  const post = async (path: string, data: object, token = '', status = 200) => {
    const response = await request.post(`/api/${path}`, { data, headers: { Authorization: `Bearer ${token}` } })
    expect(response.status()).toBe(status)
    return response.json()
  }
  const enter = async (name: string, code?: string) =>
    post('room', { action: code ? 'join' : 'create', profile: { name, dream: 1, job: -1 }, code }) as Promise<{
      token: string; snapshot: Snapshot
    }>
  return { post, enter }
}

async function rejoin(page: Page, code: string, token: string) {
  await page.addInitScript(ticket => {
    localStorage.setItem('bay.exchange.seat.v2', JSON.stringify(ticket))
  }, { code, token })
  await page.goto('/')
  await page.getByRole('button', { name: `Rejoin ${code}` }).click()
}

test('live chat replaces polling, survives an unconfirmed send and honours a block after rejoin', async ({ request, page }) => {
  const { enter, post } = api(request)
  const host = await enter('Ana')
  const { code } = host.snapshot
  const guest = await enter('Ben', code)
  const syncs: string[] = []
  page.on('request', req => {
    if (req.url().endsWith('/api/room')) syncs.push(req.postDataJSON().action)
  })
  await rejoin(page, code, guest.token)
  const button = (name: string | RegExp) => page.getByRole('button', { name })
  await button('Table chat').click()
  await expect(page.locator('.chat-head')).toContainText('Live')
  syncs.length = 0
  const log = page.getByRole('log')
  const send = (phrase: number) => post('chat', { action: 'send', code, id: randomUUID(), content: { phrase } }, host.token)
  await send(0)
  await expect(log).toContainText('Ready to play!')
  let dropped = false
  await page.route('**/api/chat', async route => {
    if (dropped || route.request().postDataJSON().action !== 'send') return route.continue()
    dropped = true
    await route.fetch()
    await route.abort()
  })
  await button('Thanks!').click()
  await button('Retry').click()
  await expect(log.getByText('Thanks!')).toHaveCount(1)
  // Cross the old 1.8 second polling interval without a game request.
  await page.waitForTimeout(2000)
  expect(syncs).toEqual([])
  await button(/Options for Ana/).click()
  await button('Block player').click()
  await expect(log).not.toContainText('Ready to play!')
  await send(1)
  await page.reload()
  await button(`Rejoin ${code}`).click()
  await button('Table chat').click()
  await expect(log).toContainText('Thanks!')
  await expect(log).not.toContainText(/Ready to play|One moment/)
  await button('Chat safety and players').click()
  await button(/Ana.*blocked/).click()
  await button('Unblock player').click()
  await expect(log).toContainText('One moment')
})

test('a deferred socket falls back to HTTP and catches up without replaying the conversation', async ({ page, request }) => {
  const { enter, post } = api(request)
  const host = await enter('Ana')
  const { code } = host.snapshot
  await page.route('**/api/pass', route => route.abort())
  await rejoin(page, code, host.token)
  const guest = await enter('Ben', code)
  await expect(page.locator('.lobby-player')).toHaveCount(2)
  await page.getByRole('button', { name: 'Table chat' }).click()
  await expect(page.locator('.chat-head')).toContainText('Refreshing')
  await expect(page.getByText('Say hello to the table')).toBeVisible()
  await post('chat', { code, action: 'send', id: randomUUID(), content: { phrase: 1 } }, guest.token)
  await expect(page.getByRole('log')).toContainText('One moment', { timeout: 8000 })
  await page.unroute('**/api/pass')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.locator('.chat-head')).toContainText('Live')
  await post('chat', { code, action: 'send', id: randomUUID(), content: { phrase: 2 } }, guest.token)
  await expect(page.getByRole('log')).toContainText('Nice move!')
  await expect(page.getByRole('log').getByText('One moment')).toHaveCount(1)
})

test('retrying a failed report sends the report, not just a page refresh', async ({ page, request }) => {
  const { enter, post } = api(request)
  const host = await enter('Ana')
  const { code } = host.snapshot
  const guest = await enter('Ben', code)
  await post('chat', { code, action: 'send', content: { phrase: 1 }, id: randomUUID() }, host.token)
  await rejoin(page, code, guest.token)
  let attempts = 0
  await page.route('**/api/chat', route => {
    if (route.request().postDataJSON().action === 'report' && ++attempts === 1)
      return route.fulfill({ status: 503, json: { error: 'Report not confirmed.' } })
    return route.continue()
  })
  const button = (name: string | RegExp) => page.getByRole('button', { name })
  await button('Table chat').click()
  await button(/Options for Ana/).click()
  await button('Report message').click()
  await button('Retry').click()
  await expect(page.locator('.chat-notice')).toContainText('Report received')
  expect(attempts).toBe(2)
  const reports = await post('moderate', { action: 'queue' }, process.env.TEST_REVIEWER!)
  const report = reports.find((item: { code: string }) => item.code === code)
  expect(report.evidence).toBe('One moment')
  await post('moderate', { action: 'dismiss', id: report.id }, process.env.TEST_REVIEWER!)
})

test('a supervised composer appears only after accepting rules and clears on revocation', async ({ page, request }) => {
  const { enter, post } = api(request)
  const { snapshot, token } = await enter('Ana')
  const { code } = snapshot
  const reviewer = process.env.TEST_REVIEWER!
  await rejoin(page, code, token)
  await page.getByRole('button', { name: 'Table chat' }).click()
  await expect(page.locator('.chat-head')).toContainText('Live')
  const input = page.getByLabel('Message the table')
  await expect(input).toHaveCount(0)
  await post('moderate', { code, target: 0, action: 'invite' }, reviewer)
  await page.getByText('Supervised text pilot').click()
  await page.getByRole('button', { name: 'Accept rules and enable text' }).click()
  await input.fill('Can we agree on $200?')
  await page.setViewportSize({ width: 320, height: 350 })
  await expect(input).toBeInViewport({ ratio: 1 })
  const submit = page.getByRole('button', { name: 'Send message' })
  await expect(submit).toBeInViewport({ ratio: 1 })
  await submit.click()
  await expect(page.getByRole('log')).toContainText('Can we agree on $200?')
  await post('moderate', { code, target: 0, action: 'revoke' }, reviewer)
  await expect(input).toHaveCount(0)
  await expect(page.getByRole('log')).not.toContainText('$200')
})

test('discussing the house keeps Ben’s worksheet private and restores only an active offer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const game = practiceDeal('referral')
  const code = '1TESTBAY'
  const snapshot: Snapshot = {
    code, version: 1, profiles: game.players, seat: 1, game, idle: false,
    lab: false, listed: false, live: { sockets: false, chat: true },
  }
  const moves: string[] = []
  const sent: object[] = []
  await page.route('**/api/room', route => {
    const { action } = route.request().postDataJSON()
    if (action !== 'sync') moves.push(action)
    return route.fulfill({ json: { snapshot } })
  })
  await page.route('**/api/chat', route => {
    const data = route.request().postDataJSON()
    if (data.action === 'send') sent.push(data)
    return route.fulfill({ json: {
      messages: [], more: false, cursor: 0, revision: 0, blocked: [], silenced: [], mode: 'preset',
    } })
  })
  await page.addInitScript(() => localStorage.setItem('bay.deal-practice.v1', JSON.stringify({ personal: true })))
  await rejoin(page, code, 'local')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.locator('.deal-offer').click()
  await page.getByLabel('Smallest bank loan').fill('4567')
  await button('Discuss this deal').click()
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await button('Deal talk').click()
  await button('Would you take less?').click()
  await expect.poll(() => sent.length).toBe(1)
  expect(sent[0]).toEqual({ action: 'send', code, content: { phrase: 5 }, deal: game.deal!.id, id: expect.any(String) })
  await button('Return to offer').click()
  await expect(page.getByLabel('Smallest bank loan')).toHaveValue('4567')
  await expect(button('Discuss this deal')).toBeFocused()
  await button('Back').click()
  await button('Suggest a lower fee').click()
  await page.getByLabel('Referral fee').fill('200')
  await button('Discuss this deal').click()
  await button('Return to offer').click()
  await expect(page.getByLabel('Referral fee')).toHaveValue('200')
  await button('Discuss this deal').click()
  snapshot.version++
  snapshot.game = play(game, { type: 'pass' })
  await expect(page.locator('.chat-turn')).toContainText('This offer has ended.')
  await button('Back to board').click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  expect(moves).toEqual([])
})

test('a supervised text seat cannot expose its messages to a family seat', async ({ request }) => {
  const { post, enter } = api(request)
  const host = await enter('Ana')
  const { code } = host.snapshot
  expect(code).toMatch(/^1/)
  const reviewer = process.env.TEST_REVIEWER!
  const chat = (token: string, command: ChatAction, status = 200) => post('chat', { code, ...command }, token, status)
  const read = (token: string) => chat(token, { action: 'page' }) as Promise<ChatPage>
  const hello: ChatAction = { action: 'send', id: randomUUID(), content: { phrase: 0 } }
  await chat(host.token, hello)
  const guest = await enter('Ben', code)
  const third = await enter('MyCustomName', code)
  expect(third.snapshot.profiles[2].name).not.toBe('MyCustomName')
  expect((await read(guest.token)).messages).toEqual([])
  await post('moderate', { action: 'queue' }, host.token, 403)
  const text: ChatAction = { action: 'send', id: randomUUID(), content: { text: 'What about the loan?' } }
  await chat(host.token, text, 422)
  for (const [target, token] of [host.token, guest.token].entries()) {
    await post('moderate', { action: 'invite', code, target }, reviewer)
    await chat(token, text, 422)
    await chat(token, { action: 'rules', accept: true })
  }
  await chat(host.token, { ...text, content: { text: 'hello@example.net' } }, 422)
  await chat(host.token, text)
  await chat(host.token, text)
  expect((await read(guest.token)).messages).toHaveLength(1)
  expect((await read(third.token)).messages).toEqual([])
  await chat(third.token, { action: 'report', target: 0, seq: 2, reason: 'Spam' }, 422)
  await chat(guest.token, { action: 'report', target: 0, seq: 2, reason: 'Spam' })
  const reports = await post('moderate', { action: 'queue' }, reviewer)
  const report = reports.find((r: { code: string }) => r.code === code)
  expect(report.evidence).toBe('What about the loan?')
  await post('moderate', { action: 'remove', id: report.id }, reviewer)
  expect((await read(guest.token)).messages).toEqual([])
  await chat(guest.token, { action: 'silence', target: 0, enabled: true }, 422)
  await chat(host.token, { action: 'silence', target: 1, enabled: true })
  await chat(guest.token, hello, 422)
  const synced = await post('room', { code, action: 'sync', version: -1 }, guest.token)
  expect(synced.snapshot.version).toBe(3)
  expect(synced.snapshot.idle).toBe(false)
})

test('only one concurrent join gets the last seat and only one move commits', async ({ request }) => {
  const { enter, post } = api(request)
  const host = await enter('Ana')
  const { code } = host.snapshot
  const tokens = [host.token]
  for (const name of ['Ben', 'Ana2', 'Mae', 'Lee']) tokens.push((await enter(name, code)).token)
  const joined = await Promise.all(['Inez', 'Kai'].map(name =>
    request.post('/api/room', { data: { code, action: 'join', profile: { name, dream: 1, job: -1 } } })))
  expect(joined.map(r => r.status()).sort()).toEqual([200, 409])
  tokens.push((await joined.find(r => r.ok())!.json()).token)
  const started = await post('room', { code, action: 'start', version: 6 }, host.token)
  const token = tokens[started.snapshot.game.active]
  const moves = await Promise.all([0, 1].map(() => request.post('/api/room', {
    data: { code, action: 'move', version: 7, move: { type: 'roll' } },
    headers: { Authorization: `Bearer ${token}` },
  })))
  expect(moves.map(r => r.status()).sort()).toEqual([200, 409])
  const state = await post('room', { code, action: 'sync', version: -1 }, host.token)
  expect(state.snapshot.game.decks).toEqual({})
  expect(state.snapshot.version).toBe(8)
  expect(state.snapshot).not.toHaveProperty('seats')
})

test('a host can leave the lobby and a game without stranding the table or its chat', async ({ page, browser, request }) => {
  const { enter, post } = api(request)
  // Create this seat through the form, which must not reappear after leaving.
  await page.goto('/')
  await page.getByRole('button', { name: /^Play online/ }).click()
  await page.getByLabel('Your name').fill('Ana')
  await page.locator('form .primary').click()
  const code = (await page.locator('.code').innerText()).trim()
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem('bay.exchange.seat.v2')!).token)
  const ben = await enter('Ben', code)
  const lee = await enter('Lee', code)
  const send = (token: string, phrase: number) =>
    post('chat', { code, action: 'send', id: randomUUID(), content: { phrase } }, token)
  await send(token, 0)
  await send(lee.token, 1)
  const other = await browser.newPage({ serviceWorkers: 'block' })
  await rejoin(other, code, ben.token)
  await other.getByRole('button', { name: 'Table chat' }).click()
  await expect(other.locator('.chat-head')).toContainText('Live')
  await other.getByRole('button', { name: 'Close chat' }).click()
  await expect(page.locator('.lobby-player')).toHaveCount(3)
  await page.getByText('Leave table').click()
  await expect(page.locator('.leave-table')).toContainText('Ben becomes the host.')
  await page.getByRole('button', { name: 'Give up my seat' }).click()
  await expect(page.getByRole('button', { name: /^Play online/ })).toBeVisible()
  await expect(page.getByRole('button', { name: `Rejoin ${code}` })).toHaveCount(0)
  // Ben moves up to seat 0. His socket reconnects there and Lee's message still belongs to Lee.
  await expect(other.locator('.lobby-player').first()).toContainText('Ben (you)')
  await other.getByRole('button', { name: 'Table chat' }).click()
  await expect(other.locator('.chat-head')).toContainText('Live')
  const log = other.getByRole('log')
  await expect(log).not.toContainText('Ready to play!')
  await expect(log.locator('.chat-line').first()).toContainText('Lee')
  await send(lee.token, 2)
  await expect(log).toContainText('Nice move!')
  await other.getByRole('button', { name: 'Close chat' }).click()
  await other.getByRole('button', { name: 'Start game' }).click()
  await other.getByRole('button', { name: /^Players/ }).click()
  await other.getByText('Leave table').click()
  await other.getByRole('button', { name: 'Give up my seat' }).click()
  await expect(other.getByRole('button', { name: /^Play online/ })).toBeVisible()
  const { snapshot } = await post('room', { code, action: 'sync', version: -1 }, lee.token)
  expect(snapshot.seat).toBe(1)
  expect(snapshot.game.active).toBe(1)
  expect(snapshot.game.players.map((p: { absent?: string }) => p.absent)).toEqual(['left', undefined])
  await post('room', { code, action: 'sync', version: -1 }, ben.token, 403)
  await other.close()
})

test('a bot can cover an away player, who can take the seat back', async ({ page }) => {
  const game = practiceDeal('referral')
  const code = '1TESTBAY'
  const seat = 1 - game.active
  const name = game.players[game.active].name
  const snapshot: Snapshot = {
    code, version: 1, profiles: game.players, seat, game, idle: true,
    lab: false, listed: false, live: { sockets: false, chat: false },
  }
  const sent: string[] = []
  await page.route('**/api/room', route => {
    const { action } = route.request().postDataJSON()
    if (action !== 'sync') sent.push(action)
    if (action === 'return') { delete game.players[seat].absent; game.players[seat].bot = false; snapshot.version++ }
    return route.fulfill({ json: { snapshot } })
  })
  await rejoin(page, code, 'local')
  await page.getByRole('button', { name: `Let a bot play for ${name}` }).click()
  await expect.poll(() => sent).toEqual(['cover'])
  Object.assign(game.players[seat], { bot: true, absent: 'away' })
  snapshot.version++
  await page.getByRole('button', { name: 'Take back my seat' }).click()
  await expect(page.locator('.seat-away')).toHaveCount(0)
  expect(sent).toEqual(['cover', 'return'])
})

test('a crash report accepts a code location and nothing else', async ({ request }) => {
  const send = (data: object) => request.post('/api/crash', { data })
  expect((await send({ name: 'TypeError', at: 'index-Ab_1.js:1:204' })).status()).toBe(204)
  expect((await send({ name: 'TypeError', at: 'Ana owes $500' })).status()).toBe(400)
  expect((await send({})).status()).toBe(400)
})

test('a game count accepts a known kind of game and nothing else', async ({ request }) => {
  const send = (data: object) => request.post('/api/count', { data })
  expect((await send({ name: 'solo-quick-start' })).status()).toBe(204)
  for (const name of ['Ana', 'solo-quick', 'online-quick-start', 7]) expect((await send({ name })).status()).toBe(400)
})
