import { validColour, validFace } from './src/colours.ts'
import { moderate } from './moderation.ts'
import { randomInt } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { nameError, openAccounts, sessionSeconds } from './accounts.ts'
import { games } from './src/games.ts'
import type { PreviewServer, ViteDevServer } from 'vite'
import { WebSocket, WebSocketServer } from 'ws'
import rooms from './src/rooms.json' with {type:'json'}
import { items } from './src/items.ts'

const slots = new Map(items.map(item => [item.id, item.slot]))

function local(req: IncomingMessage, allowMissingOrigin = false) {
  const { host, origin } = req.headers
  if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return false
  const site = req.headers['sec-fetch-site']
  if (site && site !== 'same-origin' && site !== 'none') return false
  return origin === 'http://' + host || (!origin && allowMissingOrigin)
}

function cookie(req: IncomingMessage) {
  return req.headers.cookie?.match(/(?:^|;\s*)cocolani=([a-f0-9]{64})(?:;|$)/)?.[1] ?? ''
}

function parse(text: string) {
  const data = JSON.parse(text)
  if (!data || typeof data !== 'object') return
  const { room, x, y, facing, frame, look, equipped, say, face = '', mask = '', limbs = '' } = data
  if (face !== '' && !validFace(look, face)) return
  if (!validColour(mask) || !validColour(limbs)) return
  if (typeof room !== 'string' || !Object.hasOwn(rooms, room)) return
  if (![x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 4096)) return
  if (!Number.isInteger(facing) || facing < 0 || facing > 8) return
  if (!Number.isInteger(frame) || frame < 0 || frame > (facing === 8 ? 11 : 10)) return
  if (!['1M', '1F', '2M', '2F'].includes(look)) return
  if (!equipped || typeof equipped !== 'object' || Array.isArray(equipped)) return
  if (say !== undefined && (typeof say !== 'string' || say.length > 72)) return
  const outfit: Record<string, string> = {}
  for (const slot of ['hat', 'hair', 'hand']) {
    const item = equipped[slot]
    if (item === undefined) continue
    if (slots.get(item) !== slot) return
    outfit[slot] = item
  }
  return { room, x, y, facing, frame, look, face, mask, limbs, equipped: outfit, say: say?.trim() }
}

type Snapshot = Omit<NonNullable<ReturnType<typeof parse>>, 'say'> & { id: number }

export function island(server: ViteDevServer | PreviewServer) {
  const http = server.httpServer
  if (!http) return
  const relay = new WebSocketServer({ noServer: true, maxPayload: 1024 })
  const guests = new Map<WebSocket, Snapshot>()
  const accounts = openAccounts()
  // require an existing player at startup so a new registration cannot claim admin access.
  const configured = process.env.COCOLANI_ADMIN
  const startupAdmin = configured && accounts.db.prepare('SELECT 1 FROM players WHERE name=?').get(configured)
    ? configured : null
  const role = accounts.db.prepare('SELECT 1 FROM administrators WHERE name=?')
  function isAdmin(name: string) {
    return name === startupAdmin || !!role.get(name)
  }
  const online = new Map<string, WebSocket>()
  const identities = new Map<WebSocket, string>()
  const tokens = new Map<WebSocket, string>()
  const blocked = new Map<WebSocket, string[]>()
  const invites = new Map<string, { from: string, game: string }>()
  const matches = new Map<string, string>()
  let nextId = 1
  const expiry = setInterval(checkSessions, 1000)
  expiry.unref()
  http.once('close', () => {
    clearInterval(expiry)
    for (const client of relay.clients) client.terminate()
    accounts.db.close()
  })

  function send(peer: WebSocket | undefined, packet: object) {
    if (peer?.readyState === WebSocket.OPEN && peer.bufferedAmount < 65536) peer.send(JSON.stringify(packet))
  }

  function hidden(a: WebSocket, b: WebSocket) {
    return blocked.get(a)?.includes(identities.get(b) ?? '') || blocked.get(b)?.includes(identities.get(a) ?? '')
  }

  function sync(name: string) {
    const client = online.get(name)
    if (!client) return
    const account = accounts.summary(name)
    blocked.set(client, account.blocked)
    send(client, { type: 'profile', account: { ...account, admin: isAdmin(name) } })
  }

  function endMatch(name: string) {
    const other = matches.get(name)
    if (!other) return
    matches.delete(name)
    matches.delete(other)
    send(online.get(other), { type: 'finished' })
  }

  function logout(client: WebSocket) {
    const name = identities.get(client)
    if (!name) return
    endMatch(name)
    for (const [target, invite] of invites) {
      if (target === name || invite.from === name) invites.delete(target)
    }
    online.delete(name)
    identities.delete(client)
    tokens.delete(client)
    blocked.delete(client)
  }


  function disconnect(client: WebSocket, code: number) {
    logout(client)
    client.close(code)
  }

  function checkSessions() {
    for (const [client, token] of tokens) {
      if (accounts.session(token) !== identities.get(client)) disconnect(client, 4001)
    }
  }

  let attempts = 0
  let reset = 0
  let pending = 0
  server.middlewares.use(async (req, res, next) => {
    const legacy = req.url?.match(/^\/php\/req\/(username|checkusername|plogin|register)\.php$/)?.[1]
    if (!legacy && !req.url?.startsWith('/api/')) return next()
    const action = legacy === 'plogin' ? 'login' : legacy ?? req.url!.slice(5)
    const xml = legacy === 'plogin' || legacy === 'username'
    res.setHeader('Content-Type', legacy ? (xml ? 'application/xml; charset=utf-8' :
      'application/x-www-form-urlencoded; charset=utf-8') : 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    function error(status: number, message: string) {
      res.statusCode = status
      if (legacy === 'plogin') res.end('<data><acct><err></err></acct></data>')
      else if (legacy === 'username') res.end('<error>' + message + '</error>')
      else if (legacy) res.end(new URLSearchParams({error: message}).toString())
      else res.end(JSON.stringify({ error: message }))
    }
    if (!local(req, req.method === 'GET')) return error(403, 'Local requests only.')
    const token = cookie(req)
    if (action === 'session' && req.method === 'GET') {
      res.end(JSON.stringify({ name: accounts.session(token) }))
      return
    }
    if (action === 'admin') {
      const admin = accounts.session(token)
      if (!admin || !isAdmin(admin)) return error(403, 'Administrator access required.')
      if (req.method === 'GET') {
        const population: Record<string, number> = {}
        for (const { room } of guests.values()) population[room] = (population[room] ?? 0) + 1
        res.end(JSON.stringify({
          population,
          connected: relay.clients.size,
          players: [...online.keys()].sort(),
          reports: moderate(accounts.db, admin, 'reports', []),
          audit: moderate(accounts.db, admin, 'audit', [], 100),
        }))
        return
      }
    }
    if (!legacy && !['register', 'login', 'logout', 'password', 'admin'].includes(action)) return error(404, 'Unknown endpoint.')
    if (req.method !== 'POST') return error(405, 'Use POST.')
    let replacement = ''
    if (action === 'logout') {
      accounts.logout(token)
    } else {
      const expected = legacy ? 'application/x-www-form-urlencoded' : 'application/json'
      if (req.headers['content-type']?.split(';')[0] !== expected) return error(415, 'Invalid content type.')
      let bytes = 0
      const chunks: Buffer[] = []
      try {
        for await (const chunk of req) {
          bytes += chunk.length
          if (bytes > 2048) return error(413, 'Request too large.')
          chunks.push(chunk)
        }
      } catch {
        return error(400, 'Invalid request.')
      }
      let data
      try {
        const body = Buffer.concat(chunks).toString()
        if (legacy) {
          const fields = new URLSearchParams(body)
          data = {
            name: fields.get(legacy === 'username' ? 'u' : legacy === 'plogin' ? 'usr' : 'username'),
            look: fields.get('look') ?? undefined,
            face: fields.get('face') ?? undefined,
            password: fields.get(legacy === 'plogin' ? 'pass' : 'password'),
          }
        } else data = JSON.parse(body)
        if (!data || typeof data !== 'object') return error(400, 'Invalid request.')
      } catch {
        return error(400, 'Invalid JSON.')
      }
      if (action === 'admin') {
        const admin = accounts.session(token)
        if (!admin || !isAdmin(admin)) return error(403, 'Administrator access required.')
        const { command, target, amount, reason } = data
        if (!['suspend', 'restore', 'resolve', 'grant', 'revoke'].includes(command)) return error(400, 'Invalid command.')
        if (target === admin && command === 'suspend') return error(400, 'Cannot suspend yourself.')
        const args = command === 'grant' || command === 'revoke' ? [target, amount, reason] : [target, reason]
        if (!args.every(arg => typeof arg === 'string')) return error(400, 'Invalid arguments.')
        try {
          const entry = moderate(accounts.db, admin, command, args)
          checkSessions()
          if (command === 'grant' || command === 'revoke') sync(target)
          res.end(JSON.stringify(entry))
        } catch (e) {
          if (!(e instanceof Error) || 'code' in e) return error(500, 'Moderation unavailable.')
          return error(400, e.message)
        }
        return
      }
      if (Date.now() >= reset) {
        attempts = 0
        reset = Date.now() + 60000
      }
      if (++attempts > 30 || pending >= 4) return error(429, 'Please wait before trying again.')
      pending++
      try {
        if (action === 'password') {
          replacement = await accounts.changePassword(token, data.password, data.newPassword)
        } else {
          const name = typeof data.name === 'string' ? data.name.trim().toLowerCase() : ''
          if (legacy && action !== 'login') {
            const invalid = nameError(name)
            if (invalid) return error(400, invalid)
            if (action !== 'register') {
              if (accounts.db.prepare('SELECT 1 FROM players WHERE name=?').get(name)) {
                return error(409, 'Username already exists. Please choose another username.')
              }
              res.end(xml ? '<success>true</success>' : 'result=true')
              return
            }
          }
          const appearance = data.face === undefined && data.look === undefined ? undefined : {look:data.look, face:data.face}
          replacement = await accounts.signIn(name, data.password, action === 'register', token, appearance)
        }
      } catch (e) {
        if (!(e instanceof Error) || 'code' in e) return error(500, 'Sign-in unavailable.')
        if (legacy && e.message === 'Name already in use.') return error(409, 'Username already exists. Please choose another username.')
        return error(action === 'register' ? 400 : 401, e.message)
      } finally {
        pending--
      }
    }
    checkSessions()
    res.setHeader('Set-Cookie', `cocolani=${replacement}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${replacement ? sessionSeconds : 0}`)
    const name = accounts.session(replacement)
    if (legacy === 'register') res.end('response=true&reg=0')
    else if (legacy === 'plogin' && name) {
      const { look, face } = accounts.read(name)
      // names are validated before insertion. this port stores one character per account.
      res.end('<data><acct><usr><nm>' + name + '</nm><cl></cl><ms>' + (face ?? '') + '</ms><s>' + look[1] +
        '</s><tb>' + look[0] + '</tb></usr></acct></data>')
    } else res.end(JSON.stringify({ name }))
  })

  http.on('upgrade', (req, socket, head) => {
    if (req.url !== '/island') return
    if (!local(req) || relay.clients.size >= 64) {
      socket.destroy()
      return
    }
    relay.handleUpgrade(req, socket, head, client => {
      const id = nextId++
      let windowStart = Date.now()
      let messages = 0
      let lastChat = 0

      const token = cookie(req)
      const user = accounts.session(token)
      if (user) {
        const previous = online.get(user)
        if (previous) disconnect(previous, 4002)
        tokens.set(client, token)
        identities.set(client, user)
        online.set(user, client)
        sync(user)
      }
      let lastMessage = 0
      let round = ''
      let started = 0
      let location = ''
      const notify = (text: string) => send(client, { type: 'notice', text })

      function handle(data: Record<string, unknown>) {
        const { type } = data
        const name = identities.get(client)
        if (!name) return notify('Sign in first.')
        if (type === 'players') {
          const players = Array.from(online).filter(([n, peer]) => n !== name && !hidden(peer, client)).map(([n]) => n)
          return send(client, { type, players })
        }
        if (type === 'leaders' || type === 'round' || type === 'score') {
          const game = String(data.game)
          if (!Object.hasOwn(games, game)) return
          if (type === 'leaders') return send(client, { type, game, rows: accounts.leaders(game) })
          if (type === 'round') {
            round = game
            started = Date.now()
            return
          }
          if (round !== game || Date.now() - started < 500) return notify('No active round.')
          round = ''
        }
        if (type === 'matchInput') {
          const other = matches.get(name)
          const { x, y, up } = data
          if (other && typeof up === 'boolean' && typeof x === 'number' && typeof y === 'number' &&
              x >= 0 && x <= 640 && y >= 0 && y <= 420) {
            send(online.get(other), { type, x, y, up })
          }
          return
        }
        if (type === 'quit') return endMatch(name)
        if (type === 'invite' || type === 'join' || type === 'decline' || type === 'stock') {
          const target = String(data.target)
          const other = online.get(target)
          if (!other || other === client || hidden(client, other)) return notify('Player unavailable.')
          if (type === 'stock') return send(client, { type, target, owned: accounts.read(target).owned })
          if (matches.has(name) || matches.has(target)) return notify('Already in a match.')
          if (type === 'invite') {
            if (data.game !== 'war' && data.game !== 'backgammon') return
            invites.set(target, { from: name, game: data.game })
            send(other, { type, from: name, game: data.game })
            return notify('Invitation sent.')
          }
          const pending = invites.get(name)
          if (pending?.from !== target) return notify('Invitation expired.')
          invites.delete(name)
          if (type === 'decline') return send(other, { type: 'notice', text: 'Invitation declined.' })
          matches.set(name, target)
          matches.set(target, name)
          const seed = randomInt(1, 2147483647)
          send(other, { type: 'match', seat: 0, seed, game: pending.game, opponent: name })
          return send(client, { type: 'match', seat: 1, seed, game: pending.game, opponent: target })
        }
        if (['offer','cancel','accept','friend','unfriend','block','unblock','mail','report'].includes(String(type))) {
          if (type === 'mail' || type === 'report') {
            if (Date.now() - lastMessage < 1000) return notify('Please wait before sending another message.')
            lastMessage = Date.now()
          }
          const otherName = accounts.social(name, data)
          if (type === 'block') {
            const other = online.get(otherName)
            if (matches.get(name) === otherName) endMatch(name)
            if (other) {
              send(client, { id: guests.get(other)?.id, left: true })
              send(other, { id, left: true })
            }
          }
          sync(otherName)
          notify(type === 'friend' ? 'Friend request updated.' : type === 'report' ? 'Report saved for review.' : 'Done.')
        } else accounts.update(name, data, location)
        sync(name)
      }

      function leave() {
        const previous = guests.get(client)
        guests.delete(client)
        if (!previous) return
        for (const [peer, guest] of guests) {
          if (guest.room === previous.room) send(peer, { id, left: true })
        }
      }

      client.on('close', () => { leave(); logout(client) })
      client.on('error', () => client.terminate())
      client.on('message', (raw, binary) => {
        if (client.readyState !== WebSocket.OPEN) return
        if (user && accounts.session(token) !== user) return disconnect(client, 4001)
        const now = Date.now()
        if (now - windowStart >= 1000) {
          windowStart = now
          messages = 0
        }
        if (binary || ++messages > 40) return client.close(1008)
        let packet
        try {
          const request = JSON.parse(raw.toString())
          if (typeof request?.type === 'string') {
            try {
              handle(request)
            } catch (error) {
              notify(error instanceof Error && !('code' in error) ? error.message : 'Unable to save changes.')
              const name = identities.get(client)
              if (name) sync(name)
            }
            return
          }
          packet = parse(raw.toString())
        } catch {
          return client.close(1007)
        }
        if (!packet) return
        const { say, ...state } = packet
        location = state.room
        const joining = guests.get(client)?.room !== state.room
        if (joining) leave()
        if (/^home_.*_interior$/.test(state.room)) return
        const snapshot = { ...state, id, name: identities.get(client) }
        const chat = say && now - lastChat >= 750
        if (chat) lastChat = now
        for (const [peer, guest] of guests) {
          if (peer === client || guest.room !== state.room || hidden(client, peer)) continue
          if (joining) send(client, guest)
          send(peer, chat ? { ...snapshot, say } : snapshot)
        }
        guests.set(client, snapshot)
      })
    })
  })
}
