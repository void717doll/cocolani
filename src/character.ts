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
  function accept(tutorial: boolean) {
    changeLook(selected)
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
