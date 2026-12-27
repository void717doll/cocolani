import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import { items } from '../src/items.ts'

function sheet(name) {
  const { frames, meta } = JSON.parse(readFileSync('public/sheets/' + name + '.json'))
  const file = readFileSync('public/sheets/' + meta.image)
  if (meta.image.endsWith('.webp')) {
    assert.equal(file.toString('ascii', 12, 16), 'VP8L')
    const size = file.readUInt32LE(21)
    assert.equal((size & 0x3fff) + 1, meta.size.w)
    assert.equal(((size >>> 14) & 0x3fff) + 1, meta.size.h)
    assert.ok(size & (1 << 28), name + ' needs alpha')
    assert.ok(meta.size.w <= 2048 && meta.size.h <= 2048)
  } else {
    assert.equal(file[25], 6, name + ' should be rgba')
    assert.equal(file.readUInt32BE(16), meta.size.w)
    assert.equal(file.readUInt32BE(20), meta.size.h)
  }
  for (const {frame: {x,y,w,h}} of Object.values(frames)) {
    assert.ok(x >= 3 && y >= 3 && w > 0 && h > 0)
    assert.ok(x + w + 3 <= meta.size.w && y + h + 3 <= meta.size.h)
  }
  return frames
}

test('all avatar frames and equipped directions have padded rgba textures', () => {
  const avatar = sheet('avatar')
  const gear = sheet('outfits')
  const decor = sheet('decor')
  const icons = sheet('catalog')
  assert.ok(sheet('interface').hud)
  for (let row = 0; row < 9; row++) {
    for (let frame = 0; frame < (row === 8 ? 12 : 11); frame++) assert.ok(avatar['avatar-' + row + '-' + frame])
  }
  items.forEach(({ id, slot }, i) => {
    assert.equal(icons[id].frame.x, i % 16 * 76 + 3)
    assert.equal(icons[id].frame.y, Math.floor(i / 16) * 76 + 3)
    if (slot === 'decor') assert.ok(decor[id + '-0'])
    else for (let j = 0; j < 9; j++) assert.ok(gear[id + '-' + j])
  })
})

test('room textures, collision maps and exit destinations exist', () => {
  const rooms = JSON.parse(readFileSync('src/rooms.json'))
  assert.equal(Object.keys(rooms).length, 48)
  const world = JSON.parse(readFileSync('src/world.json'))
  const thumbnails = sheet('map')
  const atlases = {}
  for (const [i, id] of Object.keys(rooms).entries()) {
    const room = rooms[id]
    const {sheet: page, width, height, ...frame} = world[id]
    const frames = atlases[page] ??= sheet('world-' + page)
    assert.deepEqual(frames[id].frame, frame)
    assert.equal(Boolean(frames[id + '-front']), room.front)
    if (room.front) {
      assert.equal(frames[id + '-front'].frame.w, frame.w)
      assert.equal(frames[id + '-front'].frame.h, frame.h)
    }
    assert.deepEqual(thumbnails[id].frame, {
      x: 3 + i % 6 * 326, y: 3 + Math.floor(i / 6) * 186, w: 320, h: 180,
    })
    const mask = readFileSync('public/world/' + id + '.png')
    assert.equal(mask[25], 2, id + ' needs separate rgb trigger and wall channels')
    assert.equal(mask.readUInt32BE(16), frame.w, id)
    assert.equal(mask.readUInt32BE(20), frame.h, id)
    for (const next of Object.values(room.exits)) assert.ok(rooms[next], next)
  }
})

test('the browser package only contains static art, audio and atlas data', () => {
  for (const file of readdirSync('public', { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    assert.match(file.name, /\.(png|webp|json|mp3)$/)
  }
  assert.equal(Object.keys(sheet('characters')).length, 300)
  assert.ok(sheet('arcade').temple)
})

test('interface sprites have unique frame ids and padded rgba textures', () => {
  const ids = new Set()
  for (let i = 0; i < 8; i++) {
    for (const [id, sprite] of Object.entries(sheet('gui-' + i))) {
      assert.ok(!ids.has(id))
      ids.add(id)
      const { x, y, w, h } = sprite.spriteSourceSize
      assert.ok(x >= 0 && y >= 0 && x + w <= sprite.sourceSize.w && y + h <= sprite.sourceSize.h)
      assert.equal(w, sprite.frame.w)
      assert.equal(h, sprite.frame.h)
    }
  }
  assert.equal(ids.size, 657)
})

test('interface sheets contain every packed control frame', () => {
  let count = 0
  for (let i = 0; i < 8; i++) count += Object.keys(sheet('gui-' + i)).length
  assert.equal(count, 657)
})

test('login and registration art includes both join signs', () => {
  const frames = sheet('signin')
  assert.deepEqual(Object.keys(frames), ['signin', 'register', 'register-ar', 'paper', 'masks'])
})

test('store, speech and tutorial chest sprites', () => {
  assert.deepEqual(Object.keys(sheet('store')).sort(), ['bubble', 'empty', 'locked', 'open', 'purchased', 'shop', 'slot'])
})
