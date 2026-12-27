import assert from 'node:assert/strict'
import test from 'node:test'
import { challenges } from '../src/challenges.ts'

function play(id) {
  const labels = new Set()
  const results = []
  const ctx = new Proxy({
    fillText(value) { labels.add(value) },
  }, { get: (obj, key) => obj[key] ?? (() => {}) })
  const game = challenges(id, {
    ctx,
    keys: new Set(),
    end(score, won) { results.push({ score, won }) },
  })
  return { game, results, labels }
}

test('glue resets after a bad mix and accepts six correct ingredients', () => {
  const { game, results } = play('huhu_glue')
  for (const recipe of [[2, 0, 4, 3, 1, 5], [2, 0, 4, 3, 1, 4]]) {
    assert.equal(results.length, 0)
    for (const jar of recipe) game.down(60 + 104 * jar, 143)
    game.down(320, 350)
  }
  assert.deepEqual(results, [{ score: 6, won: true }])
})

for (const [id, seconds, interval, nextGoal] of [
  ['yek_fishing', 45, 7, '0 / 4 fish'],
  ['crystal_caves', 30, 15, '0 / 2000 crystals'],
]) {
  test(id + ' ends after the first timer without a catch', () => {
    const { game, results } = play(id)
    for (let i = 0; i < seconds * 30 - 1; i++) game.draw(1 / 30)
    assert.equal(results.length, 0)
    game.draw(0.05)
    assert.deepEqual(results, [{ score: 0, won: false }])
  })

  test(id + ' allows finishing or advancing after hitting the goal', t => {
    t.mock.method(Math, 'random', () => 0.5)
    for (const advance of [false, true]) {
      const { game, results, labels } = play(id)
      for (let i = 0; i < seconds * 30 + 3; i++) {
        if (i % interval === 0) game.down(0, 0)
        game.draw(1 / 30)
      }
      assert.ok(labels.has('level 1 complete'))
      if (advance) {
        game.down(422, 256)
        game.draw(1 / 30)
        assert.ok(labels.has(nextGoal))
        assert.equal(results.length, 0)
      } else {
        game.down(218, 256)
        assert.equal(results[0].won, true)
        assert.ok(results[0].score >= (id === 'yek_fishing' ? 160 : 1000))
      }
    }
  })
}
