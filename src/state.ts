import { validColour } from './colours.ts'
import type { Item } from './items'

export type GameState = {
  onboarded?: boolean
  look: string
  face?: string
  mask?: string
  limbs?: string
  coins: number
  owned: string[]
  equipped: Partial<Record<'hat' | 'hand' | 'hair', string>>
  decor: { id: string, x: number, y: number }[]
}

const key = 'cocolani.save.v1'

function load(): GameState {
  const game: GameState = { look: '1M', coins: 500, owned: [], equipped: {}, decor: [] }
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!saved) return game
    if (validColour(saved.mask)) game.mask = saved.mask
    if (validColour(saved.limbs)) game.limbs = saved.limbs
    game.onboarded = saved.onboarded === true
    if (['1M', '1F', '2M', '2F'].includes(saved.look)) game.look = saved.look
    if (Number.isSafeInteger(saved.coins) && saved.coins >= 0) game.coins = saved.coins
    if (Array.isArray(saved.owned)) {
      game.owned = saved.owned.filter((id: unknown) => typeof id === 'string')
    }
    for (const slot of ['hat', 'hand', 'hair'] as const) {
      const id = saved.equipped?.[slot]
      if (game.owned.includes(id)) game.equipped[slot] = id
    }
    if (Array.isArray(saved.decor)) {
      for (const piece of saved.decor) {
        if (game.owned.includes(piece?.id) && Number.isFinite(piece.x) && Number.isFinite(piece.y)) {
          game.decor.push({ id: piece.id, x: piece.x, y: piece.y })
        }
      }
    }
  } catch {
    // storage can be blocked or contain an unreadable save
  }
  return game
}

export const state = load()

function save() {
  if (account) return
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    console.warn('island progress is only available for this session')
  }
}

export function buy(item: Item): boolean {
  if (state.owned.includes(item.id) || state.coins < item.price) return false
  state.coins -= item.price
  state.owned.push(item.id)
  if (account) sendCommand('buy', {item: item.id})
  save()
  return true
}

export function equip({ id, slot }: Item) {
  if (slot === 'decor' || !state.owned.includes(id)) return
  if (state.equipped[slot] === id) delete state.equipped[slot]
  else state.equipped[slot] = id
  if (account) sendCommand('equip', {item: id})
  save()
}

export function place(item: Item, x: number, y: number) {
  if (item.slot !== 'decor' || !state.owned.includes(item.id)) return
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  state.decor = state.decor.filter(piece => piece.id !== item.id)
  state.decor.push({ id: item.id, x, y })
  if (account) sendCommand('place', {item: item.id, x, y})
  save()
}

export function remove(item: Item) {
  if (account) sendCommand('pack', {item: item.id})
  state.decor = state.decor.filter(piece => piece.id !== item.id)
  save()
}

export function collect(amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return
  state.coins += amount
  save()
}

export function changeLook(look: string, mask: string, limbs: string) {
  state.mask = mask
  state.limbs = limbs
  if (state.look !== look) delete state.face
  state.look = look
  state.onboarded = true
  if (account) sendCommand('look', {look, mask, limbs})
  save()
}

export type Account = GameState & {
  admin?: boolean
  name: string, gems: number, day: string, scores: Record<string, number>,
  friends: string[], requests: string[], blocked: string[],
  offers: {id: number, sender: string, recipient: string, offered: string, wanted: string}[],
  mail: {id: number, sender: string, body: string}[]
}
export let account: Account | null = null
let connection: WebSocket | undefined

export function bind(socket?: WebSocket) {
  connection = socket
}

export function sendCommand(type: string, data: Record<string, unknown> = {}) {
  if (connection?.readyState !== 1) return false
  connection.send(JSON.stringify({ ...data, type }))
  return true
}

export function playerKey(base: string) {
  return account ? base + '.' + account.name : base
}

export function setAccount(profile: Account | null) {
  account = profile
  const { look, face, mask, limbs, coins, owned, equipped, decor, onboarded } = profile ?? load()
  Object.assign(state, { look, face, mask, limbs, coins, owned, equipped, decor, onboarded })
}
