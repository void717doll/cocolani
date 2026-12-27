import assert from 'node:assert/strict'
import test from 'node:test'
import { setAccount } from '../src/state.ts'
import { interactStory, storyAt, storyLog, storyWin } from '../src/story.ts'

const saved = new Map()
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
}

function tap(room, x, y) {
  let result
  const receive = text => { result = text }
  assert.ok(storyAt(room, x, y))
  assert.ok(interactStory(room, x, y, receive, receive))
  return result
}

test('one banana feeds one monkey and completed spots allow regular interaction', () => {
  saved.clear()
  assert.match(tap('jungle1', 311, 230), /bring a banana/)
  tap('jungle1', 630, 422)
  assert.equal(storyAt('jungle1', 630, 422), undefined)
  assert.equal(interactStory('jungle1', 630, 422), false)
  assert.match(tap('jungle1', 311, 230), /1\/5/)
  assert.match(tap('jungle2', 804, 323), /bring a banana/)
  assert.equal(interactStory('jungle1', 311, 230), false)
})

test('the mechanic needs seven parts including a win at the glue station', () => {
  saved.clear()
  assert.match(tap('volcano_junkyard1', 355, 151), /wrench/)
  assert.match(tap('volcano_junkyard1', 429, 404), /crowbar/)
  tap('volcano_tunnel1', 556, 286)
  for (const [x, y] of [[217, 298], [355, 151], [77, 130], [381, 69], [133, 314], [429, 404]]) {
    tap('volcano_junkyard1', x, y)
  }
  assert.match(tap('volcano_tunnel1', 229, 265), /glue/)
  assert.equal(tap('volcano_junkyard2', 792, 228), 'huhu_glue')
  storyWin('huhu_glue', text => assert.match(text, /7\/7/))
  storyWin('huhu_glue', assert.fail)
  tap('volcano_tunnel1', 229, 265)
  assert.ok(storyLog().includes('mine cart · repaired'))
})

test('each summit platform requires its own rock', () => {
  saved.clear()
  tap('volcano_tunnel1', 556, 286)
  tap('volcano_path1', 703, 398)
  tap('volcano_temple2', 523, 203)
  tap('volcano_mountain5', 131, 178)
  tap('volcano_mountain5', 434, 81)
  assert.match(tap('volcano_mountain5', 797, 180), /shepherd/)
  assert.match(tap('volcano_mountain5', 459, 216), /each platform/)
  assert.equal(tap('volcano_path2', 754, 377), 'huhu_sheepshelter')
  storyWin('huhu_sheepshelter', () => {})
  tap('volcano_mountain5', 797, 180)
  tap('volcano_mountain5', 459, 216)
  assert.ok(storyLog().includes('summit · restored'))
})

test('drawbridge repair requires the temple lever', () => {
  saved.clear()
  assert.match(tap('jungle_temple_corridor3', 415, 336), /vase/)
  tap('jungle_temple', 783, 411)
  tap('jungle_temple_corridor3', 415, 336)
  assert.ok(storyLog().includes('drawbridge · repaired'))
})

test('switching profiles loads the matching journal', () => {
  saved.clear()
  const player = { name: 'sam', look: '1M', coins: 500, owned: [], equipped: {}, decor: [] }
  setAccount(player)
  tap('jungle_temple', 783, 411)
  setAccount({ ...player, name: 'kai' })
  assert.ok(storyAt('jungle_temple', 783, 411))
  setAccount(player)
  assert.equal(storyAt('jungle_temple', 783, 411), undefined)
  setAccount(null)
})

test('the temple door remembers a completed puzzle', () => {
  const room = 'jungle_temple_corridor3'
  const start = []
  assert.ok(interactStory(room, 733, 211, assert.fail, id => start.push(id)))
  assert.deepEqual(start, ['yek_temple_puz'])
  storyWin(start[0], text => assert.match(text, /door is open/))
  assert.equal(storyAt(room, 733, 211), undefined)
})
