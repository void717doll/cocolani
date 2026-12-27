import { Assets, type Spritesheet, Texture } from 'pixi.js'
import world from './world.json'
import './map.css'
import data from './rooms.json'

export const rooms: Record<string, { name: string, spawn: number[], entries: Record<string, number[]>, exits: Record<string, string>, front: boolean }> = data

export async function loadRoomArt(id: string): Promise<{ back: Texture, front: Texture }> {
  const { sheet } = world[id as keyof typeof world]
  const { textures } = await Assets.load<Spritesheet>('/sheets/world-' + sheet + '.json')
  return { back: textures[id], front: textures[id + '-front'] ?? Texture.EMPTY }
}

export function showMap(current: string, travel: (id: string) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'island-map'
  dialog.setAttribute('aria-label', 'Island map')
  dialog.innerHTML = `
    <header>
      <h2>Island map</h2>
      <button aria-label="Close map">×</button>
    </header>
    <div class="islands">
      <button data-island="jungle_village"><i></i>Jungle Centre</button>
      <button data-island="volcano_village"><i></i>Volcano Centre</button>
    </div>
    <div class="destinations"></div>`
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()

  for (const shortcut of dialog.querySelectorAll<HTMLButtonElement>('[data-island]')) {
    shortcut.onclick = () => {
      dialog.close()
      travel(shortcut.dataset.island!)
    }
  }

  const grid = dialog.querySelector('.destinations')!
  for (const [i, id] of Object.keys(rooms).entries()) {
    const button = document.createElement('button')
    const preview = document.createElement('i')
    const x = 3 + i % 6 * 326
    const y = 3 + Math.floor(i / 6) * 186
    preview.style.backgroundPosition = `${100 * x / (1956 - 320)}% ${100 * y / (1488 - 180)}%`
    button.append(preview, rooms[id].name)
    if (id === current) {
      button.setAttribute('aria-current', 'location')
      button.insertAdjacentHTML('beforeend', '<span>You are here</span>')
    }
    button.onclick = () => {
      dialog.close()
      if (id !== current) travel(id)
    }
    grid.append(button)
  }
  document.body.append(dialog)
  dialog.showModal()
}
