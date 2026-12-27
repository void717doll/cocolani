import { userInfo } from 'node:os'
import { openAccounts } from './accounts.ts'
import { moderate } from './moderation.ts'

const usage = `node --experimental-strip-types admin.mjs reports
node --experimental-strip-types admin.mjs audit
node --experimental-strip-types admin.mjs promote <player> "reason"
node --experimental-strip-types admin.mjs demote <player> "reason"
node --experimental-strip-types admin.mjs resolve <report-id> "reason"
node --experimental-strip-types admin.mjs suspend <player> "reason"
node --experimental-strip-types admin.mjs restore <player> "reason"
node --experimental-strip-types admin.mjs grant <player> <amount> "reason"
node --experimental-strip-types admin.mjs revoke <player> <amount> "reason"

web dashboard (disabled by default)
register a local player such as mara first. restart with COCOLANI_ADMIN=mara npm run dev,
then sign in as that player and visit /admin.`

const [command, ...args] = process.argv.slice(2)
if (!command || command === '--help') {
  console.log(usage)
} else {
  try {
    const { db } = openAccounts()
    try {
      console.log(JSON.stringify(moderate(db, userInfo().username, command, args), null, 2))
    } finally {
      db.close()
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
