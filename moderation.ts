import type { DatabaseSync } from 'node:sqlite'
import { playerName } from './accounts.ts'

function positive(value: string) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw Error('expected a positive integer')
  }
  return Number(value)
}

export function moderate(db: DatabaseSync, operator: string, command: string, args: string[], limit = -1) {
  if (command === 'reports' && !args.length) {
    return db.prepare(`SELECT id, sender, recipient, body, sent FROM messages
      WHERE report=1 ORDER BY id`).all()
  }
  db.exec(`CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY, created INTEGER NOT NULL, operator TEXT NOT NULL,
    action TEXT NOT NULL, target TEXT NOT NULL, delta INTEGER, reason TEXT NOT NULL
  )`)
  if (command === 'audit' && !args.length) {
    return db.prepare('SELECT * FROM admin_audit ORDER BY id DESC LIMIT ?').all(limit)
  }
  const coins = command === 'grant' || command === 'revoke'
  if (!coins && !['resolve', 'suspend', 'restore', 'promote', 'demote'].includes(command)) throw Error('invalid command or arguments')
  if (args.length !== (coins ? 3 : 2)) throw Error('invalid command or arguments')
  const target = args[0]
  const reason = args.at(-1)!.trim()
  if (!reason || reason.length > 240) throw Error('enter a reason of 1–240 characters')
  if (command !== 'resolve' && !playerName.test(target)) throw Error('invalid player name')

  db.exec('BEGIN IMMEDIATE')
  try {
    let delta = null
    if (command === 'resolve') {
      // report=0 is player mail. keep resolved reports out of inboxes.
      const result = db.prepare('UPDATE messages SET report=2 WHERE id=? AND report=1').run(positive(target))
      if (!result.changes) throw Error('open report not found')
    } else if (command === 'promote') {
      const result = db.prepare('INSERT OR IGNORE INTO administrators SELECT name FROM players WHERE name=? AND suspended=0').run(target)
      if (!result.changes) throw Error('player unavailable or already an administrator')
    } else if (command === 'demote') {
      const result = db.prepare('DELETE FROM administrators WHERE name=?').run(target)
      if (!result.changes) throw Error('administrator not found')
    } else if (coins) {
      delta = positive(args[1]) * (command === 'grant' ? 1 : -1)
      const row = db.prepare('SELECT profile FROM players WHERE name=?').get(target)
      if (!row) throw Error('player not found')
      const profile = JSON.parse(String(row.profile))
      const balance = profile.coins + delta
      if (!Number.isSafeInteger(balance) || balance < 0) throw Error('invalid resulting balance')
      profile.coins = balance
      db.prepare('UPDATE players SET profile=? WHERE name=?').run(JSON.stringify(profile), target)
    } else {
      const suspended = Number(command === 'suspend')
      const result = db.prepare('UPDATE players SET suspended=? WHERE name=? AND suspended<>?')
        .run(suspended, target, suspended)
      if (!result.changes) throw Error('player not found or status unchanged')
    }
    const entry = db.prepare(`INSERT INTO admin_audit(created,operator,action,target,delta,reason)
      VALUES(?,?,?,?,?,?) RETURNING *`).get(Date.now(), operator, command, target, delta, reason)
    db.exec('COMMIT')
    return entry
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
