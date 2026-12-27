import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, aimAt, blastDamage, duel, projectile } from '../src/battlePhysics.ts'
import { battle } from '../src/battle.ts'

test('the boomerang reverses and the spear drops faster than the disc', () => {
  const [origin] = duel()
  const boomerang = projectile(origin, 10, 520, 0, 0)
  const disc = projectile(origin, 7, 300, 0, 0)
  const spear = projectile(origin, 20, 300, 0, 0)
  for (let i = 0; i < 60; i++) {
    for (const shot of [boomerang, disc, spear]) advance(shot, 0, [])
  }
  assert.ok(spear.y > disc.y)
  assert.ok(boomerang.vx > 0)
  for (let i = 0; i < 155; i++) advance(boomerang, 0, [])
  assert.ok(boomerang.vx < 0)
  assert.ok(boomerang.x < origin.x + 100)
})

test('coconuts bounce higher than rocks and fields bend incoming shots', () => {
  const [origin] = duel()
  const rock = projectile(origin, 0, 50, 0, 0)
  const coconut = projectile(origin, 1, 50, 0, 0)
  for (let i = 0; i < 120 && !rock.bounces; i++) {
    advance(rock, 0, [])
    advance(coconut, 0, [])
  }
  assert.ok(rock.vy < 0 && coconut.vy < rock.vy)
  const attract = projectile(origin, 0, 300, 0, 0)
  const repel = { ...attract }
  advance(attract, 0, [{ x: 75, y: 200, icon: 15 }])
  advance(repel, 0, [{ x: 75, y: 200, icon: 16 }])
  assert.ok(attract.vy < 0 && repel.vy > 0)
  assert.deepEqual([0, 50, 100].map(blastDamage), [32, 17, 0])
})

test('a deployed bubble reflects a shot and loses one charge', () => {
  const labels = []
  const ctx = new Proxy({
    fillText(label) { labels.push(label) },
  }, { get: (target, key) => target[key] ?? (() => {}) })
  const game = battle({
    ctx, image() {}, end: assert.fail,
    peer: { seat: 0, seed: 36, send() {} },
  })
  game.down(62 + 7 * 37, 390)
  game.down(150, 200)
  game.up(150, 200)
  game.draw(2)
  assert.ok(labels.includes('4'))
  game.receive(62 + 5 * 37, 390, false)
  game.receive(307, 101, true)
  labels.length = 0
  game.draw(4)
  assert.ok(labels.includes('3'))
  assert.equal(labels[2], '100')
})

test('aim follows the cursor, with a dead zone and strength cap', () => {
  const [origin] = duel()
  const weak = aimAt(origin, 400, origin.y)
  assert.equal(aimAt(origin, 80, origin.y).vx, 0)
  assert.equal(aimAt(origin, 640, origin.y).vx, weak.vx)
  assert.ok(aimAt(origin, 640, origin.y, 100).vx > weak.vx)
  assert.ok(aimAt(origin, 0, 340).vx < 0)
  assert.ok(aimAt(origin, 0, 340).vy > 0)
})

test('walking is sent before the attack and a spent bomb falls back to rock', () => {
  const packets = []
  const keys = new Set(['KeyD'])
  const ctx = new Proxy({}, { get: () => () => {} })
  const game = battle({
    ctx, keys, image() {}, end: assert.fail,
    peer: { seat: 0, seed: 36, send: (...packet) => packets.push(packet) },
  })
  game.draw(.5)
  keys.clear()
  function attack() {
    game.down(247, 390)
    game.down(330, 117)
    game.up(330, 117)
    game.draw(6)
  }
  attack()
  assert.ok(Math.abs(packets[0][0] - 120) <= 1)
  assert.deepEqual(packets[0].slice(1), [355, false])
  assert.deepEqual(packets[1], [247, 390, false])
  game.receive(62, 390, false)
  game.receive(350, 130, true)
  game.draw(7)
  attack()
  assert.deepEqual(packets[3], [62, 390, false])
})
