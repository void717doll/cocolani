import { preview } from './avatar'
import { colours } from './colours'
import { choice, panel } from './activities'
import { arabic } from './language'
import { changeLook, state } from './state'

const looks = [
  ['1M', 'Yeknom 1', 'يكنوم ١'],
  ['1F', 'Yeknom 2', 'يكنوم ٢'],
  ['2M', 'Huhu 1', 'هوهو ١'],
  ['2F', 'Huhu 2', 'هوهو ٢'],
]

export function character(first: boolean, finish: (tutorial: boolean) => void) {
  const dialog = panel(arabic ? 'اختر شخصيتك' : 'Choose your character')
  dialog.classList.add('character')
  const cards = document.createElement('section')
  dialog.append(cards)
  let selected = state.look
  function select(id: string) {
    selected = id
    for (const card of cards.children) card.setAttribute('aria-pressed', String(card.id === 'look-' + id))
  }
  for (const [id, en, ar] of looks) {
    choice(cards, arabic ? ar : en, () => select(id))
    const card = cards.lastElementChild!
    card.id = 'look-' + id
    card.prepend(document.createElement('i'))
  }
  select(selected)
  const paint = { mask: state.mask ?? '', limbs: state.limbs ?? '' }
  function redraw() {
    for (const [id] of looks) {
      cards.querySelector('#look-' + id + ' i')!.replaceChildren(preview(id, paint.mask, paint.limbs))
    }
  }
  redraw()
  const names = arabic
    ? ['الأصل', 'أخضر', 'أحمر', 'برتقالي', 'أصفر', 'فيروزي', 'أزرق', 'بنفسجي', 'وردي', 'بني']
    : ['Original', 'Green', 'Red', 'Orange', 'Yellow', 'Teal', 'Blue', 'Purple', 'Pink', 'Brown']
  for (const part of ['mask', 'limbs'] as const) {
    const row = document.createElement('div')
    row.className = 'palette'
    const label = part === 'mask' ? (arabic ? 'القناع' : 'Mask') : (arabic ? 'الجسم' : 'Body')
    row.append(label)
    for (const [index, colour] of colours.entries()) {
      const button = document.createElement('button')
      button.title = label + ' · ' + names[index]
      button.setAttribute('aria-label', button.title)
      button.setAttribute('aria-pressed', String(paint[part] === colour))
      if (colour) button.style.backgroundColor = colour
      else button.textContent = '↺'
      button.onclick = () => {
        paint[part] = colour
        row.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false')
        button.setAttribute('aria-pressed', 'true')
        redraw()
      }
      row.append(button)
    }
    dialog.append(row)
  }
  function accept(tutorial: boolean) {
    changeLook(selected, paint.mask, paint.limbs)
    dialog.close()
    finish(tutorial)
  }
  if (first) {
    dialog.oncancel = event => event.preventDefault()
    dialog.querySelector('header button')!.remove()
    choice(dialog, arabic ? 'ابدأ في جزيرة التدريب' : 'Start on Tutorial Island', () => accept(true))
    choice(dialog, arabic ? 'اذهب إلى القرية' : 'Go to the village', () => accept(false))
    choice(dialog, arabic ? 'العودة إلى الدخول' : 'Back to login', () => location.assign('/login'))
  } else {
    choice(dialog, arabic ? 'حفظ الشخصية' : 'Save character', () => accept(false))
  }
}
