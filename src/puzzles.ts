import type { Arcade, Game } from './arcadeTypes'

const colors = ['#ff745b', '#ffd34c', '#56d7d4', '#b594fa', '#93d656', '#f187bb', '#75a7ff']
const objects = ['obj4', 'obj5', 'obj7', 'obj21', 'obj23', 'obj36', 'obj39', 'obj38', 'obj701']
const ink = '#132e38'
const sand = '#fff0c7'
const gold = '#ffd34c'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const random = (n: number) => Math.floor(Math.random() * n)
const adjacent = (a: number, b: number, width: number) =>
  Math.abs(a % width - b % width) + Math.abs(Math.floor(a / width) - Math.floor(b / width)) === 1

function shuffle<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export function puzzles(id: string, api: Arcade): Game {
  const c = api.ctx
  let time = 0
  let selected = -1
  let moves = 0

  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, 6)
    c.fill()
  }

  function text(value: string | number, x: number, y: number, size = 19, color = sand) {
    c.fillStyle = color
    c.font = `bold ${size}px sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(String(value), x, y)
  }

  function header(dt: number, label: string) {
    time += dt
    box(3, 3, 634, 414, '#12343aeb')
    text(label, 320, 23)
  }

  function finish(score: number, won = true) {
    api.end(Math.max(0, Math.floor(score)), won)
  }

  function grid(n: number, size: number) {
    const left = (640 - n * size) / 2
    return {
      x: (i: number) => left + (i % n + .5) * size,
      y: (i: number) => 45 + (Math.floor(i / n) + .5) * size,
      hit(x: number, y: number) {
        const col = Math.floor((x - left) / size)
        const row = Math.floor((y - 45) / size)
        return col >= 0 && row >= 0 && col < n && row < n ? row * n + col : -1
      }
    }
  }

  if (id === 'tower') {
    let count = 6
    let pegs = [range(count).reverse(), [], []]
    return {
      help: 'move the stack to the right peg. tap two pegs to move a ring onto a larger one.',
      draw(dt) {
        header(dt, `${count} rings    •    ${moves} / ${2 ** count - 1} moves`)
        for (const x of [48, 592]) {
          box(x - 23, 9, 46, 30, '#387477')
          text(x === 48 ? '−' : '+', x, 24)
        }
        pegs.forEach((peg, p) => {
          const x = 120 + 200 * p
          box(x - 8, 90, 16, 280, '#b87c46')
          box(x - 96, 368, 192, 18, p === 2 ? gold : '#d39956')
          peg.forEach((ring, i) => {
            const w = 42 + ring * 15
            const y = selected === p && i === peg.length - 1 ? 53 : 341 - i * 28
            box(x - w / 2, y, w, 26, colors[ring % 7])
            text(ring + 1, x, y + 14, 16, ink)
          })
        })
      },
      down(x, y) {
        if (y < 45 && (x < 80 || x > 560)) {
          count = Math.max(1, Math.min(10, count + (x < 80 ? -1 : 1)))
          pegs = [range(count).reverse(), [], []]
          selected = -1
          moves = time = 0
          return
        }
        const p = Math.max(0, Math.min(2, Math.floor((x - 20) / 200)))
        if (selected < 0) {
          if (pegs[p].length) selected = p
          return
        }
        const from = pegs[selected]
        if (p !== selected && from.at(-1)! < (pegs[p].at(-1) ?? Infinity)) {
          pegs[p].push(from.pop()!)
          moves++
        }
        selected = -1
        const extra = moves - (2 ** count - 1)
        if (pegs[2].length === count) finish(1000 + (extra ? 0 : count * 2000) - extra * 10 - time)
      }
    }
  }

  if (id === 'yek_temple_puz') {
    let n = 3
    let tiles: number[] = []
    let blank = 0
    function reset() {
      moves = time = 0
      tiles = range(n * n)
      blank = tiles.length - 1
      let prev = -1
      for (let i = 0; i < n * n * 14 || tiles.every((t, k) => t === k); i++) {
        const next = shuffle(range(tiles.length).filter(k => k !== prev && adjacent(k, blank, n)))[0]
        prev = blank
        tiles[blank] = tiles[next]
        blank = next
        tiles[blank] = tiles.length - 1
      }
    }
    reset()
    return {
      help: 'slide tiles into the gap to restore the picture in number order. leave the last space empty.',
      draw(dt) {
        header(dt, `${n} × ${n}    •    ${moves} moves    •    ${Math.floor(time)}s`)
        const s = 360 / n
        const g = grid(n, s)
        text('−', 96, 220, 34)
        text('+', 544, 220, 34)
        tiles.forEach((tile, i) => {
          if (i === blank) return
          const x = g.x(i) - s / 2
          const y = g.y(i) - s / 2
          c.save()
          box(x, y, s - 2, s - 2, '#69bfbe')
          c.clip()
          api.image('temple', x + 180 - tile % n * s, y + 180 - Math.floor(tile / n) * s, 360, 360)
          box(x + 3, y + 3, 26, 22, ink)
          text(tile + 1, x + 16, y + 15, 15)
          c.restore()
        })
      },
      down(x, y) {
        if (Math.abs(y - 220) < 35 && (x < 140 || x > 500)) {
          n = Math.max(2, Math.min(8, n + (x < 140 ? -1 : 1)))
          reset()
          return
        }
        const i = grid(n, 360 / n).hit(x, y)
        if (i < 0 || !adjacent(blank, i, n)) return
        tiles[blank] = tiles[i]
        blank = i
        tiles[i] = tiles.length - 1
        moves++
        if (tiles.every((t, k) => t === k)) finish(n * n * 1000 - time * 50 - moves * 10)
      }
    }
  }

  if (id === 'huhu_cactussearch') {
    const cells = range(96)
    const x = (i: number) => 35 + i % 16 * 38
    const y = (i: number) => 104 + Math.floor(i / 16) * 48 + i % 2 * 24
    const near = cells.map(i => cells.filter(j => i !== j && Math.hypot(x(j) - x(i), y(j) - y(i)) < 50))
    const mines = new Set<number>()
    const flags = new Set<number>()
    const open = new Set<number>()
    let flag = false
    function count(i: number) {
      return near[i].filter(j => mines.has(j)).length
    }
    function reveal(i: number) {
      if (open.has(i) || flags.has(i)) return
      open.add(i)
      if (!count(i)) near[i].forEach(reveal)
    }
    return {
      help: 'uncover safe sand. numbers count nearby cacti. switch to flag mode to mark danger.',
      draw(dt) {
        header(mines.size ? dt : 0, `${10 - flags.size} cacti    •    ${open.size} / 86 safe`)
        box(488, 11, 125, 40, flag ? gold : sand)
        text(flag ? 'flag mode' : 'dig mode', 550, 31, 17, ink)
        for (const i of cells) {
          c.beginPath()
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3
            c.lineTo(x(i) + 24 * Math.cos(a), y(i) + 26 * Math.sin(a))
          }
          c.fillStyle = open.has(i) ? sand : flags.has(i) ? gold : '#448a86'
          c.fill()
          if (flags.has(i)) text('⚑', x(i), y(i), 21, ink)
          if (open.has(i) && count(i)) text(count(i), x(i), y(i), 21, ink)
        }
      },
      down(px, py) {
        if (px >= 488 && py <= 54) {
          flag = !flag
          return
        }
        const i = cells.find(j => Math.hypot(px - x(j), py - y(j)) < 23)
        if (i === undefined || open.has(i)) return
        if (flag) {
          if (flags.has(i)) flags.delete(i)
          else if (flags.size < 10) flags.add(i)
          return
        }
        if (flags.has(i)) return
        if (!mines.size) shuffle(cells.filter(j => i !== j && !near[i].includes(j))).slice(0, 10).forEach(j => mines.add(j))
        if (mines.has(i)) return finish(0, false)
        reveal(i)
        if (open.size === 86) finish(45000 - time * 1000)
      }
    }
  }

  if (id === 'volcano_lavatube') {
    const patterns = [
      [1, 1, 1, 11, 1, 1, 1],
      [3, 7, 3, 7, 1, 7, 1],
      [0, 1, 3, 5, 7, 9, 1],
      [9, 9, 9, 9, 9, 9, 1]
    ]
    let level = 0
    const root = 6 * 13 + 6
    const dirs = [-13, 1, 13, -1]
    const pipes = new Map<number, number>()
    const lit = new Set<number>()
    function rotate(mask: number) {
      return (mask << 1 & 15) | mask >> 3
    }
    function update() {
      lit.clear()
      lit.add(root)
      for (const i of lit) {
        dirs.forEach((d, k) => {
          if ((pipes.get(i)! & 1 << k) && ((pipes.get(i + d) ?? 0) & 1 << ((k + 2) % 4))) lit.add(i + d)
        })
      }
    }
    function build() {
      pipes.clear()
      patterns[level].forEach((width, row) => {
        for (let j = 0; j < width; j++) {
          const i = row * 13 + 6 - Math.floor(width / 2) + j
          if (level !== 2 || i !== 58) pipes.set(i, 0)
        }
      })
      function visit(i: number) {
        for (const k of shuffle(range(4))) {
          const j = i + dirs[k]
          if (pipes.get(j) !== 0) continue
          pipes.set(i, pipes.get(i)! | 1 << k)
          pipes.set(j, 1 << ((k + 2) % 4))
          visit(j)
        }
      }
      visit(root)
      for (const [i, mask] of pipes) {
        if (i === root) continue
        let m = mask
        for (let k = random(4); k > 0; k--) m = rotate(m)
        pipes.set(i, m)
      }
      update()
      if (lit.size === pipes.size) build()
    }
    build()
    return {
      help: 'turn the pipes to carry lava from the bottom vent into every tile. complete four networks.',
      draw(dt) {
        header(dt, `network ${level + 1} / 4    •    ${lit.size} / ${pipes.size} hot`)
        for (const [i, mask] of pipes) {
          const x = 320 + (i % 13 - 6) * 50
          const y = 74 + Math.floor(i / 13) * 50
          box(x - 24, y - 24, 48, 48, i === root ? '#e45530' : '#425664')
          c.lineWidth = 11
          c.lineCap = 'round'
          c.strokeStyle = lit.has(i) ? gold : '#9db9bd'
          c.beginPath()
          dirs.forEach((_, k) => {
            if (!(mask & 1 << k)) return
            c.moveTo(x, y)
            c.lineTo(x + [0, 22, 0, -22][k], y + [-22, 0, 22, 0][k])
          })
          c.stroke()
          if ((mask & (mask - 1)) === 0) box(x - 10, y - 10, 20, 20, lit.has(i) ? '#ff8942' : sand)
        }
      },
      down(x, y) {
        const i = Math.round((y - 74) / 50) * 13 + Math.round((x - 320) / 50) + 6
        if (i === root || !pipes.has(i)) return
        pipes.set(i, rotate(pipes.get(i)!))
        update()
        if (lit.size !== pipes.size) return
        if (++level === patterns.length) finish(level * 50000 - time * 100)
        else build()
      }
    }
  }

  if (id === 'mahjongg') {
    const tiles: {x: number, y: number, z: number, type: number, gone: boolean}[] = []
    const pairs = shuffle(range(72).map(i => i % 36))
    // pair opposite ends of each row so every deal has a solution, top layer first.
    const layers = [[12, 8, 10, 12, 14, 10, 8, 12], [6, 6, 6, 6, 6, 6], [4, 4, 4, 4], [2, 2], [2]]
    layers.forEach((rows, z) => rows.forEach((width, r) => {
      const y = 228 + (r - (rows.length - 1) / 2) * 44 - 4 * z
      for (let k = 0; k < width / 2; k++) {
        const type = pairs.pop()!
        for (const side of [-1, 1]) {
          const x = 320 + side * (k + .5) * 42 - 3 * z
          tiles.push({x, y, z, type, gone: false})
        }
      }
    }))
    function free(i: number) {
      const t = tiles[i]
      let left = false
      let right = false
      for (const other of tiles) {
        if (other.gone) continue
        const dx = other.x - t.x
        if (other.z > t.z && Math.abs(dx) < 37 && Math.abs(other.y - t.y) < 39) return false
        if (other.y !== t.y || other.z !== t.z) continue
        if (dx === -42) left = true
        if (dx === 42) right = true
      }
      return !left || !right
    }
    function pair() {
      const seen = new Map<number, number>()
      for (const [i, t] of tiles.entries()) {
        if (t.gone || !free(i)) continue
        if (seen.has(t.type)) return [seen.get(t.type)!, i]
        seen.set(t.type, i)
      }
      return []
    }
    let hint: number[] = []
    return {
      help: 'match the same number and color. each tile needs a clear top and one open side.',
      draw(dt) {
        header(dt, `${tiles.length / 2 - moves} pairs left    •    ${Math.floor(time)}s`)
        text('hint', 565, 23, 18, gold)
        tiles.forEach(({x, y, z, type, gone}, i) => {
          if (gone) return
          box(x - 20, y - 18, 41, 45, '#56392d')
          box(x - 20, y - 21, 40, 42, selected === i || hint.includes(i) ? gold : z ? '#fff9e4' : sand)
          box(x - 16, y - 16, 32, 31, colors[Math.floor(type / 9)])
          text(type + 1, x, y, 19, ink)
        })
      },
      down(x, y) {
        if (y < 43 && x > 520) {
          hint = pair()
          time += 10
          return
        }
        hint = []
        for (let i = tiles.length - 1; i >= 0; i--) {
          const t = tiles[i]
          if (t.gone || Math.abs(x - t.x) > 20 || Math.abs(y - t.y) > 21) continue
          if (!free(i)) return
          if (selected === i) selected = -1
          else if (selected < 0 || t.type !== tiles[selected].type) selected = i
          else {
            t.gone = tiles[selected].gone = true
            selected = -1
            moves++
            if (moves * 2 === tiles.length) finish(10000 - time * 10)
            else if (!pair().length) finish(0, false)
          }
          return
        }
      }
    }
  }

  const g = grid(8, 45)
  const board = range(64)
  let life = 180
  let score = 0
  let level = 1
  let delay = 0
  let combo = 0
  let matched = new Set<number>()
  function find() {
    const found = new Set<number>()
    for (let i = 0; i < 64; i++) {
      for (const d of [1, 8]) {
        if (d === 1 && i % 8 > 5) continue
        if (board[i] === board[i + d] && board[i] === board[i + 2 * d]) {
          found.add(i).add(i + d).add(i + 2 * d)
        }
      }
    }
    return found
  }
  function swap(i: number, j: number) {
    ;[board[i], board[j]] = [board[j], board[i]]
  }
  function playable() {
    for (let i = 0; i < 64; i++) {
      for (const j of [i + 1, i + 8]) {
        if (j >= 64 || !adjacent(i, j, 8)) continue
        swap(i, j)
        const ok = find().size > 0
        swap(i, j)
        if (ok) return true
      }
    }
    return false
  }
  function generate() {
    do {
      for (let i = 0; i < 64; i++) {
        do board[i] = random(7)
        while ((i % 8 > 1 && board[i] === board[i - 1] && board[i] === board[i - 2]) ||
          (board[i] === board[i - 8] && board[i] === board[i - 16]))
      }
    } while (!playable())
  }
  function drop() {
    const lines = Math.floor(matched.size / 3)
    score += 100 + (matched.size - 3 * lines) * 70 + (lines - 1) * 80 + combo++ * 90
    life += Math.max(20, 51 - level) * lines
    if (life >= 360) {
      level++
      score += 5000
      life = 180
    }
    for (let col = 0; col < 8; col++) {
      let target = 56 + col
      for (let i = target; i >= 0; i -= 8) {
        if (matched.has(i)) continue
        board[target] = board[i]
        target -= 8
      }
      for (; target >= 0; target -= 8) board[target] = random(7)
    }
    matched = find()
    delay = .25
    if (!matched.size && !playable()) generate()
  }
  generate()
  return {
    help: 'swap neighboring gems to line up three or more. fill the bar for a level bonus before it runs out.',
    draw(dt) {
      header(dt, `level ${level}    •    ${score} points`)
      if (matched.size) {
        delay -= dt
        if (delay <= 0) drop()
      } else life -= dt * (level + 6)
      if (life <= 0) return finish(score, score > 0)
      box(526, 45, 18, 360, ink)
      box(526, 405 - life, 18, life, life < 65 ? '#ff734b' : gold)
      board.forEach((gem, i) => {
        const x = g.x(i)
        const y = g.y(i)
        box(x - 21, y - 21, 42, 42, selected === i ? sand : '#305960')
        const size = matched.has(i) ? 12 : 36
        box(x - size / 2, y - size / 2, size, size, colors[gem])
        const offset = id === 'yek_gemswap' ? 2 : 0
        api.image(objects[gem + offset], x, y, size, size)
      })
    },
    down(x, y) {
      if (matched.size) return
      const i = g.hit(x, y)
      if (i === -1 || i === selected) selected = -1
      else if (selected < 0 || !adjacent(i, selected, 8)) selected = i
      else {
        swap(i, selected)
        matched = find()
        if (!matched.size) swap(i, selected)
        selected = -1
        combo = 0
        delay = .25
      }
    }
  }
}
