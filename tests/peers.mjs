import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame } from '../src/arcade.ts'

function connect(id) {
  const results = []
  const sent = [0, 0]
  const views = [{}, {}]
  const games = views.map((view, seat) => {
    const ctx = new Proxy({
      fillText(text) { view.labels.push(text) },
      arc(x, y) { view.pieces.push([x, y, this.fillStyle]) },
      roundRect(x, y, width, height) {
        if (width === 32 && height === 6) {
          const group = this.fillStyle === '#ffcf40' ? view.targets : view.sources
          group.push([x + 16, y + 3])
        }
        if (width === 70 && this.fillStyle === '#ffcf40') view.targets.push([x + 35, y + 49])
      },
    }, { get: (obj, key) => obj[key] ?? (() => {}) })
    return createGame(id, {
      ctx, keys: new Set(), image() {},
      end(score, won) {
        assert.equal(results[seat], undefined)
        results[seat] = { score, won }
      },
      peer: {
        seat, seed: 36,
        send(x, y, up) {
          sent[seat]++
          games[1 - seat].receive(x, y, up)
        },
      },
    })
  })
  function draw(seat, dt = 0) {
    const view = views[seat]
    Object.assign(view, { labels: [], pieces: [], sources: [], targets: [] })
    games[seat].draw(dt)
    return view
  }
  return { results, games, draw, sent }
}

test('backgammon peers agree on dice and board through the last checker', () => {
  const { games, draw, results, sent } = connect('backgammon')
  games[1].down(320, 210)
  games[0].receive(320, 210, false)
  assert.deepEqual(sent, [0, 0])
  games[0].down(320, 210)
  assert.deepEqual(draw(0).labels.slice(-4), ['red', '2', '4', 'waiting for red'])
  for (let turn = 0; turn < 1000 && !results.length; turn++) {
    const views = [draw(0), draw(1)]
    const prompts = views.map(view => view.labels.pop())
    assert.deepEqual(views[0], views[1])
    const seat = prompts[0].startsWith('waiting') ? 1 : 0
    assert.match(prompts[1 - seat], /^waiting/)
    const { sources, targets } = views[seat]
    // follow the same highlighted moves a player can tap
    const click = targets[0] ?? sources[0] ?? [320, 210]
    games[seat].down(...click)
  }
  assert.equal(results.length, 2)
  assert.notEqual(results[0].won, results[1].won)
  assert.equal(results.find(r => r.won).score, 1500)
  assert.deepEqual(draw(0), draw(1))
})

test('war synchronizes an early reply across different frame rates', () => {
  const { games, draw, results, sent } = connect('war')
  function shoot(seat) {
    const game = games[seat]
    // open with a single-use cherry bomb, then switch to a reusable level-three battle ball.
    game.down(sent[seat] ? 173 : 233, 390)
    game.down(320, 100)
    game.up(seat ? 307 : 330, seat ? 101 : 117)
  }
  shoot(1)
  assert.deepEqual(sent, [0, 0])
  shoot(0)
  for (let frame = 0; frame < 75; frame++) draw(1, .05)
  shoot(1)
  assert.deepEqual(sent, [2, 2])
  for (let frame = 0; frame < 900; frame++) draw(0, 1 / 120)
  for (let frame = 0; frame < 75; frame++) draw(1, .05)
  for (let turn = 0; turn < 12 && !results.length; turn++) {
    const a = draw(0).labels
    const b = draw(1).labels
    assert.equal(a[0].replace('Your turn · ', ''), b[0].replace('Your turn · ', ''))
    assert.deepEqual(a.slice(1), b.slice(1))
    shoot(turn % 2)
    for (let frame = 0; frame < 75; frame++) draw(1, .05)
    for (let frame = 0; frame < 450; frame++) draw(0, 1 / 120)
  }
  assert.deepEqual(results, [{ score: 115, won: true }, { score: 85, won: false }])
})
