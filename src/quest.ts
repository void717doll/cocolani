import { account, sendCommand, collect } from './state.ts'

const key = 'cocolani.gems.v1'
const goal = 9
let day = ''
let count = 0

export function progress(): number {
  const today = new Date().toDateString()
  if (account) return account.day === today ? account.gems : 0
  if (today === day) return count
  day = today
  count = 0
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved?.day === day && Number.isInteger(saved.count) && saved.count >= 0 && saved.count <= goal) {
      count = saved.count
    }
  } catch {
    // a missing or unreadable save starts a fresh day
  }
  return count
}

export function gather(): boolean {
  if (account) {
    sendCommand('gem')
    const previous = progress()
    account.day = new Date().toDateString()
    account.gems = Math.min(goal, previous + 1)
    if (previous === goal - 1) collect(100)
    return previous === goal - 1
  }
  if (progress() === goal) return false
  count++
  try {
    localStorage.setItem(key, JSON.stringify({ day, count }))
  } catch {
    console.warn('shell progress is only available for this session')
  }
  if (count !== goal) return false
  collect(100)
  return true
}
