import { gameText } from './language.ts'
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
    c.fillText(gameText(text), x, y)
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
    let wave = 0
    let special = 680
    let bonus: Point | undefined
    let weapon = 0
    let ammo = 0
    const enemies: (Point & { points: number })[] = []
    function fleet() {
      wave++
      const rows = Math.min(3, wave)
      speed = 25 * (1 + wave * 0.4)
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 7; col++) {
          enemies.push({ x: 120 + col * 54, y: 95 + row * 42, points: [50, 100, 200][rows - row - 1] })
        }
      }
    }
    fleet()
    const shots: (Point & { kind: number })[] = []
    const bombs: Point[] = []
    return {
      help: 'drag to aim and fire, or use left/right and space. shoot the gold star and catch upgrades.',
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
        if ((firing || api.keys.has('Space')) && reload <= 0 && shots.length < (weapon === 1 ? 12 : 1)) {
          shots.push({ x: ship, y: 366, kind: weapon })
          if (ammo > 0 && --ammo === 0) weapon = 0
          reload = 0.18
        }
        if (volley <= 0) {
          bombs.push({ ...enemies[Math.floor(Math.random() * enemies.length)] })
          volley = 0.65
        }
        const drop = enemies.some((e) => e.x + speed * dt < 22 || e.x + speed * dt > 618)
        if (drop) speed = -speed
        if (special > 660 && Math.random() < dt / 10) special = 660
        if (special <= 660) {
          special -= 100 * dt
          label('★', special, 61, 40, gold)
          if (special < -20) special = 680
        }
        if (bonus) {
          bonus.y += 375 * dt
          label('✚', bonus.x, bonus.y, 36, gold)
          if (bonus.y >= 365) {
            if (Math.abs(ship - bonus.x) < 32) {
              weapon = 1 + Math.floor(Math.random() * 3)
              ammo = [0, 50, 40, 30][weapon]
            }
            bonus = undefined
          }
        }
        for (const e of enemies) {
          e.x += speed * dt
          if (drop) e.y += 17
          if (e.y >= 350) return api.end(score, false)
          coconut(e.x, e.y)
          label('••', e.x, e.y)
        }
        for (const s of shots.slice()) {
          s.y -= [550, 625, 750, 875][s.kind] * dt
          if (Math.abs(s.y - 61) < 22 && Math.abs(s.x - special) < 24) {
            score += 500
            bonus = { x: special, y: 61 }
            special = 680
            shots.splice(shots.indexOf(s), 1)
            continue
          }
          box(s.x - 3, s.y, 6, 14, gold)
          const hit = enemies.findIndex((e) => Math.abs(e.x - s.x) < 22 && Math.abs(e.y - s.y) < 20)
          if (hit >= 0) {
            score += enemies.splice(hit, 1)[0].points
            const index = [20, 10, 5, 4, 3, 2, 1].indexOf(enemies.length)
            if (index >= 0) speed += Math.sign(speed) * (index + 1) * 25
          }
          if ((hit >= 0 && s.kind !== 3) || s.y < 0) shots.splice(shots.indexOf(s), 1)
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
        panel(`wave ${wave}     ammo ${ammo || '∞'}     lives ${lives}     score ${score}`)
        if (lives <= 0) return api.end(score, false)
        if (!enemies.length) fleet()
      },
    }
  }

  if (id === 'jumping') {
    const route = Array.from({ length: 150 }, (_, i) => {
      const directions = i < 50 ? [0, 2] : i < 100 ? [1, 3] : [0, 1, 2, 3]
      const dir = directions[Math.floor(Math.random() * directions.length)]
      return { dir, col: i % 50 < 25 ? dir : Math.floor(Math.random() * 4) }
    })
    let previous = -1
    let jump = 0
    let wrong = 0
    function press(dir: number) {
      if (wrong > 0 || !route.length) return
      if (dir !== route[0].dir) {
        wrong = 1
        return
      }
      route.shift()
      jump = 0.38
      if (!route.length) api.end(Math.max(0, Math.round(10000 - 60 * time)), true)
    }
    return {
      help: 'match the lowest arrow using the arrow keys or buttons. mistakes freeze you briefly.',
      down(x, y) {
        if (y > 328 && x >= 80 && x < 560) press(Math.floor((x - 80) / 120))
      },
      draw(dt) {
        time += dt

        jump = Math.max(0, jump - dt)
        wrong -= dt
        const dir = keys.findIndex((k) => api.keys.has(k))
        if (dir >= 0 && previous !== dir) press(dir)
        previous = dir
        for (let i = 0; i < Math.min(5, route.length); i++) {
          const x = 185 + route[i].col * 90
          const y = 283 - i * 52 - jump * 136
          box(x - 41, y - 22, 82, 45, i ? teal : wrong > 0 ? coral : gold)
          label(arrows[route[i].dir], x, y, 38, i ? 'white' : ink)
        }
        coconut(320, 323 - Math.sin((jump / 0.38) * Math.PI) * 48)
        arrows.forEach((a, i) => {
          box(84 + i * 120, 343, 112, 68, ink)
          label(a, 140 + i * 120, 376, 46)
        })
        panel(`${route.length} jumps left     ${time.toFixed(1)}s`)
      },
    }
  }

  if (id.endsWith('_river')) {
    const reverse = id === 'yeknom_river'
    let x = 48,
      y = 385,
      tx = x,
      ty = y
    let round = 1
    let elapsed = 0
    let goal = 32 + Math.random() * 576
    let patrolRow = Math.floor(Math.random() * 5)
    const logs = Array.from({ length: 5 }, () => ({ offset: Math.random() * 640, speed: Math.random() }))
    function aim(a: number, b: number) {
      tx = clamp(a, 15, 625)
      ty = clamp(b, 62, 390)
    }
    function reset() {
      x = tx = 48
      y = ty = round % 2 ? 385 : 65
      elapsed = 0
    }
    return {
      help: 'guide the coconut across the logs to the star. avoid the red patrol and keep crossing.',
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
        const goalY = round % 2 ? 66 : 386
        let caught = false
        for (const [row, log] of logs.entries()) {
          const top = 92 + row * 52.8
          const min = Math.sqrt(round)
          const speed = (min + log.speed * (round + 4 - min)) * 24
          log.offset = (log.offset + dt * speed * (row % 2 ? 1 : -1) + 640) % 640
          for (const left of [log.offset - 640, log.offset]) {
            box(left, top + 1, 288, 51, '#864721')
            box(left + 4, top + 4, 280, 38, '#d9944b')
            box(left + 17, top + 10, 210, 4, '#ffca72')
            if (y >= top && y < top + 52.8 && x >= left && x <= left + 288) safe = true
            if (row === patrolRow) {
              const patrol = left + 144 + 104 * Math.sin(time * 1.7)
              box(patrol - 22, top + 6, 44, 39, coral)
              label('×', patrol, top + 26, 28)
              if (Math.hypot(x - patrol, y - top - 26) < 30) caught = true
            }
          }
        }
        label('★', goal, goalY, 42, gold)
        coconut(x, y)
        if (!safe || caught) {
          reset()
          if (--lives <= 0) return api.end(score, false)
        } else if (Math.hypot(x - goal, y - goalY) < 30) {
          score += elapsed <= 10 ? 150 : Math.max(20, 130 - Math.floor(elapsed))
          round++
          goal = 32 + Math.random() * 576
          patrolRow = Math.floor(Math.random() * 5)
          reset()
        }
        panel(`crossing ${round}     lives ${lives}     score ${score}`)
      },
    }
  }

  if (id === 'huhu_hoverrace') {
    let angle = 0,
      speed = 0,
      radius = 1,
      rival = 0
    let green = 0,
      track = 0,
      lapTime = 0,
      lap = 0,
      points = 0,
      best = 0
    const laps = [3, 5, 10]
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
      help: 'hold up to race. left/right steer inward/outward, or drag along the track. beat both rivals over 3, 5 and 10 laps. avoid rocks.',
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
          lapTime += dt
          rival += dt * (1.05 + track * 0.1)
          green += dt * (0.95 + track * 0.12)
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
        const rocks = 4 + track * 2
        for (let i = 0; i < rocks; i++) {
          const a = ((i + 0.5) * 2 * Math.PI) / rocks
          const r = i % 2 ? 1.12 : 0.88
          box(305 + 245 * r * Math.sin(a), 214 - 137 * r * Math.cos(a), 30, 30, ink, 13)
          if (Math.cos(angle - a) > 0.992 && Math.abs(radius - r) < 0.14) speed = Math.min(speed, 0.44)
        }
        craft(green, 0.9, '#89f14c')
        craft(rival, 1.07, '#5bbaff')
        craft(angle, radius, coral)
        const finish = 2 * Math.PI * laps[track]
        if (angle >= (lap + 1) * 2 * Math.PI) {
          points += Math.round(10000 / lapTime)
          lapTime = 0
          lap++
        }
        label(angle >= rival ? '1st' : angle >= green ? '2nd' : '3rd', 320, 226, 32)
        panel(
          `track ${track + 1}    lap ${lap + 1}/${laps[track]}    lives ${lives}    score ${score + points}`,
        )
        if (angle >= finish || green >= finish) {
          if (angle >= rival) {
            score += points + 3000
            if (++track === 3) return api.end(score, true)
            lives = 3
            best = 0
          } else {
            best = Math.max(best, points + (angle >= green ? 1000 : 0))
            if (--lives === 0) return api.end(best, false)
          }
          angle = rival = green = time = lap = lapTime = points = speed = 0
          radius = desired = 1
        }
      },
    }
  }

  if (id === 'huhu_sheepshelter') {
    const signs = new Map<number, number>()
    const walls = new Set([54, 56, 39, 40, 41])
    const gas = new Set<number>()
    const mines = new Set<number>()
    const herd: (Point & { d: number })[] = []
    const occupied = (i: number) => walls.has(i) || gas.has(i) || mines.has(i) || i === 55
    const tiles = Array.from({ length: 150 }, (_, i) => i).filter(
      (i) => i % 15 >= 3 && !occupied(i) && (i < 60 || i >= 71),
    )
    for (const group of [walls, gas, mines]) {
      for (let n = 0; n < (group === walls ? 12 : 9); n++) {
        group.add(tiles.splice(Math.floor(Math.random() * tiles.length), 1)[0])
      }
    }
    let tick = 0,
      spawn = 0,
      bomb = 3.6,
      lost = 0,
      hover = -1,
      last = -1
    function tile(x: number, y: number) {
      if (x < 35 || x >= 605 || y < 40 || y >= 420) return -1
      return Math.floor((x - 35) / 38) + 15 * Math.floor((y - 40) / 38)
    }
    function mark(i: number, d: number) {
      if (i < 0 || occupied(i)) return
      if (!signs.has(i) && signs.size === 6) signs.delete(signs.keys().next().value!)
      signs.set(i, d)
    }
    return {
      help: 'tap to place or rotate six arrows. guide sheep into the star from below. avoid gas and mines. ten losses end play.',
      down(x, y) {
        hover = tile(x, y)
        mark(hover, ((signs.get(hover) ?? 0) + 1) % 4)
      },
      move(x, y) {
        hover = tile(x, y)
      },
      draw(dt) {
        const dir = keys.findIndex((k) => api.keys.has(k))
        if (dir >= 0 && dir !== last) mark(hover, dir)
        last = dir
        tick += dt
        spawn -= dt
        bomb -= dt
        if (spawn <= 0) {
          herd.push({ x: 0, y: Math.floor(Math.random() * 10), d: 2 })
          spawn = Math.max(0.4, (60 - score) / 25)
        }
        if (bomb <= 0) {
          const hit = 2 + Math.floor(Math.random() * 13) + 15 * Math.floor(Math.random() * 10)
          signs.delete(hit)
          if (![54, 56, 39, 40, 41].includes(hit)) walls.delete(hit)
          gas.delete(hit)
          mines.delete(hit)
          bomb = 3.6
        }
        for (let i = 0; i < 150; i++) {
          const x = 54 + (i % 15) * 38,
            y = 59 + Math.floor(i / 15) * 38
          box(
            x - 18,
            y - 18,
            36,
            36,
            walls.has(i) ? ink : mines.has(i) ? coral : gas.has(i) ? '#875094' : '#547f43',
            4,
          )
          if (mines.has(i)) label('✹', x, y, 26, ink)
          if (gas.has(i)) label('☠', x, y)
          if (i === 55) label('★', x, y, 30, gold)
          if (signs.has(i)) label(arrows[signs.get(i)!], x, y, 30)
        }
        for (const sheep of herd.slice()) {
          if (tick >= 0.4) {
            sheep.d = signs.get(sheep.y * 15 + sheep.x) ?? sheep.d
            const x = sheep.x + [-1, 0, 1, 0][sheep.d],
              y = sheep.y + [0, -1, 0, 1][sheep.d]
            const i = x < 0 || x >= 15 || y < 0 || y >= 10 ? -1 : y * 15 + x
            if (i < 0 || gas.has(i) || mines.has(i) || i === 55) {
              herd.splice(herd.indexOf(sheep), 1)
              if (i === 55) score++
              else lost++
              mines.delete(i)
              continue
            }
            if (!walls.has(i)) {
              sheep.x = x
              sheep.y = y
            }
          }
          const x = 54 + sheep.x * 38,
            y = 59 + sheep.y * 38
          box(x - 15, y - 10, 25, 20, 'white', 10)
          box(x + 4, y - 8, 12, 15, ink)
          box(x + 10, y - 5, 3, 3, 'white')
          if (signs.has(sheep.y * 15 + sheep.x)) label(arrows[sheep.d], x - 5, y, 16, ink)
        }
        if (tick >= 0.4) tick -= 0.4
        panel(`sheltered ${score}     lost ${lost}/10     arrows ${signs.size}/6`)
        if (lost >= 10) api.end(score, false)
      },
    }
  }

  type Drop = Point & { bomb: boolean; age: number; land: number; dropped: boolean }
  const drops: Drop[] = []
  let held: Drop | undefined
  let next = 0
  return {
    help: 'drag coconuts to the left basket and bombs to the right. only missed bombs cost lives.',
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
        score += held.bomb ? 500 : 200
        drops.splice(drops.indexOf(held), 1)
      } else {
        held.dropped = true
        held.x = x
        held.y = y
      }
      held = undefined
    },
    draw(dt) {
      time += dt
      next -= dt
      if (next <= 0) {
        drops.push({
          x: 320,
          y: 165,
          bomb: Math.random() < 0.2,
          age: 0,
          land: 45 + 550 * Math.random(),
          dropped: false,
        })
        next = Math.max(0.8, 2.2 - Math.floor(time / 2.5) * 0.035)
      }
      box(15, 315, 275, 95, teal)
      box(350, 315, 275, 95, coral)
      label('coconuts', 153, 365)
      label('bombs', 487, 365)
      for (const d of drops.slice()) {
        if (d !== held) {
          if (d.dropped) d.y += 125 * dt
          else {
            d.age += dt
            const t = d.age / 1.65
            d.x = 320 + (d.land - 320) * t
            d.y = 165 + 150 * t - 420 * t * (1 - t)
          }
          if (d.y >= 315) {
            drops.splice(drops.indexOf(d), 1)
            if (d.bomb) lives--
            continue
          }
        }
        if (d.bomb) {
          box(d.x - 21, d.y - 21, 42, 42, ink, 21)
          label('✹', d.x + 10, d.y - 20, 23, gold)
          label('!', d.x, d.y, 24, coral)
        } else coconut(d.x, d.y)
      }
      panel(`score ${score}     lives ${lives}`)
      if (lives <= 0) api.end(score, false)
    },
  }
}
