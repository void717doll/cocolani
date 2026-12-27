import { awardWin } from './medals.ts'
import { action } from './action.ts'
import { puzzles } from './puzzles.ts'
import { challenges } from './challenges.ts'
import { battle } from './battle.ts'
import { backgammon } from './backgammon.ts'
import type { Arcade, Game } from './arcadeTypes'
import { storyWin } from './story.ts'
import { account, playerKey, sendCommand, collect, state } from './state.ts'

import { games } from './games.ts'
export { games }

const actionGames = ['invaders_coco', 'jumping', 'huhu_hoverrace', 'huhu_river', 'yeknom_river', 'huhu_sheepshelter', 'yek_coconut']
const puzzleGames = ['huhu_cactussearch', 'huhu_gemswap', 'yek_gemswap', 'mahjongg', 'yek_temple_puz', 'volcano_lavatube', 'tower']

export function createGame(id: string, api: Arcade) {
  if (!Object.hasOwn(games, id)) throw new Error('unknown game')
  if (id === 'war') return battle(api)
  if (id === 'backgammon') return backgammon(api)
  if (actionGames.includes(id)) return action(id, api)
  if (puzzleGames.includes(id)) return puzzles(id, api)
  return challenges(id, api)
}

type Frames = Record<string, {frame: {x: number, y: number, w: number, h: number}}>
async function loadArt(name: string) {
  const image = new Image()
  image.src = '/sheets/' + name + '.png'
  const [data] = await Promise.all([fetch('/sheets/' + name + '.json').then(res => res.json()), image.decode()])
  return { image, frames: data.frames as Frames }
}

const artwork: Record<string, ReturnType<typeof loadArt>> = {}

export async function run(stage: HTMLElement, id: string, peer?: Arcade['peer']) {
  stage.dataset.game = id
  stage.setAttribute('aria-label', games[id])
  const canvas = document.createElement('canvas')
  const scale = id === 'war' || id === 'mahjongg' || id === 'backgammon' ? 2 : 1
  canvas.width = 640 * scale
  canvas.height = 420 * scale
  canvas.tabIndex = 0
  const footer = document.createElement('footer')
  const status = document.createElement('output')
  const restart = document.createElement('button')
  restart.textContent = 'Restart'
  footer.append(status)
  if (!peer) footer.append(restart)
  stage.append(canvas, footer)
  status.textContent = 'Loading…'
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  const keys = new Set<string>()
  let ended = false
  let game: Game
  let frame = 0
  let previous = 0
  const key = playerKey('cocolani.best.' + id)
  const pending: [number, number, boolean][] = []
  if (peer) stage.addEventListener('remote', event => {
    const input = (event as CustomEvent<[number, number, boolean]>).detail
    if (!game) pending.push(input)
    else if (!ended) game.receive?.(...input)
  })
  const sheets = id === 'war' ? ['battle', 'battle-fx'] : ['arcade']
  const atlases = await Promise.all(sheets.map(name => artwork[name] ??= loadArt(name))).catch(() => null)
  if (!atlases) {
    for (const name of sheets) delete artwork[name]
    status.textContent = 'Could not load the game artwork. Close and try again.'
    return
  }
  if (!stage.isConnected) return
  const api: Arcade = {
    ctx, keys, peer,
    image(name, x, y, w, h) {
      const art = atlases.find(sheet => sheet.frames[name])
      if (!art) return
      const sprite = art.frames[name].frame
      if (sprite) ctx.drawImage(art.image, sprite.x, sprite.y, sprite.w, sprite.h, x-w/2, y-h/2, w, h)
    },
    end(score, won) {
      if (ended) return
      ended = true
      stage.classList.remove('playing')
      const value = Math.max(0, Math.round(score))
      if (account) sendCommand('score', {game: id, value, won})
      let best = Math.max(value, account?.scores[id] ?? 0)
      try {
        best = Math.max(best, Number(localStorage.getItem(key)) || 0)
        localStorage.setItem(key, String(best))
      } catch { /* scores remain local to this round */ }
      if (won) {
        const tier = awardWin(id)
        if (tier) void import('./rewards').then(({ showAward }) => showAward(id, tier))
        collect(25)
        document.getElementById('balance')!.textContent = String(state.coins)
      }
      status.textContent = (won ? 'You won! +25 coins' : 'Game over') + ' · Score ' + value + ' · Best ' + best
      if (won) storyWin(id, text => status.textContent += ' · ' + text)
      restart.textContent = 'Play again'
    },
  }
  function draw(now: number) {
    const dt = Math.min(.05, (now - previous) / 1000)
    previous = now
    ctx.clearRect(0, 0, 640, 420)
    ctx.save()
    game.draw(dt)
    ctx.restore()
    if (!ended) frame = requestAnimationFrame(draw)
  }
  function start() {
    cancelAnimationFrame(frame)
    ended = false
    keys.clear()
    if (account) sendCommand('round', {game: id})
    game = createGame(id, api)
    for (const input of pending.splice(0)) game.receive?.(...input)
    restart.textContent = 'Restart'
    stage.classList.add('playing')
    canvas.setAttribute('aria-label', game.help)
    status.textContent = game.help
    canvas.focus()
    previous = performance.now()
    frame = requestAnimationFrame(draw)
  }
  function pointer(e: PointerEvent, method: Game['down'] | undefined) {
    if (ended || !method) return
    const rect = canvas.getBoundingClientRect()
    method((e.clientX - rect.left) * 640 / rect.width, (e.clientY - rect.top) * 420 / rect.height)
  }
  canvas.onpointerdown = e => {
    canvas.focus()
    canvas.setPointerCapture(e.pointerId)
    pointer(e, game.down)
  }
  canvas.onpointermove = e => pointer(e, game.move)
  canvas.onpointerup = canvas.onpointercancel = e => pointer(e, game.up)
  canvas.onkeydown = e => {
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    keys.add(e.code)
  }
  canvas.onkeyup = e => keys.delete(e.code)
  canvas.onblur = () => keys.clear()
  stage.addEventListener('close', () => cancelAnimationFrame(frame))
  restart.onclick = start
  start()
}
