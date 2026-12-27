type Frame = { x: number, y: number, w: number, h: number }
type Sheet = {
  frames: Record<string, { frame: Frame, label: string }>
  meta: { size: { w: number, h: number } }
}

// keep the toolbar synchronous without loading the full animation indexes.
const controls = new Map<string, [number, number, number, number]>([
  ['profile', [726, 415, 22, 29]],
  ['inventory', [740, 316, 26, 29]],
  ['map', [705, 286, 29, 31]],
  ['home', [667, 332, 26, 28]],
  ['wave', [157, 506, 20, 17]],
  ['actions', [749, 243, 32, 32]],
  ['players', [818, 431, 23, 23]],
  ['chat history', [425, 561, 28, 10]],
  ['quick chat', [91, 279, 38, 55]],
  ['help', [854, 430, 18, 30]],
  ['quality', [667, 297, 30, 29]],
  ['activities', [88, 621, 11, 11]],
  ['rewards', [318, 461, 29, 28]],
  ['shop', [847, 299, 32, 26]],
  ['fullscreen', [457, 472, 24, 24]],
  ['sound', [585, 456, 21, 25]],
  ['battle', [543, 549, 19, 23]],
  ['logout', [397, 466, 25, 26]],
  ['say', [920, 205, 56, 22]],
  ['mail', [328, 557, 24, 16]],
  ['report', [592, 366, 31, 23]],
  ['block', [992, 132, 27, 26]],
  ['trade', [918, 405, 30, 18]],
  ['clothing', [882, 428, 26, 21]],
  ['furniture', [516, 495, 22, 23]],
  ['coins', [351, 530, 20, 21]],
  ['travel', [526, 434, 24, 25]],
  ['admin', [3, 652, 38, 35]],
  ['message', [676, 480, 22, 22]],
  ['gem', [272, 342, 25, 29]],
  ['mute', [555, 468, 21, 25]],
  ['friends', [678, 452, 23, 22]],
  ['scores', [318, 461, 29, 28]],
  ['chat', [676, 480, 22, 22]],
  ['quest journal', [723, 450, 24, 23]],
  ['feedback', [330, 579, 15, 14]],
  ['arcade', [858, 220, 33, 33]],
  ['close', [397, 466, 25, 26]],
  ['give', [483, 551, 25, 17]],
  ['back', [184, 493, 53, 30]],
  ['next', [41, 475, 51, 32]],
  ['sign out', [397, 466, 25, 26]],
  ['coins and rewards', [847, 299, 32, 26]],
  ['scores and tips', [318, 461, 29, 28]],
])

function sprite(sheet: number, frame: Frame, size: Sheet['meta']['size'], limit: number) {
  const el = document.createElement('span')
  const { x, y, w, h } = frame
  const scale = Math.min(1, limit / Math.max(w, h))
  el.setAttribute('aria-hidden', 'true')
  Object.assign(el.style, {
    display: 'inline-block',
    verticalAlign: 'middle',
    flexShrink: '0',
    pointerEvents: 'none',
    width: w * scale + 'px',
    height: h * scale + 'px',
    backgroundImage: 'url(/sheets/gui-' + sheet + '.png)',
    backgroundRepeat: 'no-repeat',
    backgroundSize: size.w * scale + 'px ' + size.h * scale + 'px',
    backgroundPosition: -x * scale + 'px ' + -y * scale + 'px',
  })
  return el
}

export function icon(label: string): HTMLElement | undefined {
  const frame = controls.get(label.trim().toLowerCase())
  if (!frame) return
  const [x, y, w, h] = frame
  return sprite(0, { x, y, w, h }, { w: 1024, h: 732 }, 34)
}

export async function showIcons() {
  const gallery = document.createElement('dialog')
  gallery.style.cssText = 'padding:16px;background:#fff4d6;color:#492c19;width:min(92vw,1080px);max-height:88dvh;border:3px solid #492c19;border-radius:12px'
  const heading = document.createElement('h1')
  heading.textContent = 'island interface sprites'
  const search = document.createElement('input')
  search.type = 'search'
  search.placeholder = 'search by name or frame'
  search.setAttribute('aria-label', search.placeholder)
  search.style.cssText = 'font:inherit;padding:8px;width:min(100%,320px)'
  const count = document.createElement('p')
  count.textContent = 'loading…'
  const grid = document.createElement('section')
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px'
  const close = document.createElement('button')
  close.textContent = '×'
  close.setAttribute('aria-label', 'Close')
  close.style.cssText = 'float:right;font-size:28px'
  close.onclick = () => gallery.close()
  gallery.append(close, heading, search, count, grid)
  gallery.onclose = () => gallery.remove()
  document.body.append(gallery)
  gallery.showModal()
  const entries: { name: string, figure: HTMLElement }[] = []

  function filter() {
    let visible = 0
    const query = search.value.trim().toLowerCase()
    for (const { name, figure } of entries) {
      figure.hidden = !name.includes(query)
      if (!figure.hidden) visible++
    }
    count.textContent = visible + ' / ' + entries.length + ' sprites'
  }
  search.oninput = filter
  try {
    for (let sheet = 0; sheet < 8; sheet++) {
      if (!gallery.open) return
      const response = await fetch('/sheets/gui-' + sheet + '.json')
      if (!response.ok) throw Error()
      const { frames, meta } = await response.json() as Sheet
      for (const [id, { frame, label }] of Object.entries(frames)) {
        const figure = document.createElement('figure')
        figure.style.cssText = 'margin:0;text-align:center;font-size:13px;overflow-wrap:anywhere'
        const preview = document.createElement('div')
        preview.style.cssText = 'display:grid;place-items:center;height:112px;background:#b3cbb8'
        preview.append(sprite(sheet, frame, meta.size, 108))
        const caption = document.createElement('figcaption')
        const name = label.replace(/^\d+_?/, '').replaceAll('_', ' ') || 'sprite'
        caption.textContent = id + ' · ' + name + ' · ' + frame.w + '×' + frame.h
        figure.append(preview, caption)
        grid.append(figure)
        entries.push({ name: caption.textContent.toLowerCase(), figure })
      }
      filter()
    }
  } catch {
    count.textContent = 'some sprites could not be loaded. refresh to try again.'
  }
}
