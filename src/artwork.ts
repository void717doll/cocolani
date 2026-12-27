import './map.css'

type Frame = { x: number, y: number, w: number, h: number }
type Sheet = {
  frames: Record<string, { frame: Frame, sources: { id: string }[] }>
  meta: { image: string, pages: number }
}

async function sheet(collection: string, index: number): Promise<Sheet> {
  const response = await fetch('/sheets/' + collection + '-' + index + '.json')
  if (!response.ok) throw new Error('missing artwork')
  return response.json()
}

export function showArtwork() {
  return gallery('legacy')
}

export function showSymbols() {
  return gallery('symbols')
}

async function gallery(collection: 'legacy' | 'symbols') {
  const symbols = collection === 'symbols'
  const title = symbols ? 'Game and panel symbols' : 'Island artwork'
  const dialog = document.createElement('dialog')
  dialog.className = 'island-map'
  dialog.style.width = 'min(1000px, 96vw)'
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML = `
    <header><h2>${title}</h2><button aria-label="Close">×</button></header>
    <select aria-label="Artwork source" style="width:100%;padding:6px;font:inherit"></select>
    <div style="display:grid;grid-template-columns:minmax(0,1fr);place-items:center;height:55dvh;margin:10px 0;background:#e4f4ec">
      <canvas hidden style="max-width:100%;max-height:55dvh;touch-action:auto"></canvas>
    </div>
    <div style="display:flex;gap:10px;align-items:center;justify-content:space-between">
      <button style="padding:6px 12px">Previous</button>
      <output>Loading…</output>
      <button style="padding:6px 12px">Next</button>
    </div>`
  const [close, previous, next] = dialog.querySelectorAll('button')
  const select = dialog.querySelector('select')!
  const status = dialog.querySelector('output')!
  const canvas = dialog.querySelector('canvas')!
  close.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()

  try {
    const first = await sheet(collection, 0)
    const pages = await Promise.all(Array.from({length: first.meta.pages}, (_, i) => i ? sheet(collection, i) : first))
    if (!dialog.open) return
    const images = pages.flatMap(({ frames, meta }) => Object.values(frames).flatMap(({ frame, sources }) =>
      sources.map(({ id }) => ({ id, frame, url: '/sheets/' + meta.image }))
    ))
    const order = new Intl.Collator('en', { numeric: true })
    images.sort((a, b) => order.compare(a.id, b.id))
    const menus = new Map<string, HTMLOptGroupElement>()
    for (const [i, image] of images.entries()) {
      const [kind, source, number] = image.id.split('/')
      const name = source.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2')
      const label = symbols ? (kind === 'games' ? 'Game · ' : 'Panel · ') + name
        : kind === 'panels' ? 'Panels' : 'Bitmaps'
      let menu = menus.get(label)
      if (!menu) {
        menu = document.createElement('optgroup')
        menu.label = label
        menus.set(label, menu)
      }
      const caption = !symbols && kind === 'panels' ? name : name + ' · ' + number
      menu.append(new Option(caption, String(i)))
    }
    const source = document.createElement('select')
    if (symbols) {
      source.setAttribute('aria-label', 'Game or panel')
      source.style.cssText = select.style.cssText
      select.setAttribute('aria-label', 'Symbol')
      select.before(source)
      for (const [label, menu] of menus) {
        source.add(new Option(label, menu.children[0].getAttribute('value')!))
        select.append(menu)
      }
      source.onchange = () => {
        select.value = source.value
        render()
      }
    }
    else select.append(menus.get('Panels')!, menus.get('Bitmaps')!)

    function render() {
      const index = select.selectedIndex
      if (symbols) source.selectedIndex = Array.from(select.children).indexOf(select.selectedOptions[0].parentElement!)
      const { frame, url } = images[Number(select.value)]
      const image = new Image()
      status.textContent = 'Loading…'
      canvas.hidden = true
      image.onload = () => {
        if (!dialog.open || index !== select.selectedIndex) return
        canvas.width = frame.w
        canvas.height = frame.h
        canvas.getContext('2d')!.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h)
        canvas.setAttribute('aria-label', select.selectedOptions[0].text)
        canvas.hidden = false
        status.textContent = (index + 1) + ' / ' + images.length
      }
      image.onerror = () => {
        if (index === select.selectedIndex) status.textContent = 'Image unavailable'
      }
      image.src = url
    }
    function step(direction: number) {
      select.selectedIndex = (select.selectedIndex + direction + images.length) % images.length
      render()
    }
    previous.onclick = () => step(-1)
    next.onclick = () => step(1)
    select.onchange = render
    render()
  } catch {
    status.textContent = 'Artwork unavailable'
  }
}
