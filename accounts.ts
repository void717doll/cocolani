import { validColour, validFace } from './src/colours.ts'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { items } from './src/items.ts'
import type { GameState } from './src/state.ts'

export const sessionSeconds = 7 * 24 * 60 * 60

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

const derive = promisify(scrypt)
export const playerName = /^[a-z0-9_\p{Script=Arabic}]{3,24}$/u

export function nameError(name: string) {
  if (!name) return 'Missing data'
  if (name.includes('@')) return 'No email address is permitted as a username.'
  if (name.length < 3) return 'Username is too short. Minimum of 3 is required.'
  if (name.length > 24) return 'Username is too long. Maximum of 24 is required.'
  if (!playerName.test(name)) return 'Invalid characters in username. Please use only standard characters, no spaces are permitted'
}
const inventory = new Map(items.map(item => [item.id, item]))

type Appearance = {look: string, face: string}

type Profile = GameState & {
  onboarded?: boolean
  scores: Record<string, number>
  blocked: string[]
  friends: string[]
  requests: string[]
  gems: number
  day: string
  lastGem: Record<string, number>
}

function fresh(): Profile {
  return {
    look: '1M', coins: 500, owned: [], equipped: {}, decor: [],
    scores: {}, blocked: [], friends: [], requests: [], gems: 0, day: '', lastGem: {},
  }
}

function give(from: Profile, to: Profile, id: string) {
  const item = inventory.get(id)
  if (!item || !from.owned.includes(id) || to.owned.includes(id)) throw Error('That trade is no longer possible.')
  from.owned.splice(from.owned.indexOf(id), 1)
  from.decor = from.decor.filter(piece => piece.id !== id)
  if (item.slot !== 'decor' && from.equipped[item.slot] === id) delete from.equipped[item.slot]
  to.owned.push(id)
}

export function openAccounts(path = process.env.COCOLANI_DB || join(homedir(), '.local/share/cocolani/accounts.sqlite')) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS players (
      name TEXT PRIMARY KEY, salt TEXT NOT NULL, verifier BLOB NOT NULL, profile TEXT NOT NULL,
      suspended INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS administrators (
      name TEXT PRIMARY KEY REFERENCES players(name) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, name TEXT NOT NULL REFERENCES players(name), expires INTEGER NOT NULL
    );
    CREATE TRIGGER IF NOT EXISTS revoke_sessions AFTER UPDATE OF suspended, verifier ON players
    BEGIN
      DELETE FROM sessions WHERE name=NEW.name;
    END;
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, sender TEXT NOT NULL, recipient TEXT NOT NULL,
      body TEXT NOT NULL, sent INTEGER NOT NULL, report INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, recipient TEXT NOT NULL,
      offered TEXT NOT NULL, wanted TEXT NOT NULL, UNIQUE(sender, recipient)
    );
  `)

  function read(name: string): Profile {
    const row = db.prepare('SELECT profile FROM players WHERE name=? AND suspended=0').get(name)
    if (!row) throw Error('Player unavailable.')
    return JSON.parse(String(row.profile))
  }

  function write(name: string, profile: Profile) {
    db.prepare('UPDATE players SET profile=? WHERE name=?').run(JSON.stringify(profile), name)
  }

  function transaction<T>(fn: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }

  async function login(name: string, password: string, create: boolean, appearance?: Appearance) {
    if (typeof name !== 'string' || !playerName.test(name) || typeof password !== 'string' ||
        password.length < 8 || password.length > 128) throw Error('Use a name of 3–24 letters, digits or underscores and a password of 8–128 characters.')
    const row = db.prepare('SELECT salt, verifier, suspended FROM players WHERE name=?').get(name)
    const salt = row ? String(row.salt) : randomBytes(16).toString('hex')
    const verifier = await derive(password, salt, 64) as Buffer
    if (create) {
      const profile = fresh()
      if (appearance) {
        if (!validFace(appearance.look, appearance.face)) throw Error('Invalid character.')
        profile.look = appearance.look
        profile.face = appearance.face
        profile.onboarded = true
      }
      const result = db.prepare('INSERT OR IGNORE INTO players(name,salt,verifier,profile) VALUES(?,?,?,?)')
        .run(name, salt, verifier, JSON.stringify(profile))
      if (!result.changes) throw Error('Name already in use.')
    } else if (!row || row.suspended || !timingSafeEqual(verifier, row.verifier as Uint8Array)) {
      throw Error('Unable to sign in.')
    }
    return salt
  }

  function session(token: string) {
    if (!token) return null
    const row = db.prepare(`SELECT name FROM sessions JOIN players USING(name)
      WHERE digest=? AND expires>? AND suspended=0`).get(digest(token), Date.now())
    return row ? String(row.name) : null
  }

  function logout(token: string) {
    if (token) db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(token))
  }

  function issue(name: string, oldToken: string) {
    logout(oldToken)
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    const token = randomBytes(32).toString('hex')
    db.prepare('INSERT INTO sessions(digest,name,expires) VALUES(?,?,?)')
      .run(digest(token), name, Date.now() + sessionSeconds * 1000)
    return token
  }

  async function signIn(name: string, password: string, create: boolean, oldToken: string, appearance?: Appearance) {
    const salt = await login(name, password, create, appearance)
    return transaction(() => {
      // credentials and suspension can change while scrypt runs.
      if (!db.prepare('SELECT 1 FROM players WHERE name=? AND salt=? AND suspended=0').get(name, salt)) {
        throw Error('Unable to sign in.')
      }
      return issue(name, oldToken)
    })
  }

  async function changePassword(token: string, password: string, newPassword: string) {
    const name = session(token)
    if (!name) throw Error('Sign in first.')
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      throw Error('Use a password of 8–128 characters.')
    }
    await login(name, password, false)
    const salt = randomBytes(16).toString('hex')
    const verifier = await derive(newPassword, salt, 64) as Buffer
    return transaction(() => {
      if (session(token) !== name) throw Error('Sign in first.')
      db.prepare('UPDATE players SET salt=?, verifier=? WHERE name=?').run(salt, verifier, name)
      return issue(name, token)
    })
  }

  function summary(name: string) {
    const { lastGem, ...profile } = read(name)
    const mail = db.prepare('SELECT id,sender,body,sent FROM messages WHERE recipient=? AND report=0 ORDER BY id DESC LIMIT 40').all(name)
    const offers = db.prepare('SELECT * FROM offers WHERE sender=? OR recipient=? ORDER BY id DESC').all(name, name)
    return { name, ...profile, mail, offers }
  }

  function update(name: string, data: Record<string, unknown>, room: string) {
    return transaction(() => {
      const p = read(name)
      const id = String(data.item)
      const item = inventory.get(id)
      if (data.type === 'buy') {
        if (!item || p.owned.includes(id) || p.coins < item.price) throw Error('Unable to buy this item.')
        p.coins -= item.price
        p.owned.push(id)
      } else if (data.type === 'look') {
        if (!['1M','1F','2M','2F'].includes(String(data.look))) throw Error('Invalid character.')
        for (const part of ['mask', 'limbs'] as const) {
          const colour = data[part]
          if (colour === undefined) continue
          if (!validColour(colour)) throw Error('Invalid colour.')
          p[part] = colour
        }
        if (p.look !== data.look) delete p.face
        p.look = String(data.look)
        p.onboarded = true
      } else if (data.type === 'gem') {
        const now = Date.now()
        if (!room || room.startsWith('home') || now - (p.lastGem[room] ?? 0) < 25000) throw Error('Wait for the next gem.')
        const day = new Date().toDateString()
        if (day !== p.day) { p.day = day; p.gems = 0 }
        p.lastGem[room] = now
        if (p.gems < 9 && ++p.gems === 9) p.coins += 100
        p.coins += 15
      } else if (data.type === 'score') {
        const game = String(data.game)
        const value = Number(data.value)
        if (!Number.isSafeInteger(value) || value < 0 || value > 100000000) throw Error('Invalid score.')
        p.scores[game] = Math.max(p.scores[game] || 0, value)
        if (data.won === true) p.coins += 25
      } else if (data.type === 'deleteMail') {
        db.prepare('DELETE FROM messages WHERE recipient=? AND id=? AND report=0').run(name, Number(data.id))
      } else {
        if (!item || !p.owned.includes(id)) throw Error('Item unavailable.')
        if (data.type === 'equip' && item.slot !== 'decor') {
          if (p.equipped[item.slot] === id) delete p.equipped[item.slot]
          else p.equipped[item.slot] = id
        } else if ((data.type === 'place' || data.type === 'pack') && item.slot === 'decor') {
          p.decor = p.decor.filter(piece => piece.id !== id)
          if (data.type === 'place') {
            const { x, y } = data
            if (typeof x !== 'number' || typeof y !== 'number' || !(x >= 0 && x <= 900 && y >= 0 && y <= 500)) throw Error('Invalid location.')
            p.decor.push({ id, x, y })
          }
        } else throw Error('Unknown action.')
      }
      write(name, p)
    })
  }

  function social(name: string, data: Record<string, unknown>) {
    return transaction(() => {
      const p = read(name)
      const offer = data.type === 'accept' || data.type === 'cancel'
        ? db.prepare('SELECT * FROM offers WHERE id=? AND (sender=? OR recipient=?)').get(Number(data.id), name, name)
        : undefined
      if (data.type === 'accept' || data.type === 'cancel') {
        if (!offer || (data.type === 'accept' && offer.recipient !== name)) throw Error('Offer unavailable.')
        db.prepare('DELETE FROM offers WHERE id=?').run(offer.id)
      }
      const target = offer ? String(offer.sender === name ? offer.recipient : offer.sender) : String(data.target)
      if (!playerName.test(target) || target === name) throw Error('Choose another player.')
      if (data.type === 'cancel') return target
      const peer = read(target)
      if (data.type === 'block' || data.type === 'unfriend') {
        p.friends = p.friends.filter(n => n !== target)
        peer.friends = peer.friends.filter(n => n !== name)
        p.requests = p.requests.filter(n => n !== target)
        peer.requests = peer.requests.filter(n => n !== name)
        if (data.type === 'block' && !p.blocked.includes(target)) {
          p.blocked.push(target)
          db.prepare('DELETE FROM offers WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)').run(name,target,target,name)
        }
      } else if (data.type === 'unblock') {
        p.blocked = p.blocked.filter(n => n !== target)
      } else if (data.type === 'report' || data.type === 'mail') {
        if (data.type === 'mail' && (p.blocked.includes(target) || peer.blocked.includes(name))) throw Error('Player unavailable.')
        if (typeof data.body !== 'string' || !data.body.trim() || data.body.length > 240) throw Error('Enter a message of up to 240 characters.')
        db.prepare('INSERT INTO messages(sender,recipient,body,sent,report) VALUES(?,?,?,?,?)')
          .run(name, target, data.body.trim(), Date.now(), Number(data.type === 'report'))
        if (data.type === 'report') return ''
      } else if (p.blocked.includes(target) || peer.blocked.includes(name)) throw Error('Player unavailable.')
      else if (data.type === 'friend') {
        if (p.requests.includes(target)) {
          p.requests = p.requests.filter(n => n !== target)
          p.friends.push(target)
          peer.friends.push(name)
        } else if (!peer.requests.includes(name) && !p.friends.includes(target)) peer.requests.push(name)
      } else if (data.type === 'offer') {
        const giveId = String(data.item)
        const wantId = String(data.want)
        if (!p.owned.includes(giveId) || peer.owned.includes(giveId) || !peer.owned.includes(wantId) || p.owned.includes(wantId)) throw Error('Both players must own different items.')
        db.prepare('INSERT OR REPLACE INTO offers(sender,recipient,offered,wanted) VALUES(?,?,?,?)').run(name,target,giveId,wantId)
      } else if (offer && data.type === 'accept') {
        give(peer, p, String(offer.offered))
        give(p, peer, String(offer.wanted))
        db.prepare('DELETE FROM offers WHERE (sender=? AND offered=?) OR (sender=? AND offered=?)').run(name,offer.wanted,target,offer.offered)
      } else throw Error('Unknown request.')
      write(name, p)
      write(target, peer)
      return target
    })
  }

  function leaders(game: string) {
    return db.prepare("SELECT name, json_extract(profile, ?) AS score FROM players WHERE suspended=0 AND score IS NOT NULL ORDER BY score DESC, name LIMIT 10").all('$.scores.' + game)
  }

  return { db, login, signIn, session, logout, changePassword, summary, read, update, social, leaders }
}
