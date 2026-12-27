import { Container, Sprite, Text, type Texture } from 'pixi.js'

export function speak(actor: Container, texture: Texture, value: string, render: () => void, offset = 90) {
  const bubble = new Container()
  bubble.label = 'speech'
  const words = new Text({
    text: value,
    style: { fontFamily: 'Arial', fontSize: 12, fill: '#101538', align: 'center', wordWrap: true, wordWrapWidth: 98, breakWords: true },
  })
  const paper = new Sprite(texture)
  paper.height = Math.max(70, words.height + 35)
  paper.anchor.set(.5, 1)
  words.anchor.set(.5)
  words.y = -paper.height * .6
  bubble.addChild(paper, words)
  bubble.y = -offset
  for (const prior of actor.children.filter(child => child.label === 'speech')) {
    prior.y -= paper.height - 6
    if (prior.y < -offset - 140) prior.destroy({children: true})
  }
  actor.addChild(bubble)
  render()
  window.setTimeout(() => {
    if (bubble.destroyed) return
    bubble.destroy({children: true})
    render()
  }, 6000)
}
