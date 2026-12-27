import '@fontsource/nunito/latin-900.css'
import './style.css'
import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js'
import { avatar } from './avatar'
import { icons } from './icons'
import { icon, items, type Item } from './items'
import { collect, place, state } from './state'
import { rooms, showMap } from './map'
import { catalog } from './catalog'
import { gather, progress } from './quest'
import { walk } from './walk'

const element = (id: string) => document.getElementById(id)!
const app = new Application()
const world = element('world')
const shop = element('shop')
const notice = element('notice')
const scene = new Container()
const player = new Container()
const furnishings = new Container()
const shells = new Container()
const background = new Sprite()
let room = 'market'
let placing: Item | undefined
let target = { x: 640, y: 530, shell: -1 }
let timeout = 0

function message(text: string, persistent = false) {
  clearTimeout(timeout)
  notice.textContent = text
  notice.hidden = false
  if (!persistent) timeout = window.setTimeout(() => notice.hidden = true, 3200)
}

function cancel() {
  placing = undefined
  notice.hidden = true
}
notice.onclick = cancel
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') cancel()
})

const textures = new Map<string, Promise<Texture>>()
function picture(source: string, width: number, height = width) {
  const sprite = new Sprite()
  let loading = textures.get(source)
  if (!loading) {
    loading = new Promise<Texture>(resolve => {
      const image = new Image()
      image.onload = () => resolve(Texture.from(image, true))
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
    })
    textures.set(source, loading)
  }
  loading.then(texture => {
    if (sprite.destroyed) return
    sprite.texture = texture
    sprite.width = width
    sprite.height = height
    app.render()
  })
  sprite.anchor.set(.5)
  return sprite
}

function drawPlayer() {
  for (const child of player.removeChildren()) child.destroy()
  player.addChild(new Graphics().ellipse(0, -2, 53, 12).fill({color:0x622c17, alpha:.3}))
  const body = picture(avatar(), 120, 160)
  body.y = -76
  player.addChild(body)
  for (const [slot, x, y, size] of [
    ['hat', 0, -144, 102], ['neck', 0, -56, 34], ['hand', 35, -43, 46],
  ] as const) {
    const item = items.find(i => i.id === state.equipped[slot] && i.slot === slot)
    if (!item) continue
    const accessory = picture(icon(item), size)
    accessory.position.set(x,y)
    player.addChild(accessory)
  }
}

function refresh() {
  element('balance').innerHTML = icons.coin + state.coins
  element('quest').innerHTML = icons.shell + progress() + ' / 9'
  drawPlayer()
  for (const child of furnishings.removeChildren()) child.destroy()
  app.render()
  if (room !== 'home') return
  for (const piece of state.decor) {
    const item = items.find(i => i.id === piece.id && i.slot === 'decor')
    if (!item) continue
    const sprite = picture(icon(item), 122)
    sprite.position.set(piece.x, piece.y - 51)
    furnishings.addChild(sprite)
  }
}

const spots = [[220, 489], [883, 566], [410, 585]]
const respawns = new Map<string, number>()
function drawShells() {
  for (const child of shells.removeChildren()) child.destroy()
  if (room === 'home') return
  spots.forEach(([x,y], index) => {
    if ((respawns.get(room + index) ?? 0) > Date.now()) return
    const shell = picture(icons.shell, 57)
    shell.position.set(x,y)
    shells.addChild(shell)
  })
}

function travel(id: string) {
  cancel()
  room = id
  element('location').textContent = rooms[id]
  world.style.backgroundImage = 'url(/' + id + '.png)'
  background.visible = false
  Assets.load<Texture>('/' + id + '.png').then(texture => {
    if (room !== id) return
    background.texture = texture
    background.width = 1280
    background.height = 720
    background.visible = true
    app.render()
  })
  shop.hidden = id === 'home'
  shop.innerHTML = icons.shop + ({ market:'Palm Boutique', dock:'Pier Supplies', grove:'Canopy Crafts' }[id] ?? '')
  target = { x:640, y:530, shell:-1 }
  player.position.set(target.x,target.y)
  player.rotation = 0
  player.scale.set(.97)
  drawShells()
  refresh()
}

function openCatalog(id: string | null) {
  cancel()
  catalog(id, refresh, item => {
    travel('home')
    placing = item
    message('Tap the floor to place ' + item.name + ' · Cancel', true)
  })
}
shop.onclick = () => openCatalog(room)
element('quest').onclick = () => {
  cancel()
  message(progress() === 9 ? 'Daily bonus earned! Come back tomorrow.' : 'Collect 9 shells today for 100 extra coins.')
}
for (const [id,label,action] of [
  ['map','Map',() => showMap(room, travel)],
  ['bag','Bag',() => openCatalog(null)],
  ['home','Home',() => travel('home')],
] as const) {
  const button = document.createElement('button')
  button.innerHTML = icons[id] + label
  button.onclick = action
  document.querySelector('nav')!.append(button)
}

function move(event: PointerEvent) {
  const bounds = app.canvas.getBoundingClientRect()
  const x = (event.clientX - bounds.left) * 1280 / bounds.width
  const y = (event.clientY - bounds.top) * 720 / bounds.height
  if (placing && y < 420) return
  if (!placing && room !== 'home' && x > 906 && y < 380) {
    openCatalog(room)
    return
  }
  app.start()
  const edge = y > 595 ? 285 : 120
  target = { x:Math.max(edge,Math.min(1280-edge,x)), y:Math.max(445,Math.min(645,y)), shell:-1 }
  if (placing) {
    place(placing,target.x,target.y)
    target.x = target.x > 640 ? target.x - 130 : target.x + 130
    cancel()
    refresh()
    return
  }
  if (room === 'home') return
  const index = spots.findIndex(([sx,sy]) => Math.hypot(x-sx,y-sy)<46)
  if (index >= 0 && (respawns.get(room + index) ?? 0) <= Date.now()) {
    const [sx,sy] = spots[index]
    target = { x:sx, y:sy, shell:index }
  }
}

function update(dt: number) {
  const step = walk(player.x,player.y,target.x,target.y,dt)
  player.position.set(step.x,step.y)
  player.rotation = step.arrived ? 0 : Math.sin(performance.now()/65)*.06
  player.scale.set(.86 + (step.y-420)/1000)
  if (!step.arrived) return
  app.stop()
  if (target.shell < 0) return
  const key = room + target.shell
  target.shell = -1
  respawns.set(key,Date.now()+25000)
  window.setTimeout(drawShells,25050)
  collect(15)
  message(gather() ? '+15 coins · Daily bonus +100!' : '+15 coins')
  refresh()
  drawShells()
}

async function start() {
  await app.init({ width:1280, height:720, antialias:true, backgroundAlpha:0 })
  world.append(app.canvas)
  app.stage.addChild(scene)
  scene.addChild(background, furnishings, shells, player)
  app.canvas.onpointerdown = move
  const layout = () => {
    const canvas = app.canvas.getBoundingClientRect()
    shop.style.left = canvas.left + canvas.width * .82 + 'px'
    shop.style.top = canvas.top + canvas.height * .48 + 'px'
  }
  new ResizeObserver(layout).observe(app.canvas)
  travel(room)
  app.stop()
  app.ticker.add(ticker => update(ticker.deltaMS/1000))
}
start()
