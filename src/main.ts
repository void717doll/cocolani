import { rewards } from './rewards'
import { blockFurniture } from './furniture'
import { speak } from './speech'
import { character } from './character'
import { logChat, panels, quality } from './panels'
import { objectsIn } from './objects'
import { showSymbols, showArtwork } from './artwork'
import { icon, showIcons } from './icons'
import { arabic, t } from './language'
import { openSocial, receiveSocial } from './social'
import { storySpots, storyAt, interactStory, storyLog } from './story'
import { connectGuests } from './guests'
import { chestStage, tutorialSpots, interactTutorial, tutorialAt } from './tutorial'
import { sound, people, play, panel, choice, activitiesMenu, leaveGame, enterRoom, personAt, talk, toggleSound } from './activities'
import './style.css'
import { Application, Assets, Container, Sprite, type Spritesheet } from 'pixi.js'
import { createAvatar } from './avatar'
import { items, type Item } from './items'
import { account, playerKey, collect, place, state } from './state'
import { loadRoomArt, rooms, showMap } from './map'
import { catalog } from './catalog'
import { gather, progress } from './quest'
import { direction, navigation, walk, type Point } from './walk'

const element = (id: string) => document.getElementById(id)!
const notice = element('notice')
const hint = element('hint')
const chest = new Sprite()
let storeArt: Spritesheet
const app = new Application()
const scene = new Container()
const background = new Sprite()
const foreground = new Sprite()
const furniture = new Container()
const gem = new Sprite()
function home() {
  return state.look.startsWith('2') ? 'home_tribe2_interior' : 'home_tribe1_interior'
}
const market = 'jungle_village'
let player: Awaited<ReturnType<typeof createAvatar>>
let decor: Spritesheet
let guests: ReturnType<typeof connectGuests>
let nav: ReturnType<typeof navigation>
let gemPosition: Point
let room = ''
let loading = false
let placing: Item | undefined
let path: Point[] = []
let destination = ''
let trigger = 0
let lives = 3
let openWalls = () => {}
let updateFurniture = () => {}
let pickup = false
let facing = 0
let elapsed = 0
let wave = 0
let timeout = 0
let pan = 0
let cameraX = 0
let cameraY = 0
const overlay = (element('highlights') as HTMLCanvasElement).getContext('2d')!
let reveal = false
let objects: ReturnType<typeof objectsIn> = []
let exits: Point[] = []
const collected = new Map<string, number>()

function cancel() {
  placing = undefined
  notice.hidden = true
}

function message(text: string, persistent = false) {
  clearTimeout(timeout)
  notice.textContent = text
  notice.hidden = false
  if (!persistent) timeout = window.setTimeout(cancel, 3500)
}

function camera(x: number, y: number) {
  cameraX = Math.max(0, Math.min(background.width - (room === 'volcano_village' ? 940 : 900), x))
  cameraY = Math.max(0, Math.min(background.height - (room === 'jungle_leisure_outlet' ? 595 : 500), y))
  scene.position.set(20 - cameraX, 37 - cameraY)
  if (reveal) highlight()
}

function drawDecor() {
  if (room.startsWith('home_')) updateFurniture()
  for (const child of furniture.removeChildren()) child.destroy()
  if (room !== home()) return
  for (const piece of state.decor) {
    const item = items.find(i => i.id === piece.id && i.slot === 'decor')
    if (!item) continue
    const sprite = furniture.addChild(new Sprite(decor.textures[item.id + '-0']))
    if (Number(item.id.slice(3)) >= 1500) sprite.position.set(piece.x - 230, piece.y - 240)
    else sprite.position.set(piece.x - 365, piece.y - 317)
  }
}

function updateChest() {
  chest.visible = room === 'tutorial_island'
  if (!chest.visible) return
  const stage = chestStage()
  chest.texture = storeArt.textures[stage === 'empty' || stage === 'open' ? stage : 'locked']
}

function refresh() {
  const admin = document.querySelector<HTMLButtonElement>('[data-action="Admin"]')
  if (admin) admin.hidden = !account?.admin
  updateChest()
  element('balance').textContent = String(state.coins)
  player.dress()
  guests.publish(room, facing, 0)
  drawDecor()
  app.render()
}

function showGem() {
  gem.visible = !room.startsWith('home') && (collected.get(playerKey(room)) ?? 0) <= Date.now()
  if (gem.visible) {
    gem.position.set(gemPosition.x, gemPosition.y)
  }
  if (reveal) highlight()
  app.render()
}

async function readMask(url: string, layer: number) {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  const bytes = context.getImageData(0, 0, image.width, image.height).data
  const width = image.width
  const pixels = new Uint8Array(width * image.height)
  // red stores trigger ids, green the normal walls and blue the alternate collision layer.
  const walls = new Uint8Array(pixels.length)
  for (let i = 0; i < pixels.length; i++) {
    pixels[i] = bytes[4 * i]
    walls[i] = bytes[4 * i + layer]
  }
  const pads = new Map<number, Point>()
  for (let i = 0; i < pixels.length; i++) {
    const value = pixels[i]
    if (value && value !== 255 && !pads.has(value)) {
      pads.set(value, { x: i % image.width, y: Math.floor(i / image.width) })
    }
  }
  exits = Array.from(pads.values())
  const map = navigation(image.width, image.height, pixels, walls)
  const floor = walls.slice()
  let arrangement = ''
  function updateFurniture() {
    const pieces = room === home() ? state.decor : []
    const key = JSON.stringify(pieces)
    if (key === arrangement) return
    arrangement = key
    walls.set(floor)
    blockFurniture(walls, width, pieces)
    path = []
    if (map.blocked(player.actor)) {
      const point = map.nearest(player.actor)
      player.actor.position.set(point.x, point.y)
    }
  }
  function openWalls() {
    for (let i = 0; i < pixels.length; i++) walls[i] = bytes[4 * i + 2]
  }
  return { map, updateFurniture, openWalls }
}

async function travel(id: string) {
  if (loading || !rooms[id]) return
  leaveGame()
  loading = true
  trigger = 0
  lives = 3
  cancel()
  path = []
  destination = ''
  pickup = false
  wave = pan = facing = 0
  hint.hidden = true
  for (const child of player.actor.children.filter(child => child.label === 'speech')) child.destroy({children: true})
  for (const child of chest.removeChildren()) child.destroy({children: true})
  const base = '/world/' + id
  try {
    const [{back, front}, mask] = await Promise.all([
      loadRoomArt(id),
      readMask(base + '.png', id === 'jungle1' && room === 'jungle_temple_corridor2' ? 2 : 1),
    ])
    const previous = room
    room = id
    enterRoom(id)
    objects = objectsIn(id)
    overlay.clearRect(0, 0, 925, 600)
    nav = mask.map
    updateFurniture = mask.updateFurniture
    openWalls = mask.openWalls
    background.texture = back
    foreground.texture = front
    const [x, y, scroll] = rooms[id].entries[previous] ?? rooms[id].spawn
    const spawn = !nav.blocked({ x, y }) && nav.at({ x, y }) === 0 ? { x, y } : nav.nearest({ x, y })
    player.actor.position.set(spawn.x, spawn.y)
    if (id.startsWith('home_')) updateFurniture()
    else gemPosition = nav.nearest({ x: background.width / 2 + 120, y: 390 }, spawn)
    player.pose(0)
    camera(scroll ?? (id === market ? 470 : spawn.x - 450), spawn.y - 250)
    element('location').textContent = rooms[id].name
    showGem()
    refresh()
    return true
  } catch {
    message('Could not load ' + rooms[id].name + '. Try again.')
    return false
  } finally {
    loading = false
  }
}

function openCatalog(shop: string | null) {
  if (loading) return
  cancel()
  catalog(shop, refresh, async item => {
    if (room !== home() && !await travel(home())) return
    placing = item
    message('Click the floor to place ' + item.name + ' · Cancel', true)
  })
}

function shopHere() {
  if (room.startsWith('volcano')) return 'dock'
  if (room.startsWith('jungle')) return 'market'
  return 'grove'
}

function point(event: PointerEvent) {
  const box = app.canvas.getBoundingClientRect()
  return {
    x: (event.clientX - box.left) * 925 / box.width - scene.x,
    y: (event.clientY - box.top) * 600 / box.height - scene.y,
  }
}

function nearGem(p: Point) {
  return gem.visible && Math.hypot(gem.x - p.x, gem.y - p.y) < 23
}

function shopAt(p: Point) {
  if (room === 'jungle_furniturestore' || room === 'volcano_furniture') {
    if (p.y < 330) return 'grove'
  }
  if (room === market && p.x > 540 && p.x < 835 && p.y < 230) return 'market'
  if (room === market && p.x > 1040 && p.x < 1400 && p.y < 280) return 'grove'
  if (room === 'volcano_village' && p.x > 1140 && p.y < 345) return 'dock'
}

function objectAt(p: Point) {
  let found
  let nearest = Infinity
  for (const obj of objects) {
    const distance = Math.hypot(p.x - obj.x, p.y - obj.y)
    if (distance <= obj.radius && distance < nearest) {
      nearest = distance
      found = obj
    }
  }
  return found
}

function highlight() {
  overlay.clearRect(0, 0, 925, 600)
  if (!reveal) return
  overlay.save()
  overlay.beginPath()
  overlay.rect(40, 38, 845, 490)
  overlay.clip()
  overlay.translate(scene.x, scene.y)
  function ring(point: Point, radius: number) {
    overlay.beginPath()
    overlay.arc(point.x, point.y, radius, 0, Math.PI * 2)
    overlay.fillStyle = '#ffe46e30'
    overlay.fill()
    overlay.strokeStyle = '#573814'
    overlay.lineWidth = 4
    overlay.stroke()
    overlay.strokeStyle = '#ffed82'
    overlay.lineWidth = 2
    overlay.stroke()
  }
  const points = [...objects, ...people(), ...storySpots(room), ...exits]
  if (room === 'tutorial_island') points.push(...tutorialSpots)
  if (gem.visible) points.push(gem)
  for (const point of points) ring(point, 13)
  overlay.restore()
}

function hover(event: PointerEvent) {
  if (loading || !room) return
  const p = point(event)
  const exit = rooms[room].exits[nav.at(p)]
  const part = room === 'tutorial_island' ? tutorialAt(p.x, p.y) : undefined
  const label = part ?? storyAt(room, p.x, p.y) ?? rooms[exit]?.name ?? personAt(p.x, p.y)?.name ??
    objectAt(p)?.label ?? (shopAt(p) ? 'Shop' : nearGem(p) ? 'Collect gem' : '')
  app.canvas.style.cursor = label ? 'pointer' : 'default'
  hint.hidden = !reveal || !label
  if (hint.hidden) return
  hint.textContent = t(label)
  hint.style.left = Math.max(10, Math.min(90, (p.x + scene.x) / 9.25)) + '%'
  hint.style.top = Math.max(8, (p.y + scene.y - 27) / 6) + '%'
}

function move(event: PointerEvent) {
  if (loading || !room) return
  const p = point(event)
  const hit = nav.at(p)
  hint.hidden = true
  highlight()
  if (placing) {
    if (hit !== 0 || nav.blocked(p)) return
    place(placing, p.x, p.y)
    cancel()
    refresh()
    return
  }
  if (room === 'tutorial_island') {
    const part = tutorialAt(p.x, p.y)
    if (part) {
      cancel()
      for (const child of chest.removeChildren()) child.destroy({children: true})
    }
    const feedback = part === 'chest'
      ? (text: string) => speak(chest, storeArt.textures.bubble, text, () => app.render(), 23)
      : message
    if (interactTutorial(p.x, p.y, feedback, () => travel(market))) {
      updateChest()
      app.render()
      return
    }
  }
  if (interactStory(room, p.x, p.y, message, play)) {
    highlight()
    return
  }
  const person = personAt(p.x, p.y)
  if (person && !rooms[room].exits[hit]) return talk(person.id, () => openCatalog(shopHere()))
  const object = objectAt(p)
  if (object && !rooms[room].exits[hit]) {
    object.activate({
      sound, play, travel, message, shop: () => openCatalog(shopHere()),
      sit(x, y) {
        trigger = 0
        path = nav.route(player.actor, { x, y }, true)
        pickup = false
        destination = ''
        wave = 0
        app.start()
        app.render()
      },
    })
    if (!loading) {
      objects = objectsIn(room)
      highlight()
    }
    return
  }
  const shop = shopAt(p)
  if (shop && !rooms[room].exits[hit]) return openCatalog(shop)
  const findGem = nearGem(p)
  const route = nav.route(player.actor, findGem ? { x: gem.x, y: gem.y } : p)
  if (!route.length) return
  wave = 0
  pickup = findGem
  destination = findGem ? '' : rooms[room].exits[hit] ?? ''
  trigger = !findGem && !destination ? hit : 0
  path = route
  hint.hidden = true
  app.start()
}

function activatePad(id: number) {
  if (room === 'jungle_temple' && id === 3) {
    message(arabic ? 'هناك قوة غريبة تمنعني من دخول هذا الممر.' : 'Some strange force is holding me back from entering this passage. Maybe there is something I need to do first?')
  }
  if (room === 'noman_midbridge' && id === 3) play('war')
  if (room === 'volcano_tunnel2') {
    if (id === 4 && state.equipped.hat !== 'obj409') {
      talk('volcano_tunnelguard', () => openCatalog(shopHere()))
    } else if (id === 3 || id === 4) {
      path = nav.route(player.actor, id === 3 ? { x: 447, y: 351 } : { x: 732, y: 248 })
    }
  }
  if (room === 'jungle_temple_corridor3') {
    if (id === 2) {
      if (storyAt(room, 733, 211)) play('yek_temple_puz')
      else travel('jungle_temple_corridor4')
    }
    if (id === 3 || id === 4) {
      if (id === 4 && storyAt(room, 415, 336)) {
        message(arabic ? 'أصلح الجسر أولاً.' : 'Repair the drawbridge first.')
        return
      }
      const near = { x: 433, y: 380 }
      const far = { x: 568, y: 312 }
      path = id === 3 ? [far, near] : [near, far]
    }
  }
  if (room === 'jungle_temple_corridor4' && (id === 4 || id === 5)) openWalls()
  if (room === 'jungle_temple_corridor4' && id === 3) {
    if (--lives === 0) travel('jungle2')
    else {
      player.actor.position.set(212, 157)
      animate(0, 0)
    }
  }
}

function animate(row: number, frame: number) {
  player.pose(row, frame)
  guests.publish(room, row, frame)
}

function update(dt: number) {
  elapsed += dt
  if (pan) camera(cameraX + pan * dt * 320, cameraY)
  if (wave > 0) {
    wave = Math.max(0, wave - dt)
    animate(wave ? 8 : facing, wave ? Math.floor((1 - wave) * 12) : 0)
  }
  if (path.length) {
    const actor = player.actor
    const next = path[0]
    facing = direction(actor, next)
    const step = walk(actor.x, actor.y, next.x, next.y, dt)
    actor.position.set(step.x, step.y)
    if (room === 'jungle_temple_corridor4' && nav.at(actor) === 3) {
      path = []
      trigger = 3
      destination = ''
      pickup = false
    } else if (step.arrived) path.shift()
    animate(facing, path.length ? 1 + Math.floor(elapsed * 21) % 10 : 0)
    const x = Math.min(actor.x - 130, Math.max(cameraX, actor.x - 770))
    camera(x, Math.min(actor.y - 110, Math.max(cameraY, actor.y - 430)))
    if (!path.length && pickup && gem.visible) {
      pickup = false
      collected.set(playerKey(room), Date.now() + 25000)
      window.setTimeout(showGem, 25100)
      collect(15)
      gather()
      const balance = element('balance')
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        balance.animate([{ transform: 'translateY(-35%)' }, { transform: 'none' }], 300)
      }
      showGem()
      refresh()
    }
    if (!path.length && trigger) {
      const pad = trigger
      trigger = 0
      activatePad(pad)
    }
    if (!path.length && destination) travel(destination)
  }
  if (!path.length && !wave && !pan) app.stop()
}

function button(label: string, x: number, y: number, action: () => void) {
  const control = document.createElement('button')
  control.dataset.action = label
  control.title = label
  control.setAttribute('aria-label', label)
  control.style.left = x / 9.25 + '%'
  control.style.top = y / 6 + '%'
  control.onclick = action
  document.querySelector('nav')!.append(control)
  return control
}

function controls() {
  const map = () => showMap(room, travel)
  const input = document.querySelector('main form input') as HTMLInputElement
  function say(text: string) {
    const words = text.trim().slice(0, 72)
    if (!words) return
    logChat(account?.name ?? 'Guest', words)
    guests.send(words)
    speak(player.actor, storeArt.textures.bubble, words, () => app.render())
  }
  const guide = (tab: number) => panels(message, say, tab)
  function toolbar(label: string, x: number, y: number, action: () => void) {
    const control = button(label, x, y, action)
    const sprite = icon(label)
    if (sprite) {
      sprite.style.zoom = 'var(--hud-scale)'
      control.append(sprite)
    } else control.textContent = label
    return control
  }
  const main = document.querySelector('main')!
  new ResizeObserver(([entry]) => {
    const scale = entry.contentRect.width / 925
    main.style.setProperty('--hud-scale', String(scale))
    document.body.style.setProperty('--shop-scale', String(Math.min(innerWidth / 550, innerHeight / 408, Math.max(1, scale))))
  }).observe(main)
  const admin = toolbar('Admin', 103, 25, async () => {
    if (!account?.admin) return
    const { showAdmin } = await import('./admin')
    const dialog = panel('Administration')
    dialog.classList.add('guide', 'social', 'moderation')
    showAdmin(dialog)
  })
  admin.hidden = !account?.admin
  toolbar('Chat history', 212, 551, () => guide(2))
  toolbar('Quick chat', 247, 551, () => guide(1))
  toolbar('Quality', 707, 551, () => guide(5))
  toolbar('Rewards', 748, 551, () => rewards(() => guide(3)))
  button('Players', 560, 42, openSocial)
  button('Battle', 410, 42, () => play('war'))
  button('Actions', 485, 42, () => guide(1))
  const show = button('Highlight objects', 177, 551, () => {
    reveal = !reveal
    hint.hidden = true
    show.setAttribute('aria-pressed', String(reveal))
    highlight()
  })
  function menu() {
    const dialog = panel(t('Menu'))
    dialog.classList.add('island-menu')
    const links = document.createElement('section')
    dialog.append(links)
    function entry(name: string, sprite: string, action: () => void) {
      choice(links, t(name), () => { dialog.close(); action() })
      const image = icon(sprite)
      if (image) links.lastElementChild!.prepend(image)
    }
    entry('Choose your character', 'Profile', () => character(false, refresh))
    entry('Inventory', 'Inventory', () => openCatalog(null))
    entry('Map', 'Map', map)
    entry('Shop', 'Shop', () => openCatalog(shopHere()))
    entry('Players & mail', 'Players', openSocial)
    entry('Activities', 'Battle', () => activitiesMenu(() => openCatalog(shopHere())))
    entry('Rewards', 'Rewards', () => rewards(() => guide(3)))
    entry('Help', 'Help', () => guide(0))
    entry('Tutorial Island', 'Travel', () => travel('tutorial_island'))
    entry('Login', 'Logout', () => location.assign('/login'))
  }
  button('Profile', 300, 42, () => {
    const dialog = panel(account?.name ?? t('Guest'))
    dialog.classList.add('island-menu')
    const list = document.createElement('section')
    const summary = document.createElement('strong')
    summary.textContent = state.owned.length + ' ' + t('items') + ' · ' + progress() + '/9 ' + t('gems')
    summary.style.gridColumn = '1 / -1'
    list.append(summary)
    dialog.append(list)
    choice(list, t('Menu'), () => { dialog.close(); menu() })
    choice(list, t('Login'), () => location.assign('/login'))
    choice(list, account ? 'Players & mail' : 'Sign in / Register', () => {
      dialog.close()
      openSocial()
    })
    choice(list, 'Quest journal', () => {
      dialog.close()
      const journal = panel('Quest journal')
      journal.classList.add('guide', 'social')
      const article = document.createElement('article')
      journal.append(article)
      for (const hint of storyLog()) {
        const line = document.createElement('p')
        line.textContent = hint
        article.append(line)
      }
    })
    choice(list, 'Island artwork', () => { dialog.close(); showArtwork() })
    choice(list, 'Game and panel symbols', () => { dialog.close(); showSymbols() })
    choice(list, 'Interface icons', () => { dialog.close(); showIcons() })
    choice(list, 'Choose your character', () => {
      dialog.close()
      character(false, refresh)
    })
  })
  button('Inventory', 339, 42, () => openCatalog(null))
  button('Map', 380, 42, map)
  button('Home', 594, 42, () => travel(home()))
  button('Wave', 662, 42, () => {
    if (!path.length) { wave = 1; app.start() }
  })
  button('Activities', 816, 23, () => activitiesMenu(() => openCatalog(shopHere())))
  const audio = button('Sound', 844, 23, () => {
    toggleSound()
    updateSound()
  })
  function updateSound() {
    audio.setAttribute('aria-pressed', String(sound))
    audio.title = t(sound ? 'Mute sound' : 'Turn sound on')
  }
  updateSound()
  button('Travel', 763, 23, map)
  button('Help', 788, 23, () => guide(0))
  button('Fullscreen', 874, 23, () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
  element('balance').onclick = () => openCatalog(shopHere())
  notice.onclick = cancel
  app.canvas.onpointerdown = move
  app.canvas.onpointermove = hover
  app.canvas.onpointerleave = () => { hint.hidden = true; highlight() }
  document.onkeydown = event => {
    if (event.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return
    if (event.key === 'Escape') {
      leaveGame()
      cancel()
    }
    if (document.querySelector('main .player')) return
    if (event.key.toLowerCase() === 'h' && !event.repeat) show.click()
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      pan = event.key === 'ArrowLeft' ? -1 : 1
      app.start()
    }
  }
  window.onblur = document.onkeyup = () => pan = 0
  document.querySelector('form')!.onsubmit = event => {
    event.preventDefault()
    say(input.value)
    input.value = ''
  }
}

async function start() {
  await app.init({ resolution: quality, width: 925, height: 600, autoStart: false, background: 0x153c2d })
  window.addEventListener('island-quality', () => {
    app.renderer.resize(925, 600, quality)
    app.render()
  })
  element('world').append(app.canvas)
  player = await createAvatar()
  const ui = await Assets.load<Spritesheet>('/sheets/interface.json')
  decor = await Assets.load<Spritesheet>('/sheets/decor.json')
  gem.texture = ui.textures.gem
  gem.anchor.set(.5)
  gem.scale.set(.72)
  app.stage.addChild(scene, new Sprite(ui.textures.hud))
  let ready = false
  function showGame() {
    if (ready || (location.pathname.startsWith('/game') && !account)) return
    ready = true
    document.querySelector('main')!.hidden = false
    if (!state.onboarded) character(true, tutorial => {
      refresh()
      if (tutorial) travel('tutorial_island')
    })
  }
  storeArt = await Assets.load<Spritesheet>('/sheets/store.json')
  chest.anchor.set(21 / 46, 24 / 40)
  chest.position.set(507, 219)
  guests = connectGuests(player.actor, storeArt.textures.bubble, () => app.render(), data => receiveSocial(data, () => {
    if (room) {
      objects = objectsIn(room)
      refresh()
      showGem()
      showGame()
    }
  }, message))
  scene.addChild(background, furniture, chest, gem, guests.layer, player.actor, foreground)
  app.ticker.maxFPS = 21
  app.ticker.add(ticker => update(ticker.deltaMS / 1000))
  await travel(market)
  controls()
  showGame()
}
start()
