import { choice, panel } from './activities'
import { icon } from './icons'
import { arabic } from './language'
import { games, run } from './arcade'
import { items } from './items'
import { account, sendCommand, setAccount, type Account } from './state'

export type Packet =
  | {type: 'profile', account: Account | null}
  | {type: 'notice', text: string}
  | {type: 'players', players: string[]}
  | {type: 'leaders', game: string, rows: {name: string, score: number}[]}
  | {type: 'stock', target: string, owned: string[]}
  | {type: 'invite', from: string, game: string}
  | {type: 'match', opponent: string, game: string, seed: number, seat: 0 | 1}
  | {type: 'matchInput', x: number, y: number, up: boolean}
  | {type: 'finished'}

let menu: HTMLDialogElement | undefined
let match: HTMLDialogElement | undefined
let invitation: HTMLDialogElement | undefined
const itemName = (id: string) => items.find(i => i.id === id)?.name ?? id

function line(parent: HTMLElement, text: string) {
  const p = document.createElement('p')
  p.textContent = text
  parent.append(p)
  return p
}

function field(parent: HTMLElement, label: string, limit: number) {
  const input = document.createElement('input')
  input.placeholder = label
  input.setAttribute('aria-label', label)
  input.maxLength = limit
  parent.append(input)
  return input
}

function select(parent: HTMLElement, label: string, ids: string[], title: (id: string) => string) {
  const list = document.createElement('select')
  list.setAttribute('aria-label', label)
  for (const id of ids) list.add(new Option(title(id), id))
  parent.append(list)
  return list
}

function socialPanel(title: string) {
  const dialog = panel(title)
  dialog.classList.add('guide', 'social')
  dialog.dir = arabic ? 'rtl' : 'ltr'
  const page = document.createElement('article')
  dialog.append(page)
  return { dialog, page }
}

export function openSocial() {
  menu?.close()
  const { dialog, page } = socialPanel(account?.name ?? 'Island account')
  menu = dialog
  const notice = line(page, '')
  notice.role = 'status'
  if (!account) {
    choice(page, 'Sign in', () => location.assign('/login'))
    choice(page, 'Register', () => location.assign('/register'))
    return
  }
  const target = field(page, 'Player name', 24)
  const player = () => target.value.toLowerCase().trim()
  const online = document.createElement('aside')
  page.append(online)
  choice(page, 'Refresh online players', () => sendCommand('players'))
  sendCommand('players')
  for (const name of account.friends) choice(page, 'Friend · ' + name, () => target.value = name)
  for (const name of account.requests) {
    choice(page, 'Accept friend · ' + name, () => sendCommand('friend', {target: name}))
    choice(page, 'Decline · ' + name, () => sendCommand('unfriend', {target: name}))
  }
  for (const name of account.blocked) choice(page, 'Unblock ' + name, () => sendCommand('unblock', {target: name}))
  const body = field(page, 'Message or report', 240)
  const actions = document.createElement('div')
  page.append(actions)
  for (const [type, title] of Object.entries({
    friend: 'Add friend', unfriend: 'Remove friend', mail: 'Send mail', stock: 'Trade', block: 'Block', report: 'Report',
  })) {
    choice(actions, title, () => sendCommand(type, {target: player(), body: body.value}))
    const image = icon(type === 'friend' ? 'friends' : type === 'stock' ? 'trade' : type)
    if (image) actions.lastElementChild!.prepend(image)
  }
  for (const game of ['war', 'backgammon']) {
    choice(actions, games[game], () => sendCommand('invite', {target: player(), game}))
  }
  for (const offer of account.offers) {
    line(page, offer.sender + ' offers ' + itemName(offer.offered) + ' for ' + offer.recipient + '’s ' + itemName(offer.wanted))
    if (offer.recipient === account.name) choice(page, 'Accept trade', () => sendCommand('accept', {id: offer.id}))
    choice(page, 'Cancel trade', () => sendCommand('cancel', {id: offer.id}))
  }
  for (const mail of account.mail) {
    line(page, mail.sender + ' · ' + mail.body).translate = false
    choice(page, 'Delete mail', () => sendCommand('deleteMail', {id: mail.id}))
  }
  const game = select(page, 'Game', Object.keys(games), id => games[id])
  choice(page, 'High scores', () => sendCommand('leaders', {game: game.value}))
  choice(page, 'Change password', () => location.assign('/account'))
  choice(page, 'Sign out', async () => {
    try {
      const result = await fetch('/api/logout', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'})
      if (result.ok) return location.replace('/login')
    } catch { /* keep the player signed in until the server confirms */ }
    notice.textContent = 'Could not sign out. Try again.'
  })
}

export function receiveSocial(data: Packet, refresh: () => void, message: (text: string) => void) {
  switch (data.type) {
    case 'profile': {
      const previous = account
      setAccount(data.account)
      refresh()
      if (previous?.name !== account?.name) {
        menu?.close()
        invitation?.close()
        match?.close()
        message(account ? 'Signed in as ' + account.name : 'Back in guest mode')
      } else if (menu?.open) {
        const fields = Array.from(menu.querySelectorAll('input'), input => input.value)
        const scroll = menu.querySelector('article')!.scrollTop
        openSocial()
        menu.classList.add('refreshed')
        menu.querySelector('article')!.scrollTop = scroll
        menu.querySelectorAll('input').forEach((field, i) => field.value = fields[i] ?? '')
      } else if (account && previous && (account.mail[0]?.id !== previous.mail[0]?.id ||
        account.requests.length > previous.requests.length || account.offers.length > previous.offers.length)) {
        message('New activity · open Profile → Players & mail')
      }
      return
    }
    case 'notice':
      if (menu?.open) menu.querySelector('p')!.textContent = data.text
      else message(data.text)
      return
    case 'players': {
      if (!menu?.open) return
      const online = menu.querySelector('aside')!
      online.replaceChildren()
      if (!data.players.length) line(online, 'No other players online')
      for (const name of data.players) choice(online, 'Online · ' + name, () => menu!.querySelector('input')!.value = name)
      return
    }
    case 'stock': {
      if (!menu?.open || !account) return
      const { dialog, page } = socialPanel('Trade with ' + data.target)
      const give = account.owned.filter(id => !data.owned.includes(id))
      const take = data.owned.filter(id => !account!.owned.includes(id))
      if (!give.length || !take.length) {
        line(page, 'Each player needs an item the other doesn’t own.')
        return
      }
      line(page, 'Give')
      const item = select(page, 'Give', give, itemName)
      line(page, 'Receive')
      const want = select(page, 'Receive', take, itemName)
      choice(page, 'Offer trade', () => {
        sendCommand('offer', {target: data.target, item: item.value, want: want.value})
        dialog.close()
      })
      return
    }
    case 'leaders': {
      const { page } = socialPanel(games[data.game])
      if (!data.rows.length) line(page, 'No scores yet.')
      for (const row of data.rows) line(page, row.name + ' · ' + row.score)
      return
    }
    case 'invite': {
      invitation?.close()
      const { dialog, page } = socialPanel(data.from + ' · ' + games[data.game])
      invitation = dialog
      choice(page, 'Join', () => {
        sendCommand('join', {target: data.from})
        dialog.close('join')
      })
      choice(page, 'Decline', () => dialog.close())
      dialog.addEventListener('close', () => {
        if (dialog.returnValue !== 'join') sendCommand('decline', {target: data.from})
      })
      return
    }
    case 'match': {
      document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d => d.close())
      const dialog = match = panel(games[data.game] + ' · ' + data.opponent)
      dialog.classList.add('player')
      dialog.addEventListener('close', () => {
        if (match === dialog) {
          match = undefined
          sendCommand('quit')
        }
      })
      run(dialog, data.game, {
        seed: data.seed, seat: data.seat,
        send: (x, y, up) => sendCommand('matchInput', {x, y, up}),
      })
      return
    }
    case 'matchInput':
      match?.dispatchEvent(new CustomEvent('remote', {detail: [data.x, data.y, data.up]}))
      return
    case 'finished':
      match?.close()
      match = undefined
      message('Your opponent left the match.')
  }
}
