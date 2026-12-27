import assert from 'node:assert/strict'
import test from 'node:test'

const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  },
})

test('the ninth shell pays once per local day, even across reloads', async t => {
  const midnight = new Date(2026, 5, 2).getTime()
  t.mock.timers.enable({ apis: ['Date'], now: midnight - 1000 })
  const { state } = await import('../src/state.ts')
  const initial = state.coins
  const quest = await import('../src/quest.ts')
  for (let i = 0; i < 8; i++) assert.equal(quest.gather(), false)
  assert.equal(state.coins, initial)

  const resumed = await import('../src/quest.ts?resumed')
  assert.equal(resumed.progress(), 8)
  assert.equal(resumed.gather(), true)
  assert.equal(state.coins, initial + 100)

  const completed = await import('../src/quest.ts?completed')
  assert.equal(completed.gather(), false)
  assert.equal(completed.progress(), 9)
  assert.equal(state.coins, initial + 100)

  t.mock.timers.tick(1000)
  assert.equal(completed.progress(), 0)
  for (let i = 0; i < 9; i++) completed.gather()
  assert.equal(state.coins, initial + 200)
})
