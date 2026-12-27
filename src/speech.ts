import { Container, Sprite, Text, type Texture } from 'pixi.js'

export function speak(actor: Container, texture: Texture, value: string, render: () => void, offset = 90) {
  const bubble = new Container()
  bubble.label = 'speech'
  const words = new Text({
    text: value,
    style: { fontFamily: 'Arial', fontSize: 12, fill: '#101538', align: 'center', wordWrap: true, wordWrapWidth: 98, breakWords: true },
  })
  const paper = new Sprite(texture)
  paper.height = words.height > 60 ? words.height + 35 : 70
  paper.anchor.set(.5, 1)
  words.anchor.set(.5)
  words.y = -paper.height * .6
  bubble.addChild(paper, words)
  bubble.y = 30 - offset
  bubble.alpha = 0
  const prior = actor.children.filter(child => child.label === 'speech')
  if (prior.length >= 3) prior.shift()!.destroy({ children: true })
  actor.addChild(bubble)
  let y = -offset
  for (const child of [bubble, ...prior.reverse()]) {
    slide(child, y, 1, render)
    y -= child.height - 10
  }

  clearTimeout(timers.get(actor))
  function expire() {
    if (actor.destroyed) return
    const remaining = actor.children.filter(child => child.label === 'speech')
    if (!remaining.length) return
    if (remaining.length === 1) {
      slide(remaining[0], -offset - 30, 0, render)
    } else {
      remaining[0].destroy({ children: true })
      render()
      timers.set(actor, window.setTimeout(expire, 6000))
    }
  }
  timers.set(actor, window.setTimeout(expire, 6000))
}

const timers = new WeakMap<Container, number>()
const transitions = new WeakMap<Container, number>()

function slide(child: Container, y: number, alpha: number, render: () => void) {
  const start = performance.now()
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 5000 / 21
  const from = child.y
  const opacity = child.alpha
  cancelAnimationFrame(transitions.get(child) ?? 0)
  function frame(now: number) {
    if (child.destroyed) return
    const t = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1
    child.y = from + (y - from) * t
    child.alpha = opacity + (alpha - opacity) * t
    if (t < 1) transitions.set(child, requestAnimationFrame(frame))
    else if (!alpha) child.destroy({ children: true })
    render()
  }
  frame(start)
}
