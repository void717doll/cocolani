import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzles } from '../src/puzzles.ts'

function play(id) {
  const labels = []
  const keys = new Set()
  const results = []
  const ctx = new Proxy({
    fillText(value, x, y) { labels.push({ value, x, y }) },
  }, { get: (obj, key) => obj[key] ?? (() => {}) })
  const game = puzzles(id, {
    ctx, keys, image() {},
    end(score, won) { results.push({ score, won }) },
  })
  function draw() {
    labels.length = 0
    game.draw(0)
    return labels.map(label => label.value)
  }
  return { draw, down: game.down, labels, keys, results }
}

test('mahjong deals four of each face and charges a minute for a hint', () => {
  const game = play('mahjongg')
  const faces = game.draw().slice(2)
  assert.equal(faces.length, 144)
  for (const face of '123456789ABCDEFGHI') {
    assert.equal(faces.filter(f => f === face).length, Number(face) ? 12 : 4)
  }
  game.down(565, 23)
  assert.match(game.draw()[0], /72 pairs left.*60s/)
})

test('tower awards a perfect solve bonus for the minimum number of moves', () => {
  const game = play('tower')
  for (let i = 0; i < 4; i++) game.down(48, 24)
  for (const peg of [0, 1, 0, 2, 1, 2]) game.down(120 + 200 * peg, 300)
  assert.deepEqual(game.results, [{ score: 5003, won: true }])
})

test('temple supports rectangular grids and one slide per arrow press', () => {
  const game = play('yek_temple_puz')
  game.down(104, 220)
  assert.match(game.draw()[0], /4 × 3.*0 moves/)
  const occupied = game.labels.slice(7).map(t => t.x)
  const leftGap = occupied.filter(x => x === 156).length < 3
  game.keys.add(leftGap ? 'ArrowLeft' : 'ArrowRight')
  assert.match(game.draw()[0], /1 moves/)
  assert.match(game.draw()[0], /1 moves/)
})

test('holding shift flags a cactus without digging', () => {
  const game = play('huhu_cactussearch')
  game.keys.add('ShiftLeft')
  game.down(35, 104)
  assert.match(game.draw()[0], /9 cacti.*0 \/ 86/)
  game.down(35, 104)
  assert.match(game.draw()[0], /10 cacti/)
})
