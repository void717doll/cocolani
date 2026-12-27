import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { WebSocket } from 'ws'
import { island } from '../server.ts'
import { openAccounts } from '../accounts.ts'

test('local sessions persist, rotate and disconnect invalidated sockets', { timeout: 15000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cocolani-auth-'))
  const file = join(dir, 'accounts.sqlite')
  const previous = process.env.COCOLANI_DB
  process.env.COCOLANI_DB = file
  const accounts = openAccounts(file)
  const sockets = []
  let server
  let origin
  t.after(async () => {
    for (const client of sockets) client.terminate()
    if (server.listening) await new Promise(resolve => server.close(resolve))
    accounts.db.close()
    if (previous === undefined) delete process.env.COCOLANI_DB
    else process.env.COCOLANI_DB = previous
    rmSync(dir, { recursive: true, force: true })
  })

  async function start() {
    server = createServer()
    island({ httpServer: server, middlewares: { use(handler) { server.on('request', handler) } } })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    origin = 'http://127.0.0.1:' + server.address().port
  }

  async function request(action, cookie = '', data, from = origin) {
    const response = await fetch(origin + '/api/' + action, {
      method: action === 'session' ? 'GET' : 'POST',
      headers: { cookie, origin: from, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
    const header = response.headers.get('set-cookie')
    const body = await response.json()
    if (!response.ok) assert.equal(typeof body.error, 'string')
    return { ...body, status: response.status, cookie: header?.split(';')[0], header }
  }

  async function connect(cookie) {
    const socket = new WebSocket(origin.replace('http:', 'ws:') + '/island', { origin, headers: { cookie } })
    sockets.push(socket)
    const [raw] = await once(socket, 'message')
    const packet = JSON.parse(raw)
    assert.equal(packet.type, 'profile')
    assert.equal(packet.account.name, 'mara')
    return socket
  }

  await start()
  async function form(path, fields) {
    const response = await fetch(origin + '/php/req/' + path + '.php', {
      method: 'POST', headers: {origin}, body: new URLSearchParams(fields),
    })
    return response.text()
  }
  const username = 'جزيرة'
  assert.equal(await form('username', {u: username}), '<success>true</success>')
  assert.equal(await form('checkusername', {username}), 'result=true')
  const signup = {username, password: 'test-password', look: '2M', face: '0101039'}
  assert.match(await form('register', {...signup, look: '1F', face: '0103039'}), /Invalid/)
  assert.equal(await form('register', signup), 'response=true&reg=0')
  assert.equal(accounts.read(username).face, signup.face)
  assert.equal(accounts.read(username).onboarded, true)
  const taken = new URLSearchParams(await form('checkusername', {username}))
  assert.match(taken.get('error'), /already exists/)
  assert.match(await form('plogin', {usr: username, pass: 'test-password'}), /<nm>جزيرة<\/nm>.*<ms>0101039<\/ms>.*<tb>2<\/tb>/)
  assert.equal(await form('plogin', {usr: username, pass: 'incorrect'}), '<data><acct><err></err></acct></data>')
  assert.match(await form('username', {u: '<tag>'}), /^<error>Invalid characters/)
  const credentials = { name: 'mara', password: 'test-password' }
  assert.equal((await request('register', '', credentials, 'http://localhost:1234')).status, 403)
  assert.equal((await request('session')).name, null)
  const first = await request('register', '', credentials)
  assert.equal(first.name, 'mara')
  assert.match(first.header, /HttpOnly/)
  assert.match(first.header, /SameSite=Strict/)
  assert.match(first.header, /Max-Age=[1-9]/)
  await new Promise(resolve => server.close(resolve))
  await start()
  assert.equal((await request('session', first.cookie)).name, 'mara')
  const old = await connect(first.cookie)
  const replaced = once(old, 'close')
  const current = await connect(first.cookie)
  assert.equal((await replaced)[0], 4002)
  const second = await request('login', '', credentials)
  assert.notEqual(second.cookie, first.cookie)
  const changed = once(current, 'close')
  const password = { password: credentials.password, newPassword: 'new-password' }
  assert.equal((await request('password', first.cookie, { ...password, password: 'bad-password' })).status, 401)
  const fresh = await request('password', first.cookie, password)
  assert.equal(fresh.name, 'mara')
  assert.equal((await changed)[0], 4001)
  for (const cookie of [first.cookie, second.cookie]) assert.equal((await request('session', cookie)).name, null)
  assert.equal((await request('login', '', credentials)).status, 401)

  const loggedOut = once(await connect(fresh.cookie), 'close')
  assert.equal((await request('logout', fresh.cookie)).name, null)
  assert.equal((await loggedOut)[0], 4001)
  assert.equal((await request('session', fresh.cookie)).name, null)
  credentials.password = password.newPassword
  const next = await request('login', '', credentials)
  const suspended = once(await connect(next.cookie), 'close')
  accounts.db.exec("UPDATE players SET suspended=1 WHERE name='mara'")
  assert.equal((await suspended)[0], 4001)
  accounts.db.exec("UPDATE players SET suspended=0 WHERE name='mara'")
  assert.equal((await request('session', next.cookie)).name, null)
  const final = await request('login', '', credentials)
  accounts.db.exec('UPDATE sessions SET expires=0')
  assert.equal((await request('session', final.cookie)).name, null)
})
