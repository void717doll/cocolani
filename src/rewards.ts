import { games } from './games'
import { arabic, t } from './language'
import { unfold } from './map'
import { medalGames, medalTier } from './medals'
import { account, playerKey } from './state'
import './panels.css'

function medal(id: string, tier: number) {
  const index = medalGames.indexOf(id)
  const image = document.createElement('i')
  image.className = 'medal'
  image.style.backgroundPosition = `-${index % 6 * 110 + 3}px -${(Math.floor(index / 6) * 3 + tier - 1) * 120 + 3}px`
  const level = (arabic ? ['برونز', 'فضة', 'ذهب'] : ['bronze', 'silver', 'gold'])[tier - 1]
  image.title = t(games[id]) + ' · ' + level
  return image
}

export function showAward(id: string, tier: number) {
  if (!tier) return
  const host = document.querySelector<HTMLElement>('main .player[data-game]')
  if (!host || host.dataset.game !== id || host.classList.contains('playing')) return
  const award = document.createElement('div')
  award.className = 'medal-award'
  const image = medal(id, tier)
  award.append(image)
  award.setAttribute('role', 'img')
  award.setAttribute('aria-label', image.title)
  host.append(award)
  const duration = 129 * 1000 / 24
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const frames = Array.from({ length: 129 }, (_, i) => ({
      backgroundPosition: `-${i % 12 * 136}px -${Math.floor(i / 12) * 136}px`,
      easing: 'steps(1)',
    }))
    award.animate(frames, duration)
    image.animate([
      { offset: 0, scale: '.34', opacity: 0 },
      { offset: 5 / 128, scale: '.82', opacity: 1 },
      { offset: 9 / 128, scale: '.72' },
      { offset: 117 / 128, scale: '.72' },
      { offset: 121 / 128, scale: '.82', opacity: 1 },
      { offset: 1, scale: '.34', opacity: 0 },
    ], duration)
  }
  window.setTimeout(() => award.remove(), duration)
}

function discovered(id: string) {
  if (account?.scores[id] !== undefined || medalTier(id)) return true
  try {
    return localStorage.getItem(playerKey('cocolani.best.' + id)) !== null
  } catch {
    return false
  }
}

export function rewards(daily: () => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'travel-map awards'
  const title = arabic ? 'جوائز' : 'AWARDS'
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML = `
    <div class="paper"></div>
    <header><strong>${title}</strong></header>
    <section></section>
    <footer><span></span><span></span></footer>
    <button class="tab" aria-label="${arabic ? 'العملات والمكافآت' : 'Coins and rewards'}"></button>`
  dialog.onclose = () => dialog.remove()
  const heading = dialog.querySelector('header')!
  for (const name of ['Profile', 'Rewards', 'Inventory', 'Map', 'Close']) {
    const button = document.createElement('button')
    button.title = t(name)
    button.setAttribute('aria-label', button.title)
    if (name === 'Rewards') {
      button.disabled = true
      button.setAttribute('aria-current', 'page')
    }
    if (name === 'Close') button.className = 'close'
    button.onclick = () => {
      dialog.close()
      if (name !== 'Close') document.querySelector<HTMLButtonElement>(`nav [data-action="${name}"]`)?.click()
    }
    heading.append(button)
  }
  const tab = dialog.querySelector<HTMLButtonElement>('.tab')!
  tab.title = tab.getAttribute('aria-label')!
  tab.onclick = () => { dialog.close(); daily() }
  const grid = dialog.querySelector('section')!
  for (const id of medalGames) {
    const tier = medalTier(id)
    if (!tier) continue
    const cell = document.createElement('div')
    const image = medal(id, tier)
    cell.title = image.title
    cell.setAttribute('aria-label', cell.title)
    const label = document.createElement('span')
    label.textContent = t(games[id])
    cell.append(image, label)
    grid.append(cell)
  }
  const earned = grid.childElementCount
  if (!earned) grid.textContent = arabic ? 'بلا جوائز' : 'No awards'
  const [found, count] = dialog.querySelectorAll('footer span')
  const played = Object.keys(games).filter(discovered).length
  const total = Object.keys(games).length
  found.textContent = arabic ? `${played} من ${total} الألعاب المكتشفة` : `${played} of ${total} games discovered.`
  count.textContent = arabic ? `${earned} من ${medalGames.length} الميداليات المُكتسبة` : `${earned} of ${medalGames.length} medals earned.`
  document.body.append(dialog)
  dialog.showModal()
  for (const label of grid.querySelectorAll('span')) {
    let size = 9
    while (label.scrollWidth > label.clientWidth && size > 5) label.style.fontSize = --size + 'px'
  }
  unfold(dialog.querySelector('.paper')!, 0)
}
