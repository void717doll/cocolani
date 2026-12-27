import assert from 'node:assert/strict'
import test from 'node:test'
import { openAccounts } from '../accounts.ts'
import { items } from '../src/items.ts'

const hat = items.find(item => item.slot === 'hat').id
const decor = items.find(item => item.slot === 'decor').id
const password = 'test-password'

async function players(t, ...names) {
  const accounts = openAccounts(':memory:')
  t.after(() => accounts.db.close())
  for (const name of names) await accounts.login(name, password, true)
  return accounts
}

test('sign-in requires the right password and an active unique account', async t => {
  const { login, db, summary } = await players(t, 'mara')
  await login('mara', password, false)
  await assert.rejects(login('mara', 'wrong-password', false), /sign in/)
  await assert.rejects(login('mara', password, true), /already in use/)
  await assert.rejects(login('mara', 'short', true), /password/)
  assert.equal(summary('mara').coins, 500)
  db.prepare('UPDATE players SET suspended=1 WHERE name=?').run('mara')
  await assert.rejects(login('mara', password, false), /sign in/)
})

test('acceptance transfers items and clears worn gear, placed furniture and competing offers', async t => {
  const { social, update, summary } = await players(t, 'mara', 'luna', 'fern')
  update('mara', { type: 'buy', item: hat })
  update('mara', { type: 'equip', item: hat })
  for (const target of ['luna', 'fern']) {
    update(target, { type: 'buy', item: decor })
    social('mara', { type: 'offer', target, item: hat, want: decor })
  }
  update('luna', { type: 'place', item: decor, x: 80, y: 120 })
  const { id } = summary('luna').offers[0]
  for (const sender of ['mara', 'fern']) {
    assert.throws(() => social(sender, { type: 'accept', id }), /unavailable/)
  }
  social('luna', { type: 'accept', id })
  assert.deepEqual(summary('mara').owned, [decor])
  assert.deepEqual(summary('mara').equipped, {})
  assert.deepEqual(summary('luna').owned, [hat])
  assert.deepEqual(summary('luna').decor, [])
  assert.deepEqual(summary('fern').offers, [])
  assert.throws(() => social('luna', { type: 'accept', id }), /unavailable/)
})

test('a stale second trade item rolls back the offer deletion and both inventories', async t => {
  const { social, update, summary } = await players(t, 'mara', 'luna')
  update('mara', { type: 'buy', item: hat })
  update('luna', { type: 'buy', item: decor })
  social('mara', { type: 'offer', target: 'luna', item: hat, want: decor })
  update('mara', { type: 'buy', item: decor })
  const before = [summary('mara'), summary('luna')]
  const id = before[1].offers[0].id
  assert.throws(() => social('luna', { type: 'accept', id }), /no longer possible/)
  assert.deepEqual([summary('mara'), summary('luna')], before)
  social('mara', { type: 'cancel', id })
  assert.deepEqual(summary('luna').offers, [])
})

test('friendship needs mutual consent, blocking cancels offers and stops contact both ways', async t => {
  const { social, summary, update } = await players(t, 'mara', 'luna')
  social('mara', { type: 'friend', target: 'luna' })
  assert.deepEqual(summary('luna').requests, ['mara'])
  assert.deepEqual(summary('mara').friends, [])
  social('luna', { type: 'friend', target: 'mara' })
  assert.deepEqual(summary('luna').friends, ['mara'])
  assert.deepEqual(summary('mara').friends, ['luna'])
  assert.deepEqual(summary('luna').requests, [])
  update('mara', { type: 'buy', item: hat })
  update('luna', { type: 'buy', item: decor })
  social('mara', { type: 'offer', target: 'luna', item: hat, want: decor })
  social('luna', { type: 'block', target: 'mara' })
  for (const [name, target] of [['mara', 'luna'], ['luna', 'mara']]) {
    assert.deepEqual(summary(name).friends, [])
    assert.deepEqual(summary(name).offers, [])
    assert.throws(() => social(name, { type: 'friend', target }), /unavailable/)
    assert.throws(() => social(name, { type: 'mail', target, body: 'hello' }), /unavailable/)
  }
  social('luna', { type: 'unblock', target: 'mara' })
  social('mara', { type: 'mail', target: 'luna', body: ' hello ' })
  const [letter] = summary('luna').mail
  assert.equal(letter.body, 'hello')
  update('mara', { type: 'deleteMail', id: letter.id })
  assert.equal(summary('luna').mail.length, 1)
  update('luna', { type: 'deleteMail', id: letter.id })
  assert.deepEqual(summary('luna').mail, [])
})

test('gem cooldown is per room and the ninth gem grants one daily bonus', async t => {
  const { update, summary } = await players(t, 'mara')
  const now = new Date(2026, 0, 1, 12).getTime()
  t.mock.timers.enable({ apis: ['Date'], now })
  const gem = room => update('mara', { type: 'gem' }, room)
  assert.throws(() => gem('home_tribe1_interior'), /next gem/)
  gem('jungle_village')
  assert.throws(() => gem('jungle_village'), /next gem/)
  gem('volcano_village')
  for (let i = 0; i < 8; i++) {
    t.mock.timers.tick(25000)
    gem('jungle_village')
  }
  assert.equal(summary('mara').coins, 750)
  assert.equal(summary('mara').gems, 9)
  t.mock.timers.tick(86400000)
  gem('jungle_village')
  assert.equal(summary('mara').gems, 1)
  assert.equal(summary('mara').coins, 765)
})

test('scores retain personal bests per game and reward only wins', async t => {
  const { update, leaders, summary } = await players(t, 'mara', 'luna')
  const score = (name, value, won = false) => update(name, { type: 'score', game: 'tower', value, won })
  score('luna', 250)
  score('mara', 500, true)
  score('mara', 100)
  for (const invalid of [-1, 0.5, 100000001]) assert.throws(() => score('mara', invalid, true), /Invalid score/)
  assert.deepEqual(leaders('tower').map(row => [row.name, row.score]), [['mara', 500], ['luna', 250]])
  assert.deepEqual(leaders('mahjongg'), [])
  assert.equal(summary('mara').coins, 525)
  assert.equal(summary('luna').coins, 500)
})

test('character onboarding persists only after a valid selection', async t => {
  const { summary, update, login } = await players(t, 'mara')
  assert.ok(!summary('mara').onboarded)
  assert.throws(() => update('mara', {type: 'look', look: 'invalid'}))
  assert.ok(!summary('mara').onboarded)
  assert.throws(() => update('mara', {type: 'look', look: '2F', mask: 'invalid'}))
  update('mara', {type: 'look', look: '2F', mask: '#4589de', limbs: '#edbb40'})
  assert.equal(summary('mara').mask, '#4589de')
  assert.equal(summary('mara').limbs, '#edbb40')
  await login('mara', password, false)
  assert.equal(summary('mara').onboarded, true)
  assert.equal(summary('mara').look, '2F')
})
