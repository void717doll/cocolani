import { gameText } from './language.ts'
import type { Arcade, Game } from './arcadeTypes'

const ink = '#14273b'
const cream = '#fff3ce'
const colors = ['#fc7159', '#ffc641', '#44dab7', '#ab92ff', '#54bbff', '#afe257']

function brushes(c: CanvasRenderingContext2D) {
  function box(x: number, y: number, w: number, h: number, fill: string) {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  function oval(x: number, y: number, r: number, fill: string, height = r) {
    c.fillStyle = fill
    c.beginPath()
    c.ellipse(x, y, r, height, 0, 0, 2 * Math.PI)
    c.fill()
  }
  function text(value: string, x: number, y: number, size = 18, color = cream) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.font = `bold ${size}px sans-serif`
    c.fillText(gameText(value), x, y)
  }
  return { box, oval, text }
}

function glue(api: Arcade): Game {
  const { box, oval, text } = brushes(api.ctx)
  const jars = ['yeknom tears', 'turtle droppings', 'spring water', 'volcanic ash', 'jellyfish jello', 'swamp goo']
  const recipe = [2, 0, 4, 3, 1, 4]
  const poured: number[] = []
  let message = 'super huhu glue'
  let time = 0
  return {
    help: 'pour six jars in recipe order, then tap the bowl to stir. tap a poured drop to undo.',
    down(x, y) {
      if (y >= 91 && y <= 218 && x >= 8 && x < 632 && poured.length < 6) {
        poured.push(Math.floor((x - 8) / 104))
      } else if (y >= 226 && y <= 266 && x >= 170 && x < 470) {
        poured.splice(Math.floor((x - 170) / 50), 1)
      } else if (y >= 280 && y <= 398 && Math.abs(x - 320) <= 108 && poured.length === 6) {
        const correct = poured.filter((v, i) => v === recipe[i]).length
        if (correct === 6) return api.end(correct, true)
        message = `${correct} in the right spot · try again`
        poured.length = 0
      }
    },
    draw(dt) {
      time += dt
      box(0, 0, 640, 420, '#493449')
      box(0, 215, 640, 205, '#77453a')
      box(0, 215, 640, 8, '#d8864e')
      text(message, 320, 24, 21)
      recipe.forEach((v, i) => {
        const x = 60 + i * 104
        text(jars[v], x, 61, 12, colors[v])
        if (i < 5) text('›', x + 52, 61)
      })
      jars.forEach((name, i) => {
        const x = 60 + 104 * i
        box(x - 19, 94, 38, 22, '#cc8652')
        box(x - 22, 107, 44, 18, '#c5f3ec')
        oval(x, 149, 34, '#c5f3ec', 37)
        oval(x, 152, 29, colors[i], 30)
        oval(x - 16, 137, 5, '#fffc', 9)
        text(name, x, 202, 12)
        oval(195 + i * 50, 246, 17, ink)
        if (i < poured.length) oval(195 + i * 50, 246, 13, colors[poured[i]])
      })
      oval(320, 392, 96, '#492e31', 12)
      oval(320, 318, 104, ink, 75)
      oval(320, 305, 110, '#e29b58', 29)
      oval(320, 305, 101, poured.length ? colors[poured[poured.length - 1]] : '#362737', 21)
      for (let i = 0; i < poured.length; i++) {
        oval(250 + i * 27, 304 + 7 * Math.cos(time * 4 + i), 6, '#fffa')
      }
      text(poured.length === 6 ? 'stir' : `${poured.length} / 6`, 320, 353, 24)
    }
  }
}

function puzzle(api: Arcade): Game {
  const c = api.ctx
  const { box, text, oval } = brushes(c)
  const tiles = Array.from({ length: 16 }, (_, i) => i)
  for (let i = 15; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  const board = Array<number>(16).fill(-1)
  let held = -1
  let x = 0, y = 0, time = 0
  function cell(px: number, py: number, start: number) {
    if (px < start || px >= start + 288 || py < 81 || py >= 369) return -1
    return Math.floor((px - start) / 72) + 4 * Math.floor((py - 81) / 72)
  }
  function tile(n: number, left: number, top: number) {
    c.save()
    c.beginPath()
    c.rect(left, top, 71, 71)
    c.clip()
    c.translate(left - n % 4 * 72, top - Math.floor(n / 4) * 72)
    box(0, 0, 288, 288, '#296479')
    for (const [cx, cy, radius, direction, color] of [
      [82, 92, 71, 1, colors[1]], [213, 67, 48, -1, colors[0]],
      [194, 202, 77, -1, colors[2]], [53, 229, 39, 1, colors[3]]
    ] as const) {
      c.save()
      c.translate(cx, cy)
      c.rotate(direction * time * 23 / radius)
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6)
        box(-radius / 8, -radius, radius / 4, radius / 4, color)
      }
      oval(0, 0, radius * 0.84, color)
      oval(0, 0, radius * 0.62, ink)
      for (let i = 0; i < 3; i++) {
        c.rotate(Math.PI / 3)
        box(-5, -radius * 0.7, 10, radius * 1.4, color)
      }
      oval(0, 0, 11, cream)
      c.restore()
    }
    c.restore()
    box(left + 3, top + 3, 21, 18, ink)
    text(String(n + 1), left + 13, top + 12, 13)
  }
  return {
    help: 'drag the moving gears onto the right grid in order, 1–16 from top left.',
    down(px, py) {
      held = tiles[cell(px, py, 18)] ?? -1
      x = px
      y = py
    },
    move(px, py) { x = px; y = py },
    up(px, py) {
      if (held < 0) return
      if (cell(px, py, 334) === held) {
        board[held] = held
        tiles[tiles.indexOf(held)] = -1
        if (!board.includes(-1)) api.end(Math.max(100, 150000 - Math.floor(time * 1000)), true)
      }
      held = -1
    },
    draw(dt) {
      time += dt
      box(0, 0, 640, 420, ink)
      text('loose parts', 162, 43)
      text('gearbox', 478, 43)
      text(`${time.toFixed(1)} s`, 320, 395)
      for (const [pieces, start] of [[tiles, 18], [board, 334]] as const) {
        pieces.forEach((n, i) => {
          const left = start + i % 4 * 72
          const top = 81 + Math.floor(i / 4) * 72
          box(left, top, 71, 71, '#243f56')
          if (n >= 0 && n !== held) tile(n, left, top)
          else if (start === 334) text(String(i + 1), left + 36, top + 36, 17, '#8caabc')
        })
      }
      if (held >= 0) tile(held, x - 36, y - 36)
    }
  }
}

function hookGame(api: Arcade, fish: boolean): Game {
  const c = api.ctx
  const { box, text, oval } = brushes(c)
  let score = 0, level = 1, progress = 0, goal = 0, time = 0
  let phase = 0, angle = 0, length = 25, shock = 0
  let state: 'swing' | 'cast' | 'return' | 'clear' = 'swing'

  function createTargets() {
    const count = fish ? 10 : 3 + 2 * level
    const total = count + (fish ? level : level + 1)
    let budget = 1000 * (level + 1)
    const targets = Array.from({ length: total }, (_, i) => {
      const junk = i >= count
      if (fish) {
        const scale = 0.5 + Math.random() * 0.5
        return {
          x: 40 + Math.random() * 560, y: 160 + i % 5 * 52 + Math.random() * 20,
          r: scale * 26, value: Math.round(20 * scale), reel: 100 / scale,
          speed: (i % 2 ? 1 : -1) * (12 + Math.random() * 24) * (1 + level / 2) / scale,
          color: junk ? '#8960be' : colors[i % 6], junk,
        }
      }
      const remaining = count - i - 1
      const min = Math.max(10, budget - remaining * 1000)
      const max = Math.min(1000, budget - remaining * 10)
      const value = junk ? 1 + Math.floor(Math.random() * 10) : min + Math.floor(Math.random() * (max - min + 1))
      budget -= value
      const weight = junk ? (value - 1) / 9 : (value - 10) / 990
      return {
        x: 0, y: 0, value, r: 12 + 16 * weight, reel: 200 - 180 * weight,
        speed: 0, color: junk ? '#838992' : colors[i % 6], junk,
      }
    })
    if (!fish) {
      const columns = Math.ceil(Math.sqrt(total * 1.6))
      const rows = Math.ceil(total / columns)
      for (let i = total - 1; i >= 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[targets[i], targets[j]] = [targets[j], targets[i]]
        const t = targets[i]
        t.y = 174 + Math.floor(i / columns) * 190 / Math.max(1, rows - 1) + Math.random() * 16
        const spread = Math.min(275, (t.y - 51) * 1.5)
        t.x = 320 + spread * (2 * (i % columns) / (columns - 1) - 1)
      }
    }
    return targets
  }

  let targets: ReturnType<typeof createTargets>
  let caught: typeof targets[number] | undefined
  function startLevel() {
    goal = fish ? (level === 1 ? 1 : level + 2) : level * 1000
    time = fish ? 45 : 30 + 8 * (level - 1)
    targets = createTargets()
    caught = undefined
    phase = angle = progress = shock = 0
    length = fish ? 25 : 20
    state = 'swing'
  }
  startLevel()
  return {
    help: fish ? 'tap to cast. catch the required fish before time runs out. electric eels stun the hook.' :
      'tap to launch the claw. reach the crystal target before time runs out. stones slow you down.',
    down(x, y) {
      if (state === 'clear') {
        if (y < 230 || y > 282) return
        if (x >= 128 && x <= 308) api.end(score, true)
        if (x >= 332 && x <= 512) {
          level++
          startLevel()
        }
      } else if (state === 'swing') state = 'cast'
    },
    draw(dt) {
      if (state === 'clear') {
        box(0, 0, 640, 420, ink)
        text(`level ${level} complete`, 320, 130, 30)
        text(`${score} points` + (fish ? ' · includes 150 bonus' : ''), 320, 181)
        box(128, 230, 180, 52, colors[1])
        box(332, 230, 180, 52, colors[2])
        text('finish', 218, 256, 19, ink)
        text('next level', 422, 256, 19, ink)
        return
      }
      time -= dt
      if (state === 'swing') {
        phase += dt * 2 * Math.PI / 3
        angle = Math.sin(phase) * Math.PI / 3
      } else if (state === 'cast') {
        length += dt * (fish ? 300 : 500)
      } else if (shock > 0) {
        shock -= dt
        if (shock <= 0) caught = undefined
      } else {
        length -= dt * (caught?.reel ?? (fish ? 700 : 500))
        const rest = fish ? 25 : 20
        if (length <= rest) {
          if (caught) {
            score += caught.value
            progress += fish ? 1 : caught.value
            if (fish) {
              caught.x = caught.speed > 0 ? -39 : 679
              caught.y = 160 + Math.random() * 220
            } else targets.splice(targets.indexOf(caught), 1)
            caught = undefined
          }
          length = rest
          state = 'swing'
        }
      }
      if (time <= 0 || !targets.length) {
        if (progress < goal) {
          box(0, 0, 640, 420, ink)
          text(`level ${level} · time up`, 320, 183, 28)
          text(`${progress} / ${goal} ${fish ? 'fish' : 'crystals'}`, 320, 230)
          return api.end(score, false)
        }
        if (fish) score += 150
        state = 'clear'
      }
      const hx = 320 + Math.sin(angle) * length
      const hy = 51 + Math.cos(angle) * length
      box(0, 0, 640, 420, fish ? '#08506c' : '#302742')
      for (let i = 0; i < 38; i++) {
        oval(i * 57 % 640, 50 + i * 127 % 360, 1 + i % 4, '#ffffff20')
      }
      box(0, 0, 640, 51, ink)
      text(`level ${level} · ${score} pts`, 105, 26)
      text(`${Math.max(0, Math.ceil(time))} s`, 560, 26)
      text(shock > 0 ? `stunned ${shock.toFixed(1)} s` : `${progress} / ${goal} ${fish ? 'fish' : 'crystals'}`,
        320, 26, 18, progress >= goal ? colors[2] : colors[1])
      for (const t of targets) {
        if (t === caught) {
          t.x = hx
          t.y = hy
        } else {
          t.x += dt * t.speed
          if (t.x > 680) t.x = -39
          if (t.x < -40) t.x = 679
          if (state === 'cast' && Math.hypot(t.x - hx, t.y - hy) < t.r + 8) {
            caught = t
            if (fish && t.junk) shock = 3.5
            state = 'return'
          }
        }
        c.save()
        c.translate(t.x, t.y)
        c.scale(t.speed < 0 ? -t.r : t.r, t.r)
        if (fish && t.junk) {
          for (let i = 7; i >= 0; i--) {
            oval(0.55 - i * 0.36, 0.3 * Math.sin(time * 6 + i), 0.56 - i * 0.045, shock > 0 && caught === t ? colors[1] : t.color)
          }
          oval(0.67, 0.3 * Math.sin(time * 6), 0.18, colors[0])
          text('ϟ', 0, -0.8, 1, colors[1])
        } else if (fish) {
          c.fillStyle = t.color
          c.beginPath()
          c.moveTo(-1.55, -0.64)
          c.lineTo(-0.5, 0)
          c.lineTo(-1.55, 0.64)
          c.fill()
          oval(0, 0, 1.04, t.color, 0.75)
          oval(0.52, -0.18, 0.23, cream)
          oval(0.57, -0.18, 0.13, ink)
          oval(-0.31, 0.24, 0.36, '#0003', 0.16)
        } else if (t.junk) {
          oval(0, 0, 1.14, t.color, 0.86)
          oval(-0.25, -0.45, 0.48, '#fff5', 0.15)
        } else {
          c.rotate(0.79)
          box(-0.8, -0.8, 1.6, 1.6, t.color)
          box(0.42, -0.8, 0.38, 1.6, '#0002')
          box(-0.8, -0.8, 1.6, 0.38, '#fff8')
          box(-0.42, -0.42, 0.84, 0.84, '#fff4')
        }
        c.restore()
      }
      if (state === 'cast' && (hx < 4 || hx > 636 || hy > 413)) state = 'return'
      c.beginPath()
      c.moveTo(320, 51)
      c.lineTo(hx, hy)
      c.arc(hx, hy + 8, 8, -Math.PI / 2, Math.PI)
      c.strokeStyle = cream
      c.lineWidth = 4
      c.stroke()
      oval(320, 51, 11, colors[1])
    }
  }
}

function marble(api: Arcade): Game {
  const c = api.ctx
  const { box, oval, text } = brushes(c)
  const balls = Array.from({ length: 32 }, (_, i) => Math.floor(i / 2) % 4)
  const path = (distance: number) => ({
    x: 320 + 268 * Math.cos(distance / 214),
    y: 223 + 158 * Math.sin(distance / 214)
  })
  const pick = () => balls[Math.floor(Math.random() * balls.length)]
  let ammo = pick(), nextAmmo = pick(), angle = -Math.PI / 2, score = 0, offset = 0
  let shot: {x: number, y: number, dx: number, dy: number} | undefined
  function bead(x: number, y: number, color: number) {
    oval(x, y, 11, ink)
    oval(x, y, 10, colors[color])
    oval(x - 3, y - 4, 3, '#fff9')
  }
  function swap() {
    if (shot) return
    const previous = ammo
    ammo = nextAmmo
    nextAmmo = previous
  }
  function reload() {
    if (!balls.length) return
    ammo = balls.includes(nextAmmo) ? nextAmmo : pick()
    nextAmmo = pick()
  }
  function insert(i: number) {
    balls.splice(i, 0, ammo)
    let combo = 0
    while (i >= 0 && i < balls.length) {
      let first = i, last = i
      while (balls[first - 1] === balls[i]) first--
      while (balls[last + 1] === balls[i]) last++
      if (last - first < 2) break
      score += 20 + (last - first - 2 + combo) * 10
      balls.splice(first, last - first + 1)
      combo++
      if (!first || balls[first] !== balls[first - 1]) break
      i = first
    }
    reload()
  }
  return {
    help: 'match three before the red gate. tap to shoot. tap the cannon or press space to swap.',
    move(x, y) { if (!shot) angle = Math.atan2(y - 223, x - 320) },
    down(x, y) {
      if (shot) return
      if (Math.hypot(x - 320, y - 223) < 33) return swap()
      angle = Math.atan2(y - 223, x - 320)
      shot = { x: 320, y: 223, dx: Math.cos(angle) * 500, dy: Math.sin(angle) * 500 }
    },
    draw(dt) {
      if (api.keys.delete('Space')) swap()
      offset += dt * 6
      box(0, 0, 640, 420, '#20444a')
      text(`${score} points`, 320, 25)
      c.beginPath()
      c.ellipse(320, 223, 268, 158, 0, 0, Math.PI * 2)
      c.lineWidth = 31
      c.strokeStyle = ink
      c.stroke()
      oval(588, 223, 18, '#e64742')
      text('×', 588, 223, 25)
      if (shot) {
        shot.x += dt * shot.dx
        shot.y += dt * shot.dy
        const impact = shot
        let best = 21, hit = -1
        balls.forEach((_, i) => {
          const p = path(offset + i * 22)
          const d = Math.hypot(impact.x - p.x, impact.y - p.y)
          if (d < best) { best = d; hit = i }
        })
        if (hit >= 0) {
          const d = offset + hit * 22
          const p = path(d), next = path(d + 1)
          const ahead = (impact.x - p.x) * (next.x - p.x) + (impact.y - p.y) * (next.y - p.y)
          insert(ahead > 0 ? hit + 1 : hit)
          shot = undefined
          if (!balls.length) return api.end(score, true)
        } else if (shot.x < 0 || shot.x > 640 || shot.y < 0 || shot.y > 420) {
          shot = undefined
          reload()
        } else bead(shot.x, shot.y, ammo)
      }
      if (offset + (balls.length - 1) * 22 >= 1315) return api.end(score, false)
      balls.forEach((v, i) => {
        const p = path(offset + i * 22)
        bead(p.x, p.y, v)
      })
      c.save()
      c.translate(320, 223)
      c.rotate(angle)
      box(0, -13, 46, 26, '#c37a3f')
      box(38, -16, 9, 32, '#f9c564')
      oval(0, 0, 28, '#ffcf67')
      oval(0, 0, 22, ink)
      if (!shot) bead(0, 0, ammo)
      bead(-32, 0, nextAmmo)
      c.restore()
    }
  }
}

export function challenges(id: string, api: Arcade): Game {
  switch (id) {
    case 'huhu_glue': return glue(api)
    case 'huhu_cogcalamity': return puzzle(api)
    case 'yek_marble': return marble(api)
    default: return hookGame(api, id === 'yek_fishing')
  }
}
