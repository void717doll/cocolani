import { action } from './action.ts'
import { puzzles } from './puzzles.ts'
import { challenges } from './challenges.ts'
import { battle } from './battle.ts'
import { backgammon } from './backgammon.ts'
import type { Arcade, Game } from './arcadeTypes'
import { collect, state } from './state.ts'

export const games: Record<string, string> = {
  crystal_caves: 'Crystal caves', huhu_cactussearch: 'Cactus search',
  huhu_cogcalamity: 'Cog calamity', huhu_gemswap: 'Huhu gem swap',
  huhu_glue: 'Glue', huhu_hoverrace: 'Hover race', huhu_river: 'Huhu river',
  huhu_sheepshelter: 'Sheep shelter', invaders_coco: 'Invaders',
  jumping: 'Jumping', mahjongg: 'Mahjongg', tower: 'Tower',
  volcano_lavatube: 'Lava tube', yek_coconut: 'Coconut',
  yek_fishing: 'Fishing', yek_gemswap: 'Yeknom gem swap',
  yek_marble: 'Marbles', yek_temple_puz: 'Temple puzzle',
  yeknom_river: 'Yeknom river', war: 'Island battle', backgammon: 'Backgammon',
}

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
async function loadArt() {
  const image = new Image()
  image.src = '/sheets/arcade.png'
  const [data] = await Promise.all([fetch('/sheets/arcade.json').then(res => res.json()), image.decode()])
  return { image, frames: data.frames as Frames }
}

let artwork: ReturnType<typeof loadArt> | undefined

export async function run(dialog: HTMLDialogElement, id: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 420
  canvas.tabIndex = 0
  const footer = document.createElement('footer')
  const status = document.createElement('output')
  const restart = document.createElement('button')
  restart.textContent = 'Restart'
  footer.append(status, restart)
  dialog.append(canvas, footer)
  status.textContent = 'Loading…'
  const ctx = canvas.getContext('2d')!
  const keys = new Set<string>()
  let ended = false
  let game: Game
  let frame = 0
  let previous = 0
  const key = 'cocolani.best.' + id
  artwork ??= loadArt()
  const art = await artwork.catch(() => null)
  if (!art) {
    artwork = undefined
    status.textContent = 'Could not load the game artwork. Close and try again.'
    return
  }
  if (!dialog.open) return
  const api: Arcade = {
    ctx, keys,
    image(name, x, y, w, h) {
      const sprite = art.frames[name]?.frame
      if (sprite) ctx.drawImage(art.image, sprite.x, sprite.y, sprite.w, sprite.h, x-w/2, y-h/2, w, h)
    },
    end(score, won) {
      if (ended) return
      ended = true
      const value = Math.max(0, Math.round(score))
      let best = value
      try {
        best = Math.max(value, Number(localStorage.getItem(key)) || 0)
        localStorage.setItem(key, String(best))
      } catch { /* scores remain local to this round */ }
      if (won) {
        collect(25)
        document.getElementById('balance')!.textContent = String(state.coins)
      }
      status.textContent = (won ? 'You won! +25 coins' : 'Game over') + ' · Score ' + value + ' · Best ' + best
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
    game = createGame(id, api)
    restart.textContent = 'Restart'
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
  dialog.addEventListener('close', () => cancelAnimationFrame(frame))
  restart.onclick = start
  start()
}
