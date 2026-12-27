import assert from 'node:assert/strict'
import test from 'node:test'
import { walk, navigation, direction } from '../src/walk.ts'

test('diagonal walking covers 105 pixels per second', () => {
  assert.deepEqual(walk(10, 20, 310, -380, 0.5), { x: 41.5, y: -22, arrived: false })
})

test('walking stops exactly at the destination even on slow frames', () => {
  assert.deepEqual(walk(0, 0, 105, 0, 1), { x: 105, y: 0, arrived: true })
  assert.deepEqual(walk(0, 0, 2, 3, 1), { x: 2, y: 3, arrived: true })
  assert.deepEqual(walk(2, 3, 2, 3, 0), { x: 2, y: 3, arrived: true })
})


test('the eight sprite rows start facing down and rotate counterclockwise', () => {
  const origin = { x: 0, y: 0 }
  const compass = [[0,1], [-1,1], [-1,0], [-1,-1], [0,-1], [1,-1], [1,0], [1,1]]
  assert.deepEqual(compass.map(([x,y]) => direction(origin, {x,y})), [0,7,6,5,4,3,2,1])
})

test('paths bend around walls, reject blocked clicks and preserve exit numbers', () => {
  const mask = new Uint8Array(200 * 200)
  for (let y = 0; y < 130; y++) mask.fill(255, y * 200 + 80, y * 200 + 120)
  mask[20 * 200 + 170] = 3
  const nav = navigation(200, 200, mask)
  const start = { x: 20, y: 30 }
  const exit = { x: 170, y: 20 }
  const path = nav.route(start, exit)
  assert.equal(nav.at(exit), 3)
  assert.deepEqual(nav.route(start, { x: 100, y: 0 }), [])
  assert.ok(path.some(point => point.y >= 130))
  assert.deepEqual(path.at(-1), exit)
})

test('thin walls and diagonal corners cannot be skipped, even with fractional coordinates', () => {
  const pixels = new Uint8Array(100 * 80)
  for (let y = 0; y < 80; y++) pixels[y * 100 + 47] = 255
  const nav = navigation(100, 80, pixels)
  const from = { x: 8.2, y: 16.8 }
  const to = { x: 94.9, y: 16.8 }
  assert.deepEqual(nav.route(from, to), [])
  pixels[57 * 100 + 47] = 0
  const route = nav.route(from, to)
  assert.deepEqual(route.at(-1), to)
  assert.ok(route.some(point => Math.floor(point.y) === 57))
  const corner = navigation(2, 2, Uint8Array.from([0, 255, 255, 0]))
  assert.deepEqual(corner.route({x: .5, y: .5}, {x: 1.5, y: 1.5}), [])
})

test('a trigger on a wall is clickable without opening a path through the wall', () => {
  const walls = new Uint8Array(300)
  const pads = new Uint8Array(300)
  for (let i = 15; i < 300; i += 30) walls[i] = 255
  pads[15] = pads[14] = 2
  const nav = navigation(30, 10, pads, walls)
  const start = {x: 1, y: 5}
  const door = {x: 15, y: 0}
  assert.equal(nav.at(door), 2)
  assert.ok(nav.blocked(door))
  assert.equal(nav.route(start, door).at(-1).x, 14.5)
  assert.deepEqual(nav.route(start, {x: 25, y: 0}), [])
  assert.ok(nav.nearest({x: 25, y: 0}, start).x < 15)
})

test('furniture blocks the chair base while rugs remain walkable', async () => {
  const { blockFurniture } = await import('../src/furniture.ts')
  const floor = new Uint8Array(10000)
  blockFurniture(floor, 100, [{ id: 'obj1038', x: 10, y: 20 }])
  assert.ok(!floor.some(Boolean))
  blockFurniture(floor, 100, [{ id: 'obj1008', x: 40, y: 20 }])
  assert.equal(floor[49 * 100 + 40], 255)
  assert.equal(floor[20 * 100 + 40], 0)
})
