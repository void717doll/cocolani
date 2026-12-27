import './map.css'

export const rooms: Record<string, string> = {
  market: 'Palm Cove',
  dock: 'Lantern Pier',
  grove: 'Misty Grove',
  home: 'My Bungalow',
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
    <div class="destinations"></div>`
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()

  const grid = dialog.querySelector('.destinations')!
  for (const [id, name] of Object.entries(rooms)) {
    const button = document.createElement('button')
    button.innerHTML = `<img src="/${id}.png" alt="">${name}`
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
