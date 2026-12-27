import { icon } from './icons'
import { panel, choice, play } from './activities'
import { games } from './games'
import { arabic, t } from './language'
import { progress } from './quest'
import { account, playerKey, state } from './state'
import './panels.css'

const history: { name: string, text: string }[] = []
let owner = ''
const qualityKey = 'cocolani.quality'
const resolutions = [1, .75, .5]

function saved(key: string) {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

const resolution = Number(saved(qualityKey))
export let quality = resolutions.includes(resolution) ? resolution : 1
if (resolution === .8) quality = .75
if (resolution === .6) quality = .5

function chat() {
  const key = playerKey('chat')
  if (owner !== key) {
    history.length = 0
    owner = key
  }
  return history
}

export function logChat(name: string, text: string) {
  if (!text.trim()) return
  chat().push({ name, text })
  if (history.length > 50) history.shift()
}

const river = ['ride the logs to the star. avoid the red patrol.', 'اعبر فوق الجذوع إلى النجمة وتجنب الدورية الحمراء.']
const gems = ['swap neighbors to line up three. chain matches to refill the bar.', 'بدّل جوهرتين متجاورتين لتكوين صف من ثلاث. واصل المطابقة لملء الشريط.']
const hints: Record<string, string[]> = {
  crystal_caves: ['launch the claw at crystals. heavy stones waste time.', 'وجّه المخلب إلى البلورات وتجنب الأحجار الثقيلة.'],
  huhu_cactussearch: ['each number counts nearby cacti. hold shift to flag one.', 'يشير الرقم إلى عدد نباتات الصبار المجاورة. استخدم العلم لتحديدها.'],
  huhu_cogcalamity: ['arrange the gears from 1 to 16, starting at the top left.', 'رتّب التروس من ١ إلى ١٦ بدءاً من أعلى اليسار.'],
  huhu_gemswap: gems,
  huhu_glue: ['follow the recipe, then stir. tap a drop to undo it.', 'اتبع الوصفة ثم حرّك المزيج. اضغط على القطرة لإزالتها.'],
  huhu_hoverrace: ['hold up to speed up. steer around rocks.', 'اضغط مطولاً على السهم لأعلى لتسريع المركبة وتجنب الصخور.'],
  huhu_river: river,
  huhu_sheepshelter: ['rotate arrows to guide the sheep into the star from below.', 'أدر الأسهم لتوجيه الخراف نحو النجمة من الأسفل.'],
  invaders_coco: ['aim for the gold star and catch falling upgrades.', 'صوّب نحو النجمة الذهبية والتقط التعزيزات المتساقطة.'],
  jumping: ['match the lowest arrow first.', 'طابق السهم السفلي أولاً.'],
  mahjongg: ['match tiles with a clear top and one open side.', 'طابق قطعتين مكشوفتين من الأعلى ومن جانب واحد.'],
  tower: ['move the stack to the right. keep smaller rings above larger ones.', 'انقل الحلقات إلى اليمين وأبقِ الأصغر فوق الأكبر.'],
  volcano_lavatube: ['rotate pipes until lava reaches every tile.', 'أدر الأنابيب حتى تصل الحمم إلى كل قطعة.'],
  yek_coconut: ['sort coconuts to the left and bombs to the right.', 'ضع جوز الهند في اليسار والقنابل في اليمين.'],
  yek_fishing: ['watch the target fish and avoid electric eels.', 'راقب السمكة المطلوبة وتجنب الأنقليس الكهربائي.'],
  yek_gemswap: gems,
  yek_marble: ['match three before the gate. tap the cannon to swap colors.', 'طابق ثلاث كرات قبل البوابة. اضغط على المدفع لتبديل اللون.'],
  yek_temple_puz: ['slide tiles into number order. leave the last space empty.', 'رتّب القطع حسب الأرقام واترك الخانة الأخيرة فارغة.'],
  yeknom_river: river,
  war: ['choose a weapon, then drag up and release to throw.', 'اختر سلاحاً واسحب لأعلى ثم أفلت للرمي.'],
  backgammon: ['move checkers off the bar before moving other pieces.', 'أعد القطع الموجودة على الحاجز إلى اللوحة أولاً.'],
}

function label(en: string, ar: string) {
  return arabic ? ar : en
}

function line(container: HTMLElement, text: string) {
  const p = document.createElement('p')
  p.textContent = text
  container.append(p)
}

export function panels(message: (text: string) => void, say: (text: string) => void, initial = 0) {
  const dialog = panel(label('island guide', 'دليل الجزيرة'))
  dialog.dir = arabic ? 'rtl' : 'ltr'
  dialog.classList.add('guide')
  const menu = document.createElement('div')
  const tabs = ['Help', 'Quick chat', 'Chat history', 'Coins', 'Scores', 'Quality', 'Feedback']
  const page = document.createElement('section')
  dialog.append(menu, page)

  function tab(title: string, render: () => void) {
    const image = icon(tabs[menu.childElementCount])
    choice(menu, title, () => {
      for (const tab of menu.children) tab.setAttribute('aria-pressed', String(tab === button))
      dialog.querySelector('header')!.firstChild!.textContent = title
      page.replaceChildren()
      render()
    })
    const button = menu.lastElementChild!
    button.setAttribute('aria-label', title)
    button.setAttribute('title', title)
    if (image) button.replaceChildren(image)
  }

  function help() {
    const topics = [
      [label('travel', 'التنقل'), label('tap the ground to walk or a character to talk. open the map to visit another room. use the arrow keys to scroll.', 'اضغط على الأرض للمشي أو على شخصية للتحدث. افتح الخريطة لزيارة مكان آخر واستخدم الأسهم للتمرير.')],
      [label('shops and home', 'المتاجر والمنزل'), label('tap your coins to shop. open your inventory to wear items. at home, choose furniture and tap the floor to place it.', 'اضغط على رصيدك للتسوق. اختر الملابس من حقيبتك. في المنزل اختر قطعة أثاث ثم اضغط على الأرض لوضعها.')],
      [label('games', 'الألعاب'), label('open the star for activities. check scores for tips on each game.', 'اضغط على النجمة للأنشطة. افتح النتائج للاطلاع على نصائح كل لعبة.')],
      [label('chat and safety', 'الدردشة والأمان'), label('room chat is visible to nearby players. keep personal information private. use your profile to block or report a player.', 'دردشة الغرفة ظاهرة للاعبين القريبين. احتفظ بمعلوماتك الشخصية لنفسك. استخدم ملفك لحظر لاعب أو الإبلاغ عنه.')],
    ]
    for (const [title, body] of topics) {
      const details = document.createElement('details')
      const summary = document.createElement('summary')
      summary.textContent = title
      details.append(summary)
      line(details, body)
      details.open = page.childElementCount === 0
      page.append(details)
    }
  }

  tab(label('help', 'المساعدة'), help)
  tab(label('quick chat', 'دردشة سريعة'), () => {
    const phrases = [
      label('hello!', 'مرحباً!'), label('follow me!', 'اتبعني!'),
      label('want to play?', 'هل تريد اللعب؟'), label('can you help me?', 'هل يمكنك مساعدتي؟'),
      label('yes', 'نعم'), label('no thanks', 'لا شكراً'), label('thanks!', 'شكراً!'),
      label('good game!', 'لعبة رائعة!'), label('see you soon!', 'أراك قريباً!'),
    ]
    for (const phrase of phrases) choice(page, phrase, () => { dialog.close(); say(phrase) })
  })
  tab(label('chat history', 'سجل الدردشة'), () => {
    if (!chat().length) return line(page, label('no recent messages.', 'لا توجد رسائل حديثة.'))
    choice(page, label('clear history', 'مسح السجل'), () => {
      history.length = 0
      page.replaceChildren()
    })
    for (const entry of [...history].reverse()) line(page, entry.name + ' · ' + entry.text)
  })
  tab(label('coins and rewards', 'العملات والمكافآت'), () => {
    const count = progress()
    line(page, label(`${state.coins} coins · ${state.owned.length} items · ${state.decor.length} placed`,
      `الرصيد ${state.coins} · المقتنيات ${state.owned.length} · الأثاث الموضوع ${state.decor.length}`))
    line(page, label(`today’s gems · ${count}/9`, `جواهر اليوم · ${count}/9`))
    const meter = document.createElement('progress')
    meter.max = 9
    meter.value = count
    meter.setAttribute('aria-label', label('daily gems', 'جواهر اليوم'))
    page.append(meter)
    line(page, count === 9 ? label('daily bonus earned · 100 coins', 'حصلت على المكافأة اليومية · ١٠٠ عملة') :
      label('collect nine gems today for 100 bonus coins.', 'اجمع تسع جواهر اليوم لتحصل على ١٠٠ عملة إضافية.'))
    line(page, label('each gem earns 15 coins. each game win earns 25.', 'تكسب ١٥ عملة لكل جوهرة و٢٥ لكل فوز.'))
  })
  tab(label('scores and tips', 'النتائج والنصائح'), () => {
    const scores = Object.keys(games).map(id => {
      const local = saved(playerKey('cocolani.best.' + id))
      const best = Math.max(Number(local) || 0, account?.scores[id] ?? 0)
      const played = local !== '' || account?.scores[id] !== undefined
      return { id, best, played }
    })
    const count = scores.filter(row => row.played).length
    line(page, label(`games played · ${count}/${scores.length}`, `الألعاب التي جربتها · ${count}/${scores.length}`))
    const detail = document.createElement('article')
    page.append(detail)
    for (const { id, best, played } of scores) {
      choice(page, t(games[id]) + ' · ' + (played ? best : '—'), () => {
        detail.replaceChildren()
        line(detail, t(games[id]) + '\n' + hints[id][arabic ? 1 : 0])
        choice(detail, label('play', 'العب'), () => { dialog.close(); play(id) })
        detail.scrollIntoView({ block: 'nearest' })
      })
    }
  })
  tab(label('quality', 'جودة العرض'), () => {
    const options = [label('high', 'عالية'), label('medium', 'متوسطة'), label('low', 'منخفضة')]
    function display() {
      page.replaceChildren()
      line(page, label('lower the resolution if movement feels slow.', 'خفّض الدقة إذا كانت الحركة بطيئة.'))
      for (const [i, value] of resolutions.entries()) {
        choice(page, options[i], () => {
          quality = value
          try {
            localStorage.setItem(qualityKey, String(value))
          } catch {
            message(label('quality changed for this session only.', 'تغيّرت الجودة لهذه الجلسة فقط.'))
          }
          window.dispatchEvent(new Event('island-quality'))
          display()
        })
        const button = page.lastElementChild!
        button.className = 'resolution'
        button.setAttribute('aria-pressed', String(quality === value))
        button.setAttribute('data-quality', String(i))
      }
    }
    display()
  })
  tab(label('feedback', 'الملاحظات'), () => {
    const key = playerKey('cocolani.feedback')
    const input = document.createElement('textarea')
    input.rows = 5
    input.maxLength = 2000
    input.style.width = '100%'
    input.style.boxSizing = 'border-box'
    input.setAttribute('aria-label', label('feedback', 'الملاحظات'))
    input.value = saved(key)
    line(page, label('notes stay on this device. download a copy to share yourself.', 'تبقى الملاحظات على هذا الجهاز. نزّل نسخة لمشاركتها بنفسك.'))
    page.append(input)
    const status = document.createElement('output')
    choice(page, label('save on device', 'حفظ على الجهاز'), () => {
      try {
        localStorage.setItem(key, input.value)
        status.textContent = label('saved.', 'تم الحفظ.')
      } catch {
        status.textContent = label('storage unavailable. download a copy instead.', 'تعذر الحفظ. نزّل نسخة.')
      }
    })
    choice(page, label('download', 'تنزيل'), () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([input.value], { type: 'text/plain;charset=utf-8' }))
      link.download = 'island-feedback.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    })
    input.oninput = () => status.textContent = ''
    page.append(status)
  })
  menu.querySelectorAll('button')[initial].click()
}
