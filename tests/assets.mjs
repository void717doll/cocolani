import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { items } from '../src/items.ts'

function sheet(name) {
  const { frames, meta } = JSON.parse(readFileSync('public/sheets/' + name + '.json'))
  const png = readFileSync('public/sheets/' + meta.image)
  assert.equal(png[25], 6, name + ' should be rgba')
  assert.equal(png.readUInt32BE(16), meta.size.w)
  assert.equal(png.readUInt32BE(20), meta.size.h)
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
  for (const [id, room] of Object.entries(rooms)) {
    const base = 'public/world/' + id
    assert.ok(existsSync(base + '.webp') && existsSync(base + '.png'), id)
    if (room.front) assert.ok(existsSync(base + '-front.webp'), id)
    for (const next of Object.values(room.exits)) assert.ok(rooms[next], next)
  }
})

test('the browser package only contains static art, audio and atlas data', () => {
  for (const file of readdirSync('public', { recursive: true, withFileTypes: true })) {
    if (file.isFile()) assert.match(file.name, /\.(png|webp|json|mp3)$/)
  }
  assert.equal(Object.keys(sheet('characters')).length, 300)
  assert.ok(sheet('arcade').temple)
})
