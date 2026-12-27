import assert from 'node:assert/strict'
import test from 'node:test'
import { objectsIn } from '../src/objects.ts'
import { games } from '../src/games.ts'
import world from '../src/world.json' with { type: 'json' }
import activities from '../src/activities.json' with { type: 'json' }

const saved = new Map()
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
}

test('all scene targets have valid coordinates and destinations', () => {
  const playable = new Set()
  for (const [room, {w, h}] of Object.entries(world)) {
    const objects = objectsIn(room)
    assert.ok(objects.length, room)
    const launches = new Set()
    for (const object of objects) {
      assert.ok(object.label && object.radius > 0, room)
      assert.ok(object.x >= 0 && object.x < w && object.y >= 0 && object.y < h, room)
      object.activate({
        play(game) {
          assert.ok(games[game], game)
          launches.add(game)
          playable.add(game)
        },
        travel(id) { assert.ok(world[id], id) },
        message(text) { assert.ok(text) },
        shop() {},
        sit(x, y) { assert.deepEqual([x, y], [object.x, object.y]) },
      })
    }
    for (const id of activities[room].games) assert.ok(launches.has(id), room + ' missing ' + id)
  }
  assert.deepEqual(playable, new Set(Object.keys(games)))
})

test('the statue unlocks after collecting all six fragments across rooms', () => {
  saved.clear()
  const restore = () => objectsIn('jungle_path3').find(obj => obj.label === 'restore statue')
  restore().activate({ message: text => assert.match(text, /find a fragment/) })
  for (const room of ['jungle_path1', 'jungle_path2', 'jungle_path3', 'jungle_turn', 'jungle_lighthouse', 'jungle_leisure']) {
    const piece = objectsIn(room).find(obj => obj.label === 'statue fragment')
    piece.activate({ message() {} })
    assert.ok(!objectsIn(room).some(obj => obj.label === piece.label))
  }
  restore().activate({ message: text => assert.match(text, /restored/) })
  assert.equal(restore(), undefined)
})

test('beach pickups stay collected across visits', () => {
  saved.clear()
  const treasures = () => objectsIn('noman_summerbeach').filter(obj => obj.label === 'beach treasure')
  const found = treasures()
  assert.equal(found.length, 15)
  for (const obj of found) obj.activate({ message() {} })
  assert.equal(treasures().length, 0)
})
