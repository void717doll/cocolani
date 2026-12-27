import { drawFace, loadFaces, palette } from './face'
import { arabic, t, toggleLanguage } from './language'
import './register.css'

const text = (en: string, ar: string) => arabic ? ar : en
const heads = [text('Choose your tribe', 'اختر قبيلتك'), text('Create your mask', 'صمّم قناعك'), text('Your account', 'حسابك')]
const parts = [text('Mask', 'القناع'), text('Eyes', 'العيون'), text('Nose', 'الأنف'), text('Mouth', 'الفم')]
const names = [text('Yeknom', 'يكنوم'), text('Huhuloa', 'هوهولوا')]

function control(parent: HTMLElement, label: string, action: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.title = label
  button.setAttribute('aria-label', label)
  button.onclick = action
  parent.append(button)
  return button
}

// features share the full avatar registration point, so centre the visible pixels in each sample.
function sample(source: HTMLCanvasElement) {
  const { width, height } = source
  const pixels = source.getContext('2d')!.getImageData(0, 0, width, height).data
  let left = width, top = height, right = 0, bottom = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[4 * (y * width + x) + 3] < 10) continue
      left = Math.min(x, left)
      right = Math.max(x, right)
      top = Math.min(y, top)
      bottom = Math.max(y, bottom)
    }
  }
  if (right < left) return source
  const canvas = document.createElement('canvas')
  canvas.width = right - left + 1
  canvas.height = bottom - top + 1
  canvas.style.width = canvas.width / 3 + 'px'
  canvas.getContext('2d')!.drawImage(source, -left, -top)
  return canvas
}

type Registration = (name: string, password: string, look: string, face: string, output: HTMLOutputElement) => Promise<void>

export async function setupRegistration(form: HTMLFormElement, submit: Registration) {
  form.className = 'registration'
  form.dir = arabic ? 'rtl' : 'ltr'
  form.innerHTML = `
    <h1></h1>
    <a class="exit" href="/login" aria-label="${text('Back to login', 'العودة إلى الدخول')}"></a>
    <button type="button" class="language" lang="${arabic ? 'en' : 'ar'}">${arabic ? 'English' : 'العربية'}</button>
    <section class="tribes">
      <i class="yeknom"></i><i class="huhuloa"></i>
      <p class="jungle">${text('The Yeknoms live in the jungle, among the trees and waterfalls.', 'تعيش قبيلة يكنوم في الأدغال بين الأشجار والشلالات.')}</p>
      <p class="volcano">${text('The Huhuloa live on the black rock, at the foot of the volcano.', 'تعيش قبيلة هوهولوا على الصخرة السوداء عند سفح البركان.')}</p>
      <small>${text('Choose a tribe', 'اختر قبيلة')}</small><small>${text('Pick a character', 'اختر شخصية')}</small>
    </section>
    <section class="mask" hidden>
      <i class="logo"></i><div class="preview"></div>
      <div class="features"></div>
      <div class="shapes"></div>
      <div class="paints"></div>
      <button class="random" type="button">${text('Randomize', 'عشوائي')}</button>
      <label>${text('Username', 'اسم اللاعب')}<input name="name" dir="ltr" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      <small>${parts.map((part, i) => `${i + 1} - ${part}`).join('<br>')}</small>
      <small>${text('Choose a shape and colour.', 'اختر الشكل واللون.')}</small>
      <small>${text('3–24 letters, numbers or underscores.', '٣–٢٤ حرفًا أو رقمًا أو شرطة سفلية.')}</small>
    </section>
    <section class="details" hidden>
      <div class="preview"></div><strong></strong>
      <label>${text('Password', 'كلمة المرور')}<input type="password" name="password" autocomplete="new-password" maxlength="128"></label>
      <label>${text('Confirm password', 'تأكيد كلمة المرور')}<input type="password" name="confirm" autocomplete="new-password" maxlength="128"></label>
      <p>${text('Use at least 8 characters. Keep your password private.', 'استخدم ٨ أحرف على الأقل. لا تشارك كلمة مرورك مع أحد.')}</p>
    </section>
    <output role="alert"></output>
    <button type="button" class="back" aria-label="${text('Back', 'رجوع')}"></button>
    <i class="progress"></i>
    <button type="submit" class="next" disabled></button>`
  const output = form.querySelector('output')!
  const next = form.querySelector<HTMLButtonElement>('.next')!
  const back = form.querySelector<HTMLButtonElement>('.back')!
  const username = form.querySelector<HTMLInputElement>('[name=name]')!
  const password = form.querySelector<HTMLInputElement>('[name=password]')!
  const confirm = form.querySelector<HTMLInputElement>('[name=confirm]')!
  const steps = form.querySelectorAll('section')
  const features = form.querySelector<HTMLElement>('.features')!
  const shapes = form.querySelector<HTMLElement>('.shapes')!
  const paints = form.querySelector<HTMLElement>('.paints')!
  const progress = form.querySelector<HTMLElement>('.progress')!
  const logo = form.querySelector<HTMLElement>('.logo')!
  let look = '1M'
  let face = [0, 1, 0, 1, 0, 1, 0]
  let step = 0
  let part = 0
  let busy = false

  function show(index: number) {
    step = index
    form.dataset.step = String(step)
    steps.forEach((section, i) => section.hidden = i !== step)
    output.value = ''
    back.hidden = !step
    form.querySelector('h1')!.textContent = heads[step]
    progress.style.backgroundPositionY = -step * 25 + 'px'
    next.setAttribute('aria-label', step === 2 ? text('Register', 'إنشاء حساب') : text('Next', 'التالي'))
    next.textContent = step === 2 ? text('Register', 'تسجيل') : ''
    if (step === 1) customize()
    if (step === 2) {
      steps[2].querySelector('.preview')!.replaceChildren(drawFace(look, face.join('')))
      steps[2].querySelector('strong')!.textContent = username.value
    }
  }

  function shapeCount(i: number) {
    return look === '1F' && i === 2 ? 2 : 3
  }

  function customize() {
    logo.style.backgroundPositionY = -((look[0] === '2' ? 50 : 0) + (arabic ? 100 : 0)) + 'px'
    steps[1].querySelector('.preview')!.replaceChildren(drawFace(look, face.join('')))
    for (const [i, tab] of Array.from(features.children).entries()) tab.setAttribute('aria-pressed', String(i === part))
    paints.replaceChildren()
    const colours = palette(look, part)
    paints.style.gridTemplateColumns = 'repeat(' + Math.ceil(colours.length / 2) + ', 24px)'
    colours.forEach((colour, i) => {
      const button = control(paints, parts[part] + ' ' + colour, () => {
        face[part * 2] = i
        customize()
      })
      button.style.backgroundColor = colour
      button.setAttribute('aria-pressed', String(i === face[part * 2]))
    })
    shapes.replaceChildren()
    if (!part) {
      shapes.textContent = text('Choose a colour for your mask.', 'اختر لونًا لقناعك.')
      return
    }
    for (let shape = 1; shape <= shapeCount(part); shape++) {
      const variant = face.slice()
      variant[part * 2 - 1] = shape
      const button = control(shapes, parts[part] + ' ' + shape, () => {
        face = variant
        customize()
      })
      button.setAttribute('aria-pressed', String(shape === face[part * 2 - 1]))
      button.append(sample(drawFace(look, variant.join(''), 0, 0, part)))
    }
  }

  form.querySelector<HTMLButtonElement>('.language')!.onclick = toggleLanguage
  back.onclick = () => { if (!busy && step) show(step - 1) }
  form.querySelector<HTMLButtonElement>('.random')!.onclick = () => {
    for (let i = 0; i < 4; i++) {
      face[i * 2] = Math.floor(Math.random() * palette(look, i).length)
      if (i > 0) face[i * 2 - 1] = 1 + Math.floor(Math.random() * shapeCount(i))
    }
    customize()
  }
  parts.forEach((name, i) => {
    const tab = control(features, name, () => { part = i; customize() })
    tab.dataset.key = String(i + 1)
    tab.style.backgroundPositionX = -42 * i + 'px'
    tab.style.left = [201, 255, 318, 375][i] + 'px'
  })
  form.onsubmit = async event => {
    event.preventDefault()
    if (busy || next.disabled) return
    if (step === 0) return show(1)
    const name = username.value.trim().toLowerCase()
    if (!/^[a-z0-9_\p{Script=Arabic}]{3,24}$/u.test(name)) {
      show(1)
      output.value = text('Use 3–24 English or Arabic letters, numbers or underscores.', 'استخدم ٣–٢٤ حرفًا عربيًا أو إنجليزيًا أو رقمًا أو شرطة سفلية.')
      username.focus()
      return
    }
    if (step === 1) return show(2)
    if (password.value.length < 8) {
      output.value = text('Use a password of at least 8 characters.', 'استخدم كلمة مرور من ٨ أحرف على الأقل.')
      password.focus()
      return
    }
    if (password.value !== confirm.value) {
      output.value = text('The passwords are not the same.', 'كلمتا المرور غير متطابقتين.')
      confirm.focus()
      return
    }
    next.disabled = back.disabled = busy = true
    output.value = ''
    try {
      await submit(name, password.value, look, face.join(''), output)
      location.replace('/game')
    } catch (error) {
      output.value = error instanceof Error ? t(error.message) : text('Try again.', 'حاول مرة أخرى.')
      next.disabled = back.disabled = busy = false
    }
  }
  show(0)
  try {
    await loadFaces()
  } catch {
    output.value = text('Could not load characters. Reload to try again.', 'تعذر تحميل الشخصيات. أعد تحميل الصفحة.')
    return
  }
  for (const [i, id] of ['1M','1F','2M','2F'].entries()) {
    const initial = id === '2M' ? '0101039' : '0101010'
    const sex = i % 2 ? text('Girl', 'بنت') : text('Boy', 'ولد')
    const button = control(steps[0], names[Math.floor(i / 2)] + ' ' + sex, () => {
      if (look !== id) {
        look = id
        face = initial.split('').map(Number)
      }
      part = 0
      show(1)
    })
    button.dataset.look = id
    button.style.left = [230,337,564,676][i] - 48 + 'px'
    button.append(drawFace(id, initial), sex)
  }
  next.disabled = false
}
