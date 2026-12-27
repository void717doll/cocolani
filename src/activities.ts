import { arabic, toggleLanguage } from './language'
import { account } from './state'
import data from './activities.json'
import conversations from './dialogue.json'
import './activities.css'
import './dialogue.css'
import { games, run } from './arcade'

type Activity = {
  people: [string, number, number][]
  audio: [string, boolean][]
  games: string[]
}
type Dialogue = {
  name: string
  lines: Record<string, [string, [string, string][], string]>
  game: string
}
const activities = data as unknown as Record<string, Activity>
const scripts = conversations as unknown as Record<string, Dialogue>
const soundKey = 'cocolani.sound'
export let sound = false
try {
  sound = localStorage.getItem(soundKey) === 'on'
} catch { /* muted by default */ }
let tracks: HTMLAudioElement[] = []
let current: Activity
function playAudio() {
  for (const track of tracks) track.pause()
  tracks = []
  if (!sound || active) return
  for (const [name, loop] of current.audio) {
    const audio = new Audio('/audio/' + name)
    audio.volume = .35
    audio.loop = loop
    tracks.push(audio)
    audio.play().catch(() => {})
  }
}

export function enterRoom(id: string) {
  current = activities[id]
  playAudio()
}

export function toggleSound() {
  sound = !sound
  try {
    localStorage.setItem(soundKey, sound ? 'on' : 'off')
  } catch { /* keep the session setting */ }
  playAudio()
  return sound
}

export function choice(container: HTMLElement, text: string, action: () => void) {
  const button = document.createElement('button')
  button.textContent = text
  button.onclick = action
  container.append(button)
}

export function panel(title: string) {
  const dialog = document.createElement('dialog')
  dialog.className = 'activity'
  const heading = document.createElement('header')
  if (title === account?.name) heading.translate = false
  heading.textContent = title
  choice(heading, '×', () => dialog.close())
  dialog.append(heading)
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}

let active: HTMLElement | undefined

export function leaveGame() {
  if (!active) return
  const game = active
  active = undefined
  game.remove()
  game.dispatchEvent(new Event('close'))
  playAudio()
}

export function play(id: string, peer?: Parameters<typeof run>[2]) {
  leaveGame()
  const stage = document.createElement('section')
  stage.className = 'player'
  active = stage
  const close = document.createElement('button')
  close.className = 'exit-game'
  close.setAttribute('aria-label', arabic ? 'إغلاق' : 'Close')
  close.onclick = leaveGame
  stage.append(close)
  stage.addEventListener('leave', leaveGame)
  document.querySelector('main nav')!.before(stage)
  for (const track of tracks) track.pause()
  run(stage, id, peer)
  return stage
}

function script(id: string) {
  return scripts[id + (arabic ? '_l1' : '_l0')]
}

export function personAt(x: number, y: number) {
  const person = current.people.find(([, px, py]) => Math.abs(px - x) < 36 && Math.abs(py - 30 - y) < 56)
  if (person) return { id: person[0], name: script(person[0]).name }
}

export function talk(id: string, shop: () => void) {
  const { name, lines, game } = script(id)
  const dialog = panel(name)
  dialog.className = 'dialogue'
  dialog.dataset.npc = id
  dialog.setAttribute('aria-label', name)
  dialog.querySelector('button')!.setAttribute('aria-label', arabic ? 'إغلاق' : 'Close')
  const content = document.createElement('section')
  content.dir = arabic ? 'rtl' : 'ltr'
  dialog.append(content)
  function show(key: string) {
    const [text, replies, next] = lines[key] ?? lines['1']
    const paragraph = document.createElement('p')
    paragraph.textContent = text
    content.replaceChildren(paragraph)
    content.scrollTop = 0
    for (const [answer, link] of replies) {
      choice(content, answer, () => {
        if (id === 'jungle_village' && key === '4' && answer === replies[0][0]) {
          dialog.close()
          shop()
        } else if (lines[link]) show(link)
        else dialog.close()
      })
    }
    if (id === 'jungle_village' && (key === '2' || key === '3')) choice(content, arabic ? 'رجوع' : 'Back', () => show('1'))
    if (!replies.length && lines[next]) choice(content, arabic ? 'تابع' : 'Continue', () => show(next))
    if (!replies.length && !lines[next]) choice(content, arabic ? 'وداعاً' : 'Bye', () => dialog.close())
    if (games[game]) choice(content, games[game], () => { dialog.close(); play(game) })
  }
  show('1')
}

export function activitiesMenu(shop: () => void) {
  const dialog = panel(arabic ? 'أنشطة الجزيرة' : 'Island activities')
  dialog.classList.add('island-menu', 'directory')
  const tabs = document.createElement('div')
  const list = document.createElement('section')
  dialog.append(tabs, list)
  const ids = [...new Set([...current.games, ...Object.keys(games)])]
  function entry(name: string, action: () => void) {
    choice(list, name, () => {
      dialog.close()
      action()
    })
  }
  function show(page: number) {
    list.replaceChildren()
    for (const [index, tab] of [...tabs.children].entries()) {
      tab.setAttribute('aria-pressed', String(index === page))
    }
    if (page === 0) {
      for (const [id] of current.people) entry(script(id).name, () => talk(id, shop))
      entry(arabic ? 'المتجر' : 'Shop', shop)
      entry(arabic ? 'English' : 'العربية', toggleLanguage)
    } else {
      for (const id of ids.slice((page - 1) * 10, page * 10)) entry(games[id], () => play(id))
    }
  }
  choice(tabs, arabic ? 'الجزيرة' : 'Island', () => show(0))
  for (let i = 1; i <= Math.ceil(ids.length / 10); i++) {
    choice(tabs, (arabic ? 'ألعاب ' : 'Arcade ') + i, () => show(i))
  }
  show(0)
}

export function people() {
  return current.people.map(([id, x, y]) => ({x, y: y - 30, label: script(id).name}))
}
