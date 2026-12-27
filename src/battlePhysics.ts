export type Point = { x: number, y: number }
export type Field = Point & { icon: number }
export type Fighter = Point & { hp: number, shield: number, radius: number }

// xml/level.xml uses eight markers. project the practice match onto the bridge.
const markers = [
  [89,218], [191,214], [289,265], [378,330],
  [487,314], [597,250], [701,250], [790,250],
].map(([x, y]) => ({ x: 75 + (x - 89) * 487 / 701, y: 260 + (y - 218) * 19 / 32 }))

export function duel(): Fighter[] {
  return [markers[0], markers[7]].map(point => ({ ...point, hp: 100, shield: 0, radius: 0 }))
}

function ground(x: number) {
  // the separate terrain mask is missing, so interpolate between the markers.
  for (let i = 1; i < markers.length; i++) {
    const a = markers[i-1]
    const b = markers[i]
    if (x <= b.x) return 34 + a.y + (b.y - a.y) * Math.max(0, (x - a.x) / (b.x - a.x))
  }
  return 34 + markers[7].y
}

export function projectile(origin: Point, icon: number, vx: number, vy: number, side: number) {
  const power = Math.hypot(vx, vy)
  let multiplier = 1
  if (icon === 7 || icon === 10 || icon === 20) multiplier = 2
  if (icon === 15 || icon === 16) multiplier = 6
  if (icon === 23) multiplier = 1.15
  if (icon === 28) multiplier = .9
  return {
    x: origin.x, y: origin.y, vx: vx * multiplier, vy: vy * multiplier,
    icon, owner: side, age: 0, bounces: 0, contact: false,
    dx: power ? vx / power : 0, dy: power ? vy / power : 0,
  }
}

type Shot = ReturnType<typeof projectile>
export const step = 1 / 120
export const gravity = 440

// advance the preview and both seats at the same fixed rate.
export function advance(shot: Shot, wind: number, fields: Field[]) {
  const { icon, dx, dy } = shot
  shot.age += step
  if (icon === 10) {
    // the boomerang accelerates against its initial direction.
    const force = 75 / 30 * gravity * step
    shot.vx -= dx * force
    shot.vy -= dy * force
  } else if (icon === 7 || icon === 20) {
    const drag = Math.hypot(shot.vx, shot.vy) * .015 * 30 * step
    shot.vx -= dx * drag
    shot.vy += (icon === 7 ? 8 : 15) / 30 * gravity * step - dy * drag
  } else if (icon === 15 || icon === 16) {
    const drag = Math.pow(.8, 30 * step)
    shot.vx *= drag
    shot.vy *= drag
  } else {
    shot.vx += wind * step
    shot.vy += gravity * step
  }
  for (const field of fields) {
    const x = field.x - shot.x
    const y = field.y - shot.y
    const square = Math.max(64, x * x + y * y)
    const force = (field.icon === 15 ? 150 : -35) * 100 * 30 * step / square
    shot.vx += x * force
    shot.vy += y * force
  }
  shot.x += shot.vx * step
  shot.y += shot.vy * step
  if (shot.x < 0 || shot.x > 640 || shot.age >= 5) return 'expired'
  const floor = ground(shot.x)
  if (shot.y < floor) {
    if ((icon === 15 || icon === 16) && Math.hypot(shot.vx, shot.vy) < 10) return 'field'
    return
  }
  shot.y = floor
  if (icon <= 3 || icon === 23) {
    shot.bounces++
    if (shot.bounces >= 5 || shot.vy < 25) return 'expired'
    const restitution = icon === 0 ? .275 : .5
    shot.vy *= -restitution
    shot.vx *= icon === 0 ? .9 : .99
    return
  }
  return 'ground'
}

export function blastDamage(distance: number) {
  if (distance >= 100) return 0
  return Math.trunc(2 + 30 * (1 - Math.round(distance) / 100))
}

// the original server sent strength at the start of each match.
const practiceStrength = 12
export function aimAt(origin: Point, x: number, y: number, strength = practiceStrength) {
  const dx = x - origin.x
  const dy = y - origin.y
  const distance = Math.hypot(dx, dy)
  const angle = Math.round(Math.atan2(dy, dx) * 180 / Math.PI) * Math.PI / 180
  const power = Math.round(Math.min(150 + strength * 1.5, Math.max(0, distance - 30) / .7))
  // scale launch speed with the arena's distance and gravity.
  const speed = power * 5 * Math.sqrt((487 / 701) * (gravity / 900))
  const radius = Math.min(40 + strength * .75, Math.max(40, distance))
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius }
}

export function walkTo(fighters: Fighter[], side: number, x: number) {
  const fighter = fighters[side]
  const opponent = fighters[1 - side]
  const min = side ? opponent.x + 48 : 35
  const max = side ? 605 : opponent.x - 48
  fighter.x = Math.max(min, Math.min(max, x))
  fighter.y = ground(fighter.x) - 34
}
