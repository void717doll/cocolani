import { arabic, setupLanguage, toggleLanguage, t } from './language'
import './auth.css'

setupLanguage()
const route = location.pathname.replace(/\/+$/, '')
const text = (en: string, ar: string) => arabic ? ar : en
const local = location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

async function request(action: string, data?: Record<string, string>) {
  const response = await fetch('/api/' + action, {
    method: data ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    cache: 'no-store',
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('Local server unavailable')
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result.name as string | null
}

function auth(page: string, name: string | null) {
  const register = page === '/register'
  const change = page === '/account'
  const title = change ? text('Change password', 'تغيير كلمة المرور') :
    register ? text('Register', 'إنشاء حساب') : text('Sign in', 'تسجيل الدخول')
  document.title = title + ' · Cocolani Island'
  const scene = document.createElement('section')
  scene.className = 'welcome'
  const form = document.createElement('form')
  form.dir = arabic ? 'rtl' : 'ltr'
  form.innerHTML = `
    <h1>${text('Cocolani Island', 'جزيرة كوكولاني')}</h1>
    <label>${text('Player name', 'اسم اللاعب')}
      <input name="name" autocomplete="username" dir="ltr" required maxlength="20" minlength="3" pattern="[A-Za-z][A-Za-z0-9_]{2,19}">
    </label>
    <label>${text('Password', 'كلمة المرور')}
      <input name="password" type="password" required autocomplete="${register ? 'new' : 'current'}-password" minlength="8" maxlength="128">
    </label>
    ${change ? `<label>${text('New password','كلمة المرور الجديدة')}<input name="newPassword" type="password" required autocomplete="new-password" minlength="8" maxlength="128"></label>` : ''}
    ${register || change ? `<label>${text('Confirm password','تأكيد كلمة المرور')}<input name="confirm" type="password" required autocomplete="new-password"></label>` : ''}
    ${register ? `<small>${text('Start with a letter. Use 3–20 English letters, numbers or underscores. Choose a new password of at least 8 characters.', 'ابدأ بحرف واستخدم من ٣ إلى ٢٠ حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية. اختر كلمة مرور جديدة من ٨ أحرف على الأقل.')}</small>` : ''}
    <output role="alert"></output>
    <button type="submit">${title}</button>
    ${change ? `<a href="/game">${text('Back to game','العودة إلى اللعبة')}</a>` :
      `<a href="${register ? '/login' : '/register'}">${register ? text('Sign in','تسجيل الدخول') : text('Register','إنشاء حساب')}</a>
      <a href="/guest">${text('Play as guest','اللعب كضيف')}</a>`}
    <button type="button" lang="${arabic ? 'en' : 'ar'}">${arabic ? 'English' : 'العربية'}</button>`
  scene.append(form)
  document.body.replaceChildren(scene)
  const username = form.querySelector('input')!
  if (name) {
    username.value = name
    username.readOnly = true
  }
  form.querySelector<HTMLButtonElement>('[type=button]')!.onclick = toggleLanguage
  const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!
  const output = form.querySelector('output')!
  form.onsubmit = async event => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    if ((change || register) && data.confirm !== (data.newPassword ?? data.password)) {
      output.value = text('Passwords do not match.', 'كلمتا المرور غير متطابقتين.')
      return
    }
    delete data.confirm
    data.name = data.name.toLowerCase()
    submit.disabled = true
    output.value = ''
    try {
      await request(change ? 'password' : register ? 'register' : 'login', data)
      location.replace('/game')
    } catch (error) {
      output.value = error instanceof Error ? t(error.message) : text('Try again.', 'حاول مرة أخرى.')
      submit.disabled = false
    }
  }
}

async function boot() {
  let name = null
  try {
    if (!local) throw Error()
    name = await request('session')
  } catch {
    if (!route || route === '/guest') return import('./main')
    document.body.textContent = text('Start the local server to use accounts.', 'شغّل الخادم المحلي لاستخدام الحسابات.')
    return
  }
  if (route === '/admin') {
    const { showAdmin } = await import('./admin')
    return showAdmin()
  }
  if (name && route === '/account') return auth(route, name)
  if (name && route !== '/game') return location.replace('/game')
  if (!name && (route === '/login' || route === '/register')) return auth(route, null)
  if (!name && route !== '/guest') return location.replace('/login')
  await import('./main')
}

window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload()
})
boot()
