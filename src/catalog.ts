import { icon, items, type Item } from './items'
import { buy, equip, remove, state } from './state'
import './catalog.css'

const shops: Record<string, string> = {
  market: 'Palm Boutique',
  dock: 'Pier Supplies',
  grove: 'Canopy Crafts',
}

export function catalog(shop: string | null, refresh: () => void, placeDecor: (item: Item) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'catalog'
  dialog.setAttribute('aria-labelledby', 'catalog-title')
  dialog.innerHTML = `
    <div class="catalog-heading">
      <h2 id="catalog-title">${shop ? shops[shop] : 'My bag'}</h2>
      <button aria-label="Close">×</button>
    </div>
    <div class="catalog-tools">
      <select aria-label="Item type">
        <option value="">All items</option>
        <option value="hat">Hats</option>
        <option value="neck">Necklaces</option>
        <option value="hand">Handhelds</option>
        <option value="decor">Decor</option>
      </select>
      <output></output>
    </div>
    <div class="catalog-grid"></div>`
  const grid = dialog.querySelector<HTMLElement>('.catalog-grid')!
  const filter = dialog.querySelector('select')!
  const balance = dialog.querySelector('output')!
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()

  function render() {
    balance.textContent = `${state.coins} coins`
    const cards: HTMLElement[] = []
    for (const item of items) {
      const owned = state.owned.includes(item.id)
      if (shop ? item.shop !== shop : !owned) continue
      if (filter.value && filter.value !== item.slot) continue

      const card = document.createElement('div')
      card.className = 'catalog-item'
      card.innerHTML = `${icon(item)}<span>${item.name}</span>`
      const action = document.createElement('button')
      card.append(action)
      if (!owned) {
        action.textContent = `Buy · ${item.price}`
        action.disabled = item.price > state.coins
      } else if (item.slot === 'decor') {
        const placed = state.decor.some(piece => piece.id === item.id)
        action.textContent = placed ? 'Pack up' : 'Place at home'
      } else {
        action.textContent = state.equipped[item.slot] === item.id ? 'Remove' : 'Equip'
      }
      action.onclick = () => {
        if (!owned) buy(item)
        else if (item.slot !== 'decor') equip(item)
        else if (state.decor.some(piece => piece.id === item.id)) remove(item)
        else {
          dialog.close()
          placeDecor(item)
          return
        }
        refresh()
        const index = cards.indexOf(card)
        render()
        grid.children[index]?.querySelector('button')?.focus({ preventScroll: true })
      }
      cards.push(card)
    }
    grid.replaceChildren(...cards)
    if (!cards.length) {
      const empty = document.createElement('p')
      empty.textContent = state.owned.length ? 'No items in this category.' : 'Your bag is empty. Visit a shop to pick up your first item.'
      grid.append(empty)
    }
  }

  filter.onchange = () => {
    render()
    grid.scrollTop = 0
  }
  render()
  document.body.append(dialog)
  dialog.showModal()
}
