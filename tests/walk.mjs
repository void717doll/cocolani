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
