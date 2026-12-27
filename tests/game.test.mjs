import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { icon, items } from '../src/items.ts'

const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  },
})
beforeEach(() => storage.clear())

// each import starts a fresh game with the current browser save
let session = 0
function reload() {
  return import(`../src/state.ts?session=${++session}`)
}

const [hat, secondHat] = items.filter(item => item.slot === 'hat')
const decor = items.find(item => item.slot === 'decor')

test('shops stock distinct illustrated items for every slot', () => {
  assert.ok(items.length >= 100)
  assert.equal(new Set(items.map(item => item.id)).size, items.length)
  assert.equal(new Set(items.map(icon)).size, items.length)
  for (const shop of ['market', 'dock', 'grove']) {
    const stock = items.filter(item => item.shop === shop)
    assert.deepEqual(new Set(stock.map(item => item.slot)), new Set(['hat', 'neck', 'hand', 'decor']))
    assert.ok(stock.every(item => Number.isInteger(item.price) && item.price > 0))
  }
})

test('purchases require enough coins and charge once', async () => {
  const game = await reload()
  game.state.coins = hat.price - 1
  assert.equal(game.buy(hat), false)
  game.collect(1)
  assert.equal(game.buy(hat), true)
  game.collect(hat.price)
  assert.equal(game.buy(hat), false)
  const { state } = await reload()
  assert.equal(state.coins, hat.price)
  assert.deepEqual(state.owned, [hat.id])
})

test('only owned hats can be worn, swapped and taken off', async () => {
  const game = await reload()
  game.equip(hat)
  assert.deepEqual(game.state.equipped, {})
  game.buy(hat)
  game.buy(secondHat)
  game.equip(hat)
  assert.equal(game.state.equipped.hat, hat.id)
  game.equip(secondHat)
  const next = await reload()
  assert.equal(next.state.equipped.hat, secondHat.id)
  next.equip(secondHat)
  assert.deepEqual(next.state.equipped, {})
})

test('moving decor keeps one copy and packing it preserves ownership', async () => {
  const game = await reload()
  game.place(decor, 100, 200)
  assert.deepEqual(game.state.decor, [])
  game.buy(decor)
  game.place(decor, 100, 200)
  game.place(decor, 300, 400)
  const next = await reload()
  assert.deepEqual(next.state.decor, [{ id: decor.id, x: 300, y: 400 }])
  next.remove(decor)
  assert.deepEqual(next.state.decor, [])
  assert.ok(next.state.owned.includes(decor.id))
})

test('unreadable saves fall back to a playable new game', async () => {
  const game = await reload()
  game.buy(hat)
  for (const key of storage.keys()) storage.set(key, '{')
  const next = await reload()
  assert.equal(next.state.coins, 500)
  assert.equal(next.buy(hat), true)
})
