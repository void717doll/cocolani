import { icon, items, type Item } from './items'
import { arabic, t } from './language'
import { buy, equip, remove, state } from './state'
import './catalog.css'

const shops: Record<string, string> = {
  market: 'Jungle market',
  dock: 'Volcano market',
  grove: 'Island traders',
}

function purchased(item: Item) {
  const dialog = document.createElement('dialog')
  dialog.className = 'purchase'
  dialog.innerHTML = `<header>${arabic ? 'تم الشراء' : 'Purchased'}</header>
    ${icon(item)}<strong>${t(item.name)}</strong><span>${item.price}</span>
    <button>${arabic ? 'حسنًا' : 'OK'}</button>`
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}

export function catalog(shop: string | null, refresh: () => void, placeDecor: (item: Item) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'catalog'
  dialog.setAttribute('aria-labelledby', 'catalog-title')
  dialog.innerHTML = `
    <h2 id="catalog-title">${shop ? t(shops[shop]) : t('My bag')}</h2>
    <select aria-label="Item type">
      <option value="">All items</option>
      <option value="hat">Hats</option>
      <option value="hair">Hair</option>
      <option value="hand">Handhelds</option>
      <option value="decor">Decor</option>
    </select>
    <output></output>
    <button class="close" aria-label="Close"></button>
    <div class="catalog-grid"></div>
    <button class="prev" aria-label="Previous"></button>
    <span class="page" aria-live="polite"></span>
    <button class="next" aria-label="Next"></button>`
  const grid = dialog.querySelector<HTMLElement>('.catalog-grid')!
  const filter = dialog.querySelector('select')!
  const balance = dialog.querySelector('output')!
  const previous = dialog.querySelector<HTMLButtonElement>('.prev')!
  const next = dialog.querySelector<HTMLButtonElement>('.next')!
  const counter = dialog.querySelector<HTMLElement>('.page')!
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  let page = 0

  function render() {
    balance.textContent = t(state.coins + ' coins')
    const stock = items.filter(item => (shop ? item.shop === shop : state.owned.includes(item.id)) &&
      (!filter.value || filter.value === item.slot))
    const pages = Math.max(1, Math.ceil(stock.length / 8))
    page = Math.max(0, Math.min(page, pages - 1))
    previous.disabled = page === 0
    next.disabled = page === pages - 1
    counter.textContent = (page + 1) + ' / ' + pages
    grid.replaceChildren()
    for (const item of stock.slice(page * 8, page * 8 + 8)) {
      const owned = state.owned.includes(item.id)
      const card = document.createElement('div')
      card.className = 'catalog-item'
      card.innerHTML = `${icon(item)}<span>${item.price}</span><strong>${t(item.name)}</strong>`
      const action = document.createElement('button')
      card.append(action)
      if (!owned) {
        action.textContent = arabic ? 'شراء' : 'Buy'
        action.disabled = item.price > state.coins
      } else if (item.slot === 'decor') {
        const placed = state.decor.some(piece => piece.id === item.id)
        action.textContent = placed ? t('Pack up') : arabic ? 'ضع' : 'Place'
      } else {
        action.textContent = t(state.equipped[item.slot] === item.id ? 'Remove' : 'Equip')
      }
      action.setAttribute('aria-label', action.textContent + ' · ' + t(item.name))
      action.onclick = () => {
        if (!owned) {
          if (!buy(item)) return
          purchased(item)
        } else if (item.slot !== 'decor') equip(item)
        else if (state.decor.some(piece => piece.id === item.id)) remove(item)
        else {
          dialog.close()
          placeDecor(item)
          return
        }
        refresh()
        render()
      }
      grid.append(card)
    }
    if (!stock.length) {
      const empty = document.createElement('p')
      empty.textContent = state.owned.length ? 'No items in this category.' : 'Your bag is empty. Visit a shop to pick up your first item.'
      grid.append(empty)
    }
  }
  filter.onchange = () => { page = 0; render() }
  previous.onclick = () => { page--; render() }
  next.onclick = () => { page++; render() }
  render()
  document.body.append(dialog)
  dialog.showModal()
}
