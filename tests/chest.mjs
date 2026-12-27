import assert from 'node:assert/strict'
import test from 'node:test'
import { chestStage, interactTutorial } from '../src/tutorial.ts'

test('the chest needs the captain’s key and gives the horn once', () => {
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {value: {getItem: key => data.get(key), setItem: (key, value) => data.set(key, value)}})
  function click(x, y, stage, hint) {
    let message
    assert.ok(interactTutorial(x, y, text => message = text, assert.fail))
    assert.equal(chestStage(), stage)
    assert.match(message, hint)
  }
  click(507, 219, 'locked', /locked/)
  click(356, 149, 'fish', /fish/)
  click(644, 172, 'key', /key/)
  click(507, 219, 'open', /inside/)
  click(507, 219, 'empty', /horn/)
  click(507, 219, 'empty', /nothing/)
})
