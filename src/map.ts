import './map.css'
import data from './rooms.json'

export const rooms: Record<string, { name: string, spawn: number[], entries: Record<string, number[]>, exits: Record<string, string>, front: boolean }> = data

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
  for (const [id, { name }] of Object.entries(rooms)) {
    const button = document.createElement('button')
    button.innerHTML = `<img loading="lazy" src="/world/${id}.webp" alt="">${name}`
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
