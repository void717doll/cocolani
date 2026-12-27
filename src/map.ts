import { t } from './language'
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

// original player popup timeline, with the scroll opening followed by the side tab.
export function unfold(paper: HTMLElement, start: number, reverse = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const frames = Array.from({length: 8}, (_, i) => {
    const index = start + i
    return { backgroundPosition: `-${index % 4 * 512}px -${Math.floor(index / 4) * 345}px`, easing: 'steps(1)' }
  })
  paper.animate(frames, { duration: 330, direction: reverse ? 'reverse' : 'normal' })
}

export function showMap(current: string, travel: (id: string) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'travel-map'
  dialog.setAttribute('aria-label', t('Island map'))
  dialog.innerHTML = `
    <div class="paper"></div>
    <header>
      <strong>Map</strong>
      <button data-tab="Profile"></button>
      <button data-tab="Rewards"></button>
      <button data-tab="Inventory"></button>
      <button aria-label="Map" aria-current="page" disabled></button>
      <button aria-label="Close map" class="close"></button>
    </header>
    <section>
      <button class="island"></button>
      <button data-island="jungle_village">Jungle Centre</button>
      <button data-island="volcano_village">Volcano Centre</button>
    </section>
    <button class="tab" aria-label="Travel" aria-expanded="false"></button>
    <aside hidden></aside>`
  const paper = dialog.querySelector<HTMLElement>('.paper')!
  const island = dialog.querySelector<HTMLButtonElement>('.island')!
  const tab = dialog.querySelector<HTMLButtonElement>('.tab')!
  const list = dialog.querySelector('aside')!
  const close = dialog.querySelector<HTMLButtonElement>('.close')!
  close.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
    const name = button.dataset.tab!
    button.setAttribute('aria-label', t(name))
    button.title = t(name)
    button.onclick = () => {
      dialog.close()
      document.querySelector<HTMLButtonElement>(`nav [data-action="${name}"]`)?.click()
    }
  }

  function visit(id: string) {
    dialog.close()
    if (id !== current) travel(id)
  }

  const volcano = current.startsWith('volcano') || current.startsWith('home_tribe2')
  const centre = volcano ? 'volcano_village' : 'jungle_village'
  island.classList.toggle('volcano', volcano)
  island.title = t(rooms[centre].name)
  island.setAttribute('aria-label', island.title)
  island.onclick = () => visit(centre)
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-island]')) {
    button.onclick = () => visit(button.dataset.island!)
  }
  for (const [id, room] of Object.entries(rooms)) {
    const button = document.createElement('button')
    button.textContent = t(room.name)
    if (id === current) button.setAttribute('aria-current', 'location')
    button.onclick = () => visit(id)
    list.append(button)
  }
  tab.onclick = () => {
    const open = list.hidden
    list.hidden = !open
    tab.setAttribute('aria-expanded', String(open))
    dialog.classList.toggle('expanded', open)
    unfold(paper, 8, !open)
    if (open) list.querySelector('[aria-current]')?.scrollIntoView({block: 'center'})
  }
  document.body.append(dialog)
  dialog.showModal()
  unfold(paper, 0)
}
