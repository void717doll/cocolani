import { icon, items, type Item } from './items'
import { arabic, t } from './language'
import { buy, equip, remove, state } from './state'
import './catalog.css'

function purchased(item: Item, volcano: boolean) {
  const dialog = document.createElement('dialog')
  dialog.className = 'purchase'
  dialog.classList.toggle('volcano', volcano)
  dialog.innerHTML = `<header>${arabic ? 'تم شراؤه' : 'PURCHASED'}</header>
    ${icon(item)}<strong>${t(item.name)}</strong><span>${item.price}</span>
    <button>${arabic ? 'موافق' : 'OK'}</button>`
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}

export function catalog(shop: string | null, refresh: () => void, placeDecor: (item: Item) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = shop ? 'catalog' : 'catalog inventory'
  const volcano = shop === 'dock'
  dialog.classList.toggle('volcano', volcano)
  dialog.setAttribute('aria-labelledby', 'catalog-title')
  dialog.innerHTML = `
    <h2 id="catalog-title"></h2>
    <button class="close" aria-label="${arabic ? 'إغلاق' : 'Close'}"></button>
    <div class="catalog-grid"></div>`
  const grid = dialog.querySelector<HTMLElement>('.catalog-grid')!
  const heading = dialog.querySelector('h2')!
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()

  function render(stock: Item[]) {
    grid.replaceChildren()
    for (const item of stock) {
      const owned = state.owned.includes(item.id)
      const card = document.createElement('div')
      card.className = 'catalog-item'
      card.innerHTML = icon(item) + (shop ? `<span>${item.price}</span>` : '') + `<strong>${t(item.name)}</strong>`
      const action = document.createElement('button')
      card.append(action)
      const placed = state.decor.some(piece => piece.id === item.id)
      let label
      if (shop) {
        label = arabic ? 'شراء' : 'BUY'
        action.disabled = owned || item.price > state.coins
      } else if (item.slot === 'decor') {
        label = placed ? t('Pack up') : t('Place at home')
        action.setAttribute('aria-pressed', String(placed))
      } else {
        const worn = state.equipped[item.slot] === item.id
        label = t(worn ? 'Remove' : 'Equip')
        action.setAttribute('aria-pressed', String(worn))
      }
      if (shop) action.textContent = label
      action.title = label + ' · ' + t(item.name)
      action.setAttribute('aria-label', action.title)
      action.onclick = () => {
        if (shop) {
          if (!buy(item)) return
          purchased(item, volcano)
        } else if (item.slot !== 'decor') equip(item)
        else if (placed) remove(item)
        else {
          dialog.close()
          placeDecor(item)
          return
        }
        refresh()
        render(stock)
      }
      grid.append(card)
    }
    if (!stock.length) {
      const empty = document.createElement('p')
      empty.textContent = t(state.owned.length ? 'No items in this category.' : 'Your bag is empty. Visit a shop to pick up your first item.')
      grid.append(empty)
    }
    for (const name of grid.querySelectorAll('strong')) {
      let size = shop ? 12 : 9
      while (name.scrollWidth > name.clientWidth && size > 7) name.style.fontSize = --size + 'px'
    }
  }

  document.body.append(dialog)
  dialog.showModal()
  if (!shop) {
    heading.textContent = arabic ? 'مخزن' : 'MY INVENTORY'
    const tabs = document.createElement('div')
    tabs.className = 'inventory-tabs'
    dialog.append(tabs)
    for (const name of ['Profile', 'Rewards', 'Inventory', 'Map']) {
      const tab = document.createElement('button')
      tab.title = t(name)
      tab.disabled = name === 'Inventory'
      tab.setAttribute('aria-label', tab.title)
      tab.onclick = () => {
        dialog.close()
        document.querySelector<HTMLButtonElement>(`nav [data-action="${name}"]`)?.click()
      }
      tabs.append(tab)
    }
    const filters = document.createElement('div')
    filters.className = 'filters'
    dialog.append(filters)
    const owned = items.filter(item => state.owned.includes(item.id))
    for (const [index, title] of (arabic ? ['الأثاث','الملابس','الكل'] : ['Furniture Items','Clothing Items','All Items']).entries()) {
      const button = document.createElement('button')
      button.title = title
      button.setAttribute('aria-label', title)
      button.onclick = () => {
        for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter === button))
        grid.scrollTop = 0
        render(owned.filter(item => index === 2 || (item.slot === 'decor') === (index === 0)))
      }
      filters.append(button)
      if (index === 2) button.click()
    }
    return
  }

  dialog.insertAdjacentHTML('beforeend', `
    <button class="prev" aria-label="${arabic ? 'السابق' : 'Previous'}"></button>
    <span class="page" aria-live="polite"></span>
    <button class="next" aria-label="${arabic ? 'التالي' : 'Next'}"></button>`)
  const previous = dialog.querySelector<HTMLButtonElement>('.prev')!
  const next = dialog.querySelector<HTMLButtonElement>('.next')!
  const counter = dialog.querySelector<HTMLElement>('.page')!
  const stock = items.filter(item => item.shop === shop)
  const pages: Item[][] = []
  for (const furniture of [shop === 'grove', shop !== 'grove']) {
    const group = stock.filter(item => (item.slot === 'decor') === furniture)
    for (let i = 0; i < group.length; i += 8) pages.push(group.slice(i, i + 8))
  }
  let page = 0
  function showPage(index: number) {
    page = index
    previous.hidden = page === 0
    next.hidden = page === pages.length - 1
    counter.textContent = (page + 1) + ' / ' + pages.length
    heading.textContent = pages[page][0].slot === 'decor'
      ? arabic ? 'متجر الأثاث' : 'FURNITURE STORE'
      : arabic ? 'متجر إكسسوارات' : 'ACCESSORIES STORE'
    render(pages[page])
  }
  previous.onclick = () => showPage(page - 1)
  next.onclick = () => showPage(page + 1)
  showPage(0)
}
