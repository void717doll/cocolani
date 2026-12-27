import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'

const activities = JSON.parse(readFileSync('src/activities.json'))
const dialogue = JSON.parse(readFileSync('src/dialogue.json'))

test('every room activity has local resources in both languages', () => {
  const people = new Set()
  for (const room of Object.values(activities)) {
    for (const [id] of room.people) {
      people.add(id)
      for (const lang of ['_l0', '_l1']) assert.ok(dialogue[id + lang].lines[1][0])
    }
    for (const [track] of room.audio) assert.ok(existsSync('public/audio/' + track))
  }
  assert.equal(people.size, 33)
})

test('native games draw, receive input and use available sprites', async () => {
  const { games, createGame } = await import('../src/arcade.ts')
  const arcade = JSON.parse(readFileSync('public/sheets/arcade.json'))
  const battle = JSON.parse(readFileSync('public/sheets/battle.json'))
  Object.assign(battle.frames, JSON.parse(readFileSync('public/sheets/battle-fx.json')).frames)
  assert.equal(Object.keys(games).length, 21)
  for (const room of Object.values(activities)) {
    for (const game of room.games) assert.ok(games[game])
  }
  for (const id of Object.keys(games)) {
    const { frames } = id === 'war' ? battle : arcade
    const api = {
      ctx: new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}) }),
      keys: new Set(),
      image(name) { assert.ok(frames[name], id + ' needs ' + name) },
      end(score) { assert.ok(Number.isFinite(score), id) },
    }
    const game = createGame(id, api)
    assert.ok(game.help)
    game.draw(.016)
    game.down(320, 210)
    game.move?.(340, 230)
    game.up?.(340, 230)
    for (let i = 0; i < 30; i++) game.draw(.03)
  }
})
