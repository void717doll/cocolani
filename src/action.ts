import type { Arcade, Game } from './arcadeTypes'

const arrows = ['←', '↑', '→', '↓']
const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(v, high))
type Point = { x: number; y: number }

export function action(id: string, api: Arcade): Game {
  const c = api.ctx
  const gold = '#ffd262'
  const teal = '#138585'
  const ink = '#172e37'
  const coral = '#e45837'
  function box(x: number, y: number, w: number, h: number, color: string, r = 8) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function label(text: string, x: number, y: number, size = 22, color = '#fff6d6') {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  function panel(text: string) {
    box(0, 0, 640, 40, ink)
    label(text, 320, 21, 19)
  }
  function coconut(x: number, y: number) {
    box(x - 19, y - 18, 38, 36, '#844329', 18)
    api.image('obj711', x, y, 46, 46)
  }
  let time = 0
  let lives = 3
  let score = 0
  if (id === 'invaders_coco') {
    let ship = 320
    let target = ship
    let speed = 65
    let reload = 0
    let volley = 1
    let firing = false
    const enemies = Array.from({ length: 32 }, (_, i) => ({
      x: 90 + (i % 8) * 60,
      y: 69 + Math.floor(i / 8) * 42,
    }))
    const shots: Point[] = []
    const bombs: Point[] = []
    return {
      help: 'drag to aim and fire, or use left/right and space. clear the fleet.',
      down(x) {
        target = x
        firing = true
      },
      move(x) {
        if (firing) target = x
      },
      up() {
        firing = false
      },
      draw(dt) {
        if (api.keys.has('ArrowLeft')) target = ship - 380 * dt
        if (api.keys.has('ArrowRight')) target = ship + 380 * dt
        ship = clamp(ship + clamp(target - ship, -500 * dt, 500 * dt), 22, 618)
        reload -= dt
        volley -= dt
        if ((firing || api.keys.has('Space')) && reload <= 0) {
          shots.push({ x: ship, y: 366 })
          reload = 0.18
        }
        if (volley <= 0) {
          bombs.push({ ...enemies[Math.floor(Math.random() * enemies.length)] })
          volley = 0.65
        }
        const drop = enemies.some((e) => e.x + speed * dt < 22 || e.x + speed * dt > 618)
        if (drop) speed = -Math.sign(speed) * Math.min(180, Math.abs(speed) + 8)
        for (const e of enemies) {
          e.x += speed * dt
          if (drop) e.y += 15
          if (e.y >= 350) return api.end(score, false)
          coconut(e.x, e.y)
          label('••', e.x, e.y)
        }
        for (const s of shots.slice()) {
          s.y -= 480 * dt
          box(s.x - 3, s.y, 6, 14, gold)
          const hit = enemies.findIndex((e) => Math.abs(e.x - s.x) < 22 && Math.abs(e.y - s.y) < 20)
          if (hit >= 0) {
            enemies.splice(hit, 1)
            score += 50
          }
          if (hit >= 0 || s.y < 0) shots.splice(shots.indexOf(s), 1)
        }
        for (const b of bombs.slice()) {
          b.y += 208 * dt
          box(b.x - 6, b.y, 12, 16, coral)
          if (b.y >= 369) {
            if (Math.abs(ship - b.x) < 28) lives--
            bombs.splice(bombs.indexOf(b), 1)
          }
        }
        box(ship - 27, 382, 54, 18, teal)
        box(ship - 6, 361, 12, 30, gold)
        panel(`fleet ${enemies.length}     lives ${lives}     score ${score}`)
        if (lives <= 0 || !enemies.length) api.end(score, lives > 0)
      },
    }
  }

  if (id === 'jumping') {
    const route = Array.from({ length: 30 }, () => Math.floor(Math.random() * 4))
    let previous = -1
    let jump = 0
    let wrong = 0
    function press(dir: number) {
      if (dir !== route[0]) {
        wrong = 0.3
        time += 2
        return
      }
      route.shift()
      jump = 0.22
      score += 20
      if (!route.length) api.end(score + Math.max(0, Math.round((45 - time) * 10)), true)
    }
    return {
      help: 'match the lowest arrow using the arrow keys or buttons. mistakes cost 2 seconds.',
      down(x, y) {
        if (y > 328 && x >= 80 && x < 560) press(Math.floor((x - 80) / 120))
      },
      draw(dt) {
        time += dt
        if (time >= 45) return api.end(score, false)
        jump = Math.max(0, jump - dt)
        wrong -= dt
        const dir = keys.findIndex((k) => api.keys.has(k))
        if (dir >= 0 && previous !== dir) press(dir)
        previous = dir
        for (let i = 0; i < Math.min(5, route.length); i++) {
          const x = 185 + route[i] * 90
          const y = 283 - i * 52 - jump * 225
          box(x - 41, y - 22, 82, 45, i ? teal : wrong > 0 ? coral : gold)
          label(arrows[route[i]], x, y, 38, i ? 'white' : ink)
        }
        coconut(320, 323 - Math.sin((jump / 0.22) * Math.PI) * 48)
        arrows.forEach((a, i) => {
          box(84 + i * 120, 343, 112, 68, ink)
          label(a, 140 + i * 120, 376, 46)
        })
        panel(`${route.length} jumps left     ${Math.ceil(45 - time)}s`)
      },
    }
  }

  if (id.endsWith('_river')) {
    const reverse = id === 'yeknom_river'
    let x = 320,
      y = 385,
      tx = x,
      ty = y
    let round = 1
    let elapsed = 0
    function aim(a: number, b: number) {
      tx = clamp(a, 15, 625)
      ty = clamp(b, 62, 390)
    }
    function reset() {
      x = tx = 320
      y = ty = 385
      elapsed = 0
    }
    return {
      help: 'guide the coconut across the logs to the star. avoid the red patrol. cross three times.',
      down: aim,
      move: aim,
      draw(dt) {
        time += dt
        elapsed += dt
        x += (tx - x) * Math.min(1, dt * 10)
        y += (ty - y) * Math.min(1, dt * 10)
        box(0, 40, 640, 380, '#638739')
        box(0, 92, 640, 264, reverse ? '#175d87' : '#167e93', 0)
        let safe = y < 92 || y >= 356
        for (let row = 0; row < 6; row++) {
          const top = 92 + row * 44
          const v = (row % 2 ? 1 : -1) * (reverse ? -1 : 1) * (30 + row * 5 + round * 10)
          const offset = (time * v) % 228
          for (let left = offset - 228; left < 640; left += 228) {
            box(left, top + 1, 165, 42, '#864721')
            box(left + 4, top + 4, 157, 30, '#d9944b')
            box(left + 17, top + 10, 90, 4, '#ffca72')
            if (y >= top && y < top + 44 && x >= left && x <= left + 165) safe = true
          }
        }
        const patrol = 320 + 275 * Math.sin(time * 1.7)
        const goal = round % 2 ? 516 : 124
        label('★', goal, 66, 42, gold)
        box(patrol - 22, 47, 44, 39, coral)
        label('×', patrol, 66, 28)
        coconut(x, y)
        if (!safe || (y < 91 && Math.abs(x - patrol) < 30)) {
          reset()
          if (--lives <= 0) return api.end(score, false)
        } else if (y < 90 && Math.abs(x - goal) < 30) {
          score += elapsed <= 10 ? 150 : Math.max(20, 130 - Math.floor(elapsed))
          if (++round > 3) return api.end(score, true)
          reset()
        }
        panel(`crossing ${round}/3     lives ${lives}     score ${score}`)
      },
    }
  }

  if (id === 'huhu_hoverrace') {
    let angle = 0,
      speed = 0,
      radius = 1,
      rival = 0
    let touch = false
    let desired = 1
    function steer(x: number, y: number) {
      if (touch) desired = clamp(Math.hypot((x - 320) / 245, (y - 229) / 137), 0.81, 1.19)
    }
    function craft(t: number, r: number, color: string) {
      c.save()
      c.translate(320 + 245 * r * Math.sin(t), 229 - 137 * r * Math.cos(t))
      c.rotate(Math.atan2(137 * Math.sin(t), 245 * Math.cos(t)))
      box(-22, -12, 44, 24, color, 12)
      box(0, -8, 14, 16, ink)
      box(-29, -6, 11, 12, gold)
      c.restore()
    }
    return {
      help: 'hold up to race. left/right steer inward/outward, or drag along the track. beat blue in 3 laps. avoid rocks.',
      down(x, y) {
        touch = true
        steer(x, y)
      },
      move: steer,
      up() {
        touch = false
      },
      draw(dt) {
        const gas = touch || api.keys.has('ArrowUp')
        if (!touch)
          desired = clamp(
            desired + dt * (Number(api.keys.has('ArrowRight')) - Number(api.keys.has('ArrowLeft'))),
            0.81,
            1.19,
          )
        radius += clamp(desired - radius, -dt, dt)
        speed = clamp(speed + dt * (gas ? 0.95 : -1), 0, 1.6)
        if (gas || time > 0) {
          time += dt
          rival += dt * 1.23
        }
        angle += (speed * dt) / radius
        for (const [r, color] of [
          [1.27, teal],
          [0.72, '#648a38'],
        ] as const) {
          c.fillStyle = color
          c.beginPath()
          c.ellipse(320, 229, 245 * r, 137 * r, 0, 0, Math.PI * 2)
          c.fill()
        }
        box(316, 55, 8, 75, 'white')
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5) * Math.PI) / 3
          const r = i % 2 ? 1.12 : 0.88
          box(305 + 245 * r * Math.sin(a), 214 - 137 * r * Math.cos(a), 30, 30, ink, 13)
          if (Math.cos(angle - a) > 0.992 && Math.abs(radius - r) < 0.14) speed = Math.min(speed, 0.44)
        }
        craft(rival, 1.07, '#5bbaff')
        craft(angle, radius, coral)
        label(angle >= rival ? '1st' : '2nd', 320, 226, 32)
        panel(
          `red hovercraft     lap ${Math.min(3, 1 + Math.floor(angle / (2 * Math.PI)))}/3     ${time.toFixed(1)}s`,
        )
        if (Math.max(angle, rival) >= 6 * Math.PI) api.end(Math.round(angle * 50), angle >= rival)
      },
    }
  }

  if (id === 'huhu_sheepshelter') {
    const signs = new Map<number, number>()
    const mines = [13, 16, 23, 31, 34, 37, 45, 52, 58]
    const herd = Array.from({ length: 8 }, (_, i) => ({ x: -i * 2, y: 5, d: 2, done: false }))
    let tick = -3
    let rescued = 0
    return {
      help: 'tap tiles to place and rotate arrows. lead at least 5 sheep from bottom left to the star. avoid mines.',
      down(x, y) {
        const col = Math.floor((x - 20) / 60),
          row = Math.floor((y - 46) / 60)
        if (col < 0 || col >= 10 || row < 0 || row >= 6) return
        const tile = row * 10 + col
        if (!mines.includes(tile) && tile !== 9) signs.set(tile, ((signs.get(tile) ?? 0) + 1) % 4)
      },
      draw(dt) {
        tick += dt
        time += dt
        for (let i = 0; i < 60; i++) {
          const x = 50 + (i % 10) * 60,
            y = 76 + Math.floor(i / 10) * 60
          box(x - 29, y - 29, 58, 58, mines.includes(i) ? coral : '#547f43')
          if (mines.includes(i)) label('✹', x, y, 36, ink)
          if (i === 9) label('★', x, y, 38, gold)
          if (signs.has(i)) label(arrows[signs.get(i)!], x, y, 39)
        }
        for (const sheep of herd) {
          if (sheep.done) continue
          if (tick >= 0.65) {
            sheep.d = signs.get(sheep.y * 10 + sheep.x) ?? sheep.d
            if (sheep.x < 0) sheep.d = 2
            sheep.x += [-1, 0, 1, 0][sheep.d]
            sheep.y += [0, -1, 0, 1][sheep.d]
            if (sheep.x < 0 && sheep.d === 2) continue
            const tile = sheep.y * 10 + sheep.x
            if (sheep.x < 0 || sheep.x >= 10 || sheep.y < 0 || sheep.y >= 6 || mines.includes(tile))
              sheep.done = true
            else if (tile === 9) {
              rescued++
              sheep.done = true
            }
          }
          if (sheep.x < 0 || sheep.done) continue
          const x = 50 + sheep.x * 60,
            y = 76 + sheep.y * 60
          box(x - 20, y - 14, 36, 28, 'white', 14)
          box(x + 6, y - 11, 17, 21, ink)
          box(x + 15, y - 6, 4, 4, 'white')
        }
        if (tick >= 0.65) tick -= 0.65
        panel(`sheltered ${rescued}/8     ${Math.ceil(50 - time)}s`)
        if (time >= 50 || herd.every((s) => s.done)) api.end(rescued * 100, rescued >= 5)
      },
    }
  }

  type Drop = Point & { bomb: boolean; age: number }
  const drops: Drop[] = []
  let held: Drop | undefined
  let next = 0
  return {
    help: 'drag coconuts to the left basket and bombs to the right. sort 20 before losing 3 lives.',
    down(x, y) {
      held = drops.find((d) => Math.hypot(x - d.x, y - d.y) < 35)
    },
    move(x, y) {
      if (held) {
        held.x = x
        held.y = y
      }
    },
    up(x, y) {
      if (!held) return
      if (y >= 315 && (held.bomb ? x >= 350 : x <= 290)) {
        score += 50
        drops.splice(drops.indexOf(held), 1)
      } else if (y >= 315) {
        lives--
        drops.splice(drops.indexOf(held), 1)
      }
      held = undefined
    },
    draw(dt) {
      time += dt
      next -= dt
      if (next <= 0) {
        drops.push({ x: 55 + 530 * Math.random(), y: 65, bomb: Math.random() < 0.4, age: 0 })
        next = Math.max(0.7, 1.45 - time * 0.025)
      }
      box(15, 315, 275, 95, teal)
      box(350, 315, 275, 95, coral)
      label('coconuts', 153, 365)
      label('bombs', 487, 365)
      for (const d of drops.slice()) {
        d.age += dt
        if (d.age >= 4) {
          if (d === held) held = undefined
          drops.splice(drops.indexOf(d), 1)
          lives--
          continue
        }
        if (d !== held) d.y = 65 + 58 * d.age
        if (d.bomb) {
          box(d.x - 21, d.y - 21, 42, 42, ink, 21)
          label('✹', d.x + 10, d.y - 20, 23, gold)
          label('!', d.x, d.y, 24, coral)
        } else coconut(d.x, d.y)
      }
      panel(`sorted ${score / 50}/20     lives ${lives}`)
      if (score >= 1000 || lives <= 0) api.end(score, score >= 1000)
    },
  }
}
