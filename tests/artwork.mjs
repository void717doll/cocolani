import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

function checkArtwork(collection) {
  const sources = new Set()
  let frames = 0
  const pages = JSON.parse(readFileSync('public/sheets/' + collection + '-0.json')).meta.pages
  for (let i = 0; i < pages; i++) {
    const name = collection + '-' + i
    const sheet = JSON.parse(readFileSync('public/sheets/' + name + '.json'))
    const { meta } = sheet
    assert.equal(meta.image, name + '.webp')
    assert.equal(meta.pages, pages)
    const data = readFileSync('public/sheets/' + meta.image)
    assert.equal(data.toString('ascii', 12, 16), 'VP8L')
    const size = data.readUInt32LE(21)
    assert.equal((size & 0x3fff) + 1, meta.size.w)
    assert.equal(((size >>> 14) & 0x3fff) + 1, meta.size.h)
    assert.ok(size & (1 << 28))
    for (const [id, item] of Object.entries(sheet.frames)) {
      frames++
      const {x, y, w, h} = item.frame
      assert.equal(item.sources[0].id, id)
      assert.ok(x >= 3 && y >= 3 && w > 0 && h > 0)
      assert.ok(x + w + 3 <= meta.size.w && y + h + 3 <= meta.size.h)
      for (const source of item.sources) {
        assert.match(source.id, /^(art|panels|games)\/[a-zA-Z0-9_]+\/\d+$/)
        assert.ok(!sources.has(source.id))
        assert.ok(source.l >= 0 && source.l + w <= source.width)
        assert.ok(source.t >= 0 && source.t + h <= source.height)
        sources.add(source.id)
      }
    }
  }
  return { sources: [...sources], frames }
}

test('all original bitmap and panel sources resolve to trimmed, padded artwork', () => {
  const { sources, frames } = checkArtwork('legacy')
  assert.equal(frames, 89)
  assert.equal(sources.filter(id => id.startsWith('panels/')).length, 29)
  assert.equal(sources.filter(id => id.startsWith('art/')).length, 75)
})

test('all game and panel symbols resolve to deduplicated artwork', () => {
  const { sources, frames } = checkArtwork('symbols')
  const names = new Set(sources.map(id => id.slice(0, id.lastIndexOf('/'))))
  assert.equal(frames, 1954)
  assert.equal(sources.length, 2986)
  // audio has no sprites and three panel sources contained only transparent frames
  assert.equal([...names].filter(id => id.startsWith('games/')).length, 43)
  assert.equal([...names].filter(id => id.startsWith('panels/')).length, 26)
})
