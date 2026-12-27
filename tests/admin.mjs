import { once } from 'node:events'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { island } from '../server.ts'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { moderate } from '../moderation.ts'
import { openAccounts } from '../accounts.ts'

test('local moderation keeps reports private and audits successful changes', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cocolani-admin-'))
  const path = join(dir, 'test.sqlite')
  const accounts = openAccounts(path)
  t.after(() => {
    accounts.db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  function cli(...args) {
    const result = spawnSync(process.execPath, ['--experimental-strip-types', 'admin.mjs', ...args], {
      env: { ...process.env, COCOLANI_DB: path }, encoding: 'utf8',
    })
    if (result.status !== 0) throw Error(result.stderr)
    return JSON.parse(result.stdout)
  }

  await accounts.login('mara', 'test-password', true)
  await accounts.login('luna', 'test-password', true)
  accounts.social('mara', { type: 'mail', target: 'luna', body: 'hello' })
  accounts.social('mara', { type: 'report', target: 'luna', body: 'spam' })
  const reports = cli('reports')
  assert.deepEqual(reports.map(row => row.body), ['spam'])
  const id = String(reports[0].id)
  assert.throws(() => cli('resolve', '1', 'ordinary mail'), /open report not found/)
  cli('resolve', id, 'reviewed')
  assert.throws(() => cli('resolve', id, 'repeat'), /open report not found/)
  assert.deepEqual(cli('reports'), [])
  assert.deepEqual(accounts.summary('luna').mail.map(row => row.body), ['hello'])

  cli('suspend', 'luna', 'spam')
  assert.throws(() => accounts.read('luna'), /unavailable/)
  cli('restore', 'luna', 'appeal accepted')
  cli('grant', 'luna', '100', 'reward')
  cli('revoke', 'luna', '20', 'correction')
  assert.throws(() => cli('grant', 'luna', '-1', 'invalid'), /positive integer/)
  assert.throws(() => cli('grant', 'luna', '5', ' '), /reason/)
  assert.throws(() => cli('revoke', 'luna', '581', 'overdraw'), /balance/)
  assert.equal(accounts.read('luna').coins, 580)
  const audit = cli('audit')
  assert.deepEqual(audit.map(row => row.action), ['revoke', 'grant', 'restore', 'suspend', 'resolve'])
  assert.equal(audit[0].delta, -20)
  assert.equal(audit[0].reason, 'correction')
})

test('dashboard requires an existing admin session and moderates online players', { timeout: 15000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cocolani-dashboard-'))
  const original = { COCOLANI_ADMIN: process.env.COCOLANI_ADMIN, COCOLANI_DB: process.env.COCOLANI_DB }
  process.env.COCOLANI_DB = join(dir, 'dashboard.sqlite')
  const accounts = openAccounts()
  let server
  let origin
  let client
  t.after(async () => {
    client?.terminate()
    if (server?.listening) await new Promise(resolve => server.close(resolve))
    accounts.db.close()
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    rmSync(dir, { recursive: true, force: true })
  })

  async function start(name) {
    if (server) await new Promise(resolve => server.close(resolve))
    if (name) process.env.COCOLANI_ADMIN = name
    else delete process.env.COCOLANI_ADMIN
    server = createServer()
    island({ httpServer: server, middlewares: { use(handler) { server.on('request', handler) } } })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    origin = 'http://127.0.0.1:' + server.address().port
  }

  function request(cookie, data, from = origin) {
    return fetch(origin + '/api/admin', {
      method: data ? 'POST' : 'GET',
      headers: { origin: from, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
  }

  await start('mara')
  const admin = 'cocolani=' + await accounts.signIn('mara', 'test-password', true, '')
  const player = 'cocolani=' + await accounts.signIn('luna', 'test-password', true, '')
  assert.equal((await request(admin)).status, 403)
  await start()
  assert.equal((await request(admin)).status, 403)
  assert.throws(() => moderate(accounts.db, 'operator', 'promote', ['missing', 'test']))
  moderate(accounts.db, 'operator', 'promote', ['luna', 'test'])
  assert.equal((await request(player)).status, 200)
  assert.equal((await request(player, { command: 'promote', target: 'mara', reason: 'test' })).status, 400)
  moderate(accounts.db, 'operator', 'demote', ['luna', 'test'])
  assert.equal((await request(player)).status, 403)
  await start('mara')
  const grant = { command: 'grant', target: 'luna', amount: '30', reason: 'reward' }
  assert.equal((await request('')).status, 403)
  assert.equal((await request(player, grant)).status, 403)
  assert.equal((await request(admin, grant, 'http://localhost:1234')).status, 403)
  assert.equal((await request(admin, { ...grant, reason: '' })).status, 400)
  assert.equal(accounts.read('luna').coins, 500)
  accounts.social('mara', { type: 'report', target: 'luna', body: 'spam' })

  client = new WebSocket(origin.replace('http:', 'ws:') + '/island', { origin, headers: { cookie: player } })
  await once(client, 'message')
  client.send(JSON.stringify({ room: 'jungle_village', facing: 0, frame: 0, equipped: {}, look: '1F', x: 1, y: 2 }))
  const listed = once(client, 'message')
  client.send(JSON.stringify({ type: 'players' }))
  await listed
  const dashboard = await (await request(admin)).json()
  assert.deepEqual(dashboard.population, { jungle_village: 1 })
  assert.deepEqual(dashboard.players, ['luna'])
  assert.equal(dashboard.reports[0].body, 'spam')
  const updated = once(client, 'message')
  assert.equal((await request(admin, grant)).status, 200)
  assert.equal(JSON.parse((await updated)[0]).account.coins, 530)
  const closed = once(client, 'close')
  assert.equal((await request(admin, { command: 'suspend', target: 'luna', reason: 'spam' })).status, 200)
  assert.equal((await closed)[0], 4001)
  const resolve = { command: 'resolve', target: String(dashboard.reports[0].id), reason: 'reviewed' }
  assert.equal((await request(admin, resolve)).status, 200)
  const result = await (await request(admin)).json()
  assert.deepEqual(result.reports, [])
  assert.deepEqual(result.audit.map(row => row.action), ['resolve', 'suspend', 'grant', 'demote', 'promote'])
  assert.equal(result.audit[0].operator, 'mara')
})
