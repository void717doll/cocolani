import { playerKey } from './state.ts'
let key = ''
const supplies = [
  { name: 'paddle', x: 474, y: 364, width: 34, height: 19 },
  { name: 'vine', x: 362, y: 427, width: 27, height: 18 },
  { name: 'wooden plank', x: 310, y: 406, width: 31, height: 24 },
  { name: 'leaf', x: 442, y: 300, width: 36, height: 20 },
]

const collected = new Set<string>()
function restore() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) {
      for (const { name } of supplies) {
        if (saved.includes(name)) collected.add(name)
      }
    }
  } catch {
    // keep the quest playable when storage is blocked
  }
}

function target(x: number, y: number) {
  const current = playerKey('cocolani.raft.v1')
  if (key !== current) {
    key = current
    collected.clear()
    restore()
  }
  const part = supplies.find(p => Math.abs(x - p.x) <= p.width && Math.abs(y - p.y) <= p.height)
  if (part) return part.name
  if (Math.abs(x - 453) <= 62 && Math.abs(y - 450) <= 38) return 'raft'
  if (Math.abs(x - 644) <= 40 && y >= 114 && y <= 230) return 'captain'
}

export function tutorialAt(x: number, y: number): string | undefined {
  const name = target(x, y)
  if (name === 'raft' && collected.size === supplies.length) return 'sail to jungle village'
  if (name && collected.has(name)) return name + ' · collected'
  return name
}

export function interactTutorial(
  x: number, y: number, message: (text: string) => void, finish: () => void,
): boolean {
  const name = target(x, y)
  if (!name) return false
  if (name === 'raft' || name === 'captain') {
    const missing = supplies.filter(part => !collected.has(part.name))
    if (missing.length) message('repair the raft with ' + missing.map(part => part.name).join(', '))
    else if (name === 'raft') finish()
    else message('tap the raft on the south shore to sail to jungle village')
    return true
  }
  if (!collected.has(name)) {
    collected.add(name)
    try {
      localStorage.setItem(key, JSON.stringify([...collected]))
    } catch {
      console.warn('raft progress is only available for this session')
    }
  }
  if (collected.size === supplies.length) message('raft ready! tap it on the south shore to sail.')
  else message(`${name} collected · ${collected.size} of ${supplies.length} raft parts`)
  return true
}

export const tutorialSpots = [...supplies, {x:453, y:450}, {x:644, y:172}]
