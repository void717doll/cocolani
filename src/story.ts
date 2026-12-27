import { playerKey } from './state.ts'

type Spot = {
  room: string
  x: number
  y: number
  flag: string
  label: string
  game?: string
  requires?: string
  hint?: string
}

const bananas: Spot[] = [
  { room: 'jungle1', x: 630, y: 422, flag: 'banana52', label: 'banana on the jungle ledge' },
  { room: 'jungle_furniturestore', x: 518, y: 263, flag: 'banana53', label: 'banana in jungle furniture' },
  { room: 'jungle_path4', x: 328, y: 32, flag: 'banana54', label: 'banana on pathway 4' },
  { room: 'jungle3', x: 643, y: 234, flag: 'banana55', label: 'banana by the bridge' },
  { room: 'jungle_path6', x: 134, y: 369, flag: 'banana56', label: 'banana on pathway 6' },
]

const monkeys: Spot[] = [
  { room: 'jungle1', x: 311, y: 230, flag: 'monkey13', label: 'jungle monkey' },
  { room: 'jungle_path2', x: 728, y: 347, flag: 'monkey14', label: 'pathway 2 monkey' },
  { room: 'jungle_village', x: 972, y: 250, flag: 'monkey15', label: 'jungle centre monkey' },
  { room: 'jungle_path3', x: 341, y: 85, flag: 'monkey16', label: 'pathway 3 monkey' },
  { room: 'jungle2', x: 804, y: 323, flag: 'monkey17', label: 'jungle room 2 monkey' },
]

const parts: Spot[] = [
  { room: 'volcano_junkyard1', x: 217, y: 298, flag: 'wrench', label: 'wrench' },
  { room: 'volcano_junkyard1', x: 355, y: 151, flag: 'bolt', label: 'bolt', requires: 'wrench', hint: 'find the wrench by the barrels' },
  { room: 'volcano_junkyard1', x: 77, y: 130, flag: 'wheel', label: 'spare wheel' },
  { room: 'volcano_junkyard1', x: 381, y: 69, flag: 'drill', label: 'drill bit' },
  { room: 'volcano_junkyard1', x: 133, y: 314, flag: 'nail', label: 'nail' },
  { room: 'volcano_junkyard1', x: 429, y: 404, flag: 'secondNail', label: 'second nail in the chest', requires: 'crowbar', hint: 'find the crowbar in volcano tunnel 1' },
  { room: 'volcano_junkyard2', x: 792, y: 228, flag: 'glue', label: 'super huhu glue', game: 'huhu_glue' },
]

const rocks: Spot[] = [
  { room: 'volcano_path1', x: 703, y: 398, flag: 'chestRock', label: 'pathway 1 chest', requires: 'crowbar', hint: 'find the crowbar in volcano tunnel 1' },
  { room: 'volcano_path2', x: 754, y: 377, flag: 'shepherdRock', label: 'help the shepherd on pathway 2', game: 'huhu_sheepshelter' },
  { room: 'volcano_temple2', x: 523, y: 203, flag: 'templeRock', label: 'volcano temple 2 statue', requires: 'crowbar', hint: 'find the crowbar in volcano tunnel 1' },
]

const platforms: Spot[] = [
  { room: 'volcano_mountain5', x: 131, y: 178, flag: 'west', label: 'left platform', requires: 'chestRock', hint: 'open the chest on volcano pathway 1' },
  { room: 'volcano_mountain5', x: 797, y: 180, flag: 'east', label: 'right platform', requires: 'shepherdRock', hint: 'help the shepherd on volcano pathway 2' },
  { room: 'volcano_mountain5', x: 434, y: 81, flag: 'north', label: 'top platform', requires: 'templeRock', hint: 'pry loose the statue in volcano temple 2' },
]

const spots: Spot[] = [
  ...bananas, ...monkeys, ...parts, ...rocks, ...platforms,
  { room: 'volcano_tunnel1', x: 556, y: 286, flag: 'crowbar', label: 'crowbar' },
  { room: 'volcano_tunnel1', x: 229, y: 265, flag: 'cart', label: 'repair the mine cart' },
  { room: 'volcano_mountain5', x: 459, y: 216, flag: 'summit', label: 'summit stone' },
  { room: 'jungle_temple', x: 783, y: 411, flag: 'lever', label: 'lever in the vase' },
  { room: 'jungle_temple_corridor3', x: 733, y: 211, flag: 'templeDoor', label: 'temple door', game: 'yek_temple_puz' },
  { room: 'jungle_temple_corridor3', x: 415, y: 336, flag: 'drawbridge', label: 'repair the drawbridge', requires: 'lever', hint: 'search the vase in the jungle temple' },
]

function load() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(playerKey('cocolani.story.v1')) ?? '[]')
    if (Array.isArray(saved)) return new Set<string>(saved.filter(flag => typeof flag === 'string'))
  } catch {
    // an unreadable journal starts empty
  }
  return new Set<string>()
}

function target(room: string, x: number, y: number) {
  return spots.find(s => s.room === room && Math.hypot(x - s.x, y - s.y) <= 30)
}

export function storyAt(room: string, x: number, y: number): string | undefined {
  const spot = target(room, x, y)
  if (spot && !load().has(spot.flag)) return spot.label
}

function remaining(group: Spot[], flags: Set<string>) {
  return group.filter(s => !flags.has(s.flag))
}

function complete(spot: Spot, flags: Set<string>, message: (s: string) => void) {
  flags.add(spot.flag)
  try {
    localStorage.setItem(playerKey('cocolani.story.v1'), JSON.stringify([...flags]))
  } catch {
    message('could not save the journal. allow browser storage and try again.')
    return
  }
  if (monkeys.includes(spot)) {
    const left = remaining(monkeys, flags).length
    message(left ? `banana delivered · ${5 - left}/5 monkeys fed` : 'all five monkeys have eaten!')
  } else if (parts.includes(spot)) {
    message(`${spot.label} · ${7 - remaining(parts, flags).length}/7 cart parts`)
  } else if (rocks.includes(spot)) {
    message(`sacred rock found · take it to the ${platforms[rocks.indexOf(spot)].label} on volcano mountain 5`)
  } else if (platforms.includes(spot)) {
    message(remaining(platforms, flags).length ? 'sacred rock placed' : 'all rocks placed. touch the centre stone.')
  } else if (spot.flag === 'cart') message('the mechanic fixed the mine cart!')
  else if (spot.flag === 'summit') message('the sacred stones are back in place. the summit is restored!')
  else if (spot.flag === 'templeDoor') message('the temple door is open!')
  else if (spot.flag === 'drawbridge') message('the drawbridge is repaired. the explorer can cross!')
  else message(`found the ${spot.label}`)
}

export function interactStory(
  room: string, x: number, y: number, message: (s: string) => void, play: (id: string) => void,
): boolean {
  const spot = target(room, x, y)
  if (!spot) return false
  const flags = load()
  if (flags.has(spot.flag)) return false
  if (spot.game) play(spot.game)
  else if (spot.requires && !flags.has(spot.requires)) message(spot.hint!)
  else if (monkeys.includes(spot) && remaining(bananas, flags).length >= remaining(monkeys, flags).length) {
    message(`bring a banana. look for the ${remaining(bananas, flags)[0].label}.`)
  } else if (spot.flag === 'cart' && remaining(parts, flags).length) {
    message('still needed · ' + remaining(parts, flags).map(s => s.label).join(', '))
  } else if (spot.flag === 'summit' && remaining(platforms, flags).length) {
    message('place a sacred rock on each platform first')
  } else complete(spot, flags, message)
  return true
}

export function storyWin(game: string, message: (s: string) => void): void {
  const spot = spots.find(s => s.game === game)
  if (!spot) return
  const flags = load()
  if (!flags.has(spot.flag)) complete(spot, flags, message)
}

export function storyLog(): string[] {
  const flags = load()
  const hungry = remaining(monkeys, flags)
  const fruit = remaining(bananas, flags)
  const missing = remaining(parts, flags)
  const stones = remaining(rocks, flags)
  const empty = remaining(platforms, flags)
  return [
    !hungry.length ? 'monkeys · all five fed' : `monkeys · ${5 - hungry.length}/5 fed · ` +
      (fruit.length < hungry.length ? 'feed the ' + hungry[0].label : 'find the ' + fruit[0].label),
    flags.has('cart') ? 'mine cart · repaired' : `mine cart · ${7 - missing.length}/7 parts · ` +
      (!missing.length ? 'visit the mechanic in volcano tunnel 1' :
       missing[0].requires === 'crowbar' && !flags.has('crowbar') ? 'find the crowbar in volcano tunnel 1' :
       `${missing[0].label} in volcano junkyard ${missing[0].game ? 2 : 1}`),
    flags.has('summit') ? 'summit · restored' : `sacred rocks · ${3 - stones.length}/3 found · ` +
      (!flags.has('crowbar') ? 'find the crowbar in volcano tunnel 1' :
       stones.length ? stones[0].label : `touch the ${empty[0]?.label ?? 'centre stone'} on volcano mountain 5`),
    flags.has('drawbridge') ? 'drawbridge · repaired' : 'drawbridge · ' +
      (flags.has('lever') ? 'fit the lever in jungle corridor 3' : 'search the vase in the jungle temple'),
  ]
}

export function storySpots(room: string) {
  const flags = load()
  return spots.filter(spot => spot.room === room && !flags.has(spot.flag))
}
