import rooms from './rooms.json'
import './admin.css'

type Dashboard = {
  population: Record<string, number>
  connected: number
  players: string[]
  reports: { id: number, sender: string, recipient: string, body: string, sent: number }[]
  audit: { created: number, operator: string, action: string, target: string, delta: number | null, reason: string }[]
}

async function request(data?: Record<string, string>) {
  const response = await fetch('/api/admin', {
    method: data ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    cache: 'no-store',
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('local server unavailable')
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}

function row(table: HTMLTableSectionElement, ...values: string[]) {
  const tr = table.insertRow()
  for (const value of values) tr.insertCell().textContent = value
  return tr
}

export function showAdmin(dialog?: HTMLDialogElement) {
  if (!dialog) document.title = 'island administration'
  const root = document.createElement('article')
  root.className = 'administration'
  root.dir = 'ltr'
  root.innerHTML = `
    <header><h1>island administration</h1><a href="/game">game</a><a href="/login">sign in</a></header>
    <p role="alert">loading…</p>
    <section hidden>
      <h2>online now</h2>
      <p id="players"></p>
      <ul></ul>
      <h2>open reports</h2>
      <div><table><thead><tr><th>sent</th><th>from</th><th>about</th><th>message</th><th>review</th></tr></thead><tbody></tbody></table></div>
      <h2>moderation</h2>
      <form>
        <label>action<select name="command">
          <option value="suspend">suspend</option><option value="restore">restore</option>
          <option value="grant">grant coins</option><option value="revoke">revoke coins</option>
          <option value="resolve">resolve report</option>
        </select></label>
        <label><span>player name</span><input name="target" required autocomplete="off" maxlength="24"></label>
        <label hidden>coins<input name="amount" type="number" min="1" step="1" disabled required></label>
        <label>reason<input name="reason" required maxlength="240"></label>
        <button>apply</button>
      </form>
      <output role="status"></output>
      <h2>last 100 actions</h2>
      <div><table><thead><tr><th>date</th><th>operator</th><th>action</th><th>target</th><th>coins</th><th>reason</th></tr></thead><tbody></tbody></table></div>
    </section>`
  if (dialog) {
    root.querySelector('header')!.remove()
    dialog.append(root)
  } else document.body.replaceChildren(root)
  const alert = root.querySelector('p')!
  const section = root.querySelector('section')!
  const form = root.querySelector('form')!
  const action = form.querySelector('select')!
  const [target, amount, reason] = Array.from(form.querySelectorAll('input'))
  const submit = form.querySelector('button')!
  const status = root.querySelector('output')!
  const [reports, audit] = Array.from(root.querySelectorAll('tbody'))
  function fields() {
    const coins = action.value === 'grant' || action.value === 'revoke'
    amount.disabled = !coins
    amount.parentElement!.hidden = !coins
    form.querySelector('span')!.textContent = action.value === 'resolve' ? 'report number' : 'player name'
  }
  action.onchange = fields

  function render(data: Dashboard) {
    root.querySelector('#players')!.textContent = `${data.connected} connected · ${data.players.length} signed in · ${data.players.join(', ')}`
    const list = root.querySelector('ul')!
    list.replaceChildren()
    for (const [id, count] of Object.entries(data.population)) {
      const li = document.createElement('li')
      li.textContent = rooms[id as keyof typeof rooms].name + ' · ' + count
      list.append(li)
    }
    reports.replaceChildren()
    if (!data.reports.length) row(reports, 'no open reports').cells[0].colSpan = 5
    for (const report of data.reports) {
      const tr = row(reports, new Date(report.sent).toLocaleString(), report.sender, report.recipient, report.body)
      const review = document.createElement('button')
      review.textContent = 'resolve #' + report.id
      review.onclick = () => {
        action.value = 'resolve'
        fields()
        target.value = String(report.id)
        reason.value = ''
        reason.focus()
      }
      tr.insertCell().append(review)
    }
    audit.replaceChildren()
    for (const item of data.audit) {
      row(audit, new Date(item.created).toLocaleString(), item.operator, item.action, item.target,
        String(item.delta ?? '—'), item.reason)
    }
  }

  let revision = 0
  async function refresh() {
    const current = ++revision
    try {
      const data = await request()
      if (current !== revision) return
      render(data)
      alert.textContent = ''
      section.hidden = false
    } catch (error) {
      if (current !== revision) return
      alert.textContent = error instanceof Error ? error.message : 'unable to load dashboard'
      section.hidden = true
    }
  }
  form.onsubmit = async event => {
    event.preventDefault()
    const command = action.value
    const name = target.value.trim()
    if (!confirm(`${action.selectedOptions[0].text} ${name} ${amount.disabled ? '' : amount.value}?`)) return
    submit.disabled = true
    try {
      await request({ command, target: name, amount: amount.value, reason: reason.value })
      status.textContent = 'saved to audit log'
      form.reset()
      fields()
      await refresh()
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'unable to save'
    } finally {
      submit.disabled = false
    }
  }
  void refresh()
  const timer = window.setInterval(() => {
    if (!document.hidden && !section.hidden) void refresh()
  }, 5000)
  dialog?.addEventListener('close', () => clearInterval(timer), {once: true})
}
