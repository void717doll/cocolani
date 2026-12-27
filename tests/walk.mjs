import assert from 'node:assert/strict'
import test from 'node:test'
import { walk } from '../src/walk.ts'

test('diagonal walking covers 320 pixels per second', () => {
  assert.deepEqual(walk(10, 20, 310, -380, 0.5), { x: 106, y: -108, arrived: false })
})

test('walking stops exactly at the destination even on slow frames', () => {
  assert.deepEqual(walk(0, 0, 320, 0, 1), { x: 320, y: 0, arrived: true })
  assert.deepEqual(walk(0, 0, 2, 3, 1), { x: 2, y: 3, arrived: true })
  assert.deepEqual(walk(2, 3, 2, 3, 0), { x: 2, y: 3, arrived: true })
})
