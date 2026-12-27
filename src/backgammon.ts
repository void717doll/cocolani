import { gameText } from './language.ts'
import { gameRandom } from './arcadeTypes.ts'
import type { Arcade, Game } from './arcadeTypes'

type Move = { from: number; to: number; die: number }
const off = 26
const bar = (side: number) => (side === 1 ? 24 : 25)
const distance = (point: number, side: number) => (side === 1 ? point + 1 : 24 - point)

function apply(board: number[], side: number, { from, to }: Move) {
  board[from] -= side
  if (to === off) return
  if (board[to] === -side) {
    board[bar(-side)] -= side
    board[to] = 0
  }
  board[to] += side
}

function moves(board: number[], side: number, die: number) {
  const options: Move[] = []
  if (board[bar(side)]) {
    const to = side === 1 ? 24 - die : die - 1
    if (board[to] * side >= -1) options.push({ from: bar(side), to, die })
    return options
  }
  let furthest = 0
  for (let i = 0; i < 24; i++) {
    if (board[i] * side > 0) furthest = Math.max(furthest, distance(i, side))
  }
  for (let from = 0; from < 24; from++) {
    if (board[from] * side <= 0) continue
    const d = distance(from, side)
    const to = from - side * die
    if (d > die) {
      if (board[to] * side >= -1) options.push({ from, to, die })
    } else if (furthest <= 6 && (d === die || d === furthest)) {
      options.push({ from, to: off, die })
    }
  }
  return options
}

// use as many dice as possible, preferring the higher die if only one can play
function legal(board: number[], side: number, dice: number[]) {
  let count = 0
  let options: Move[] = []
  for (const die of new Set(dice)) {
    const rest = dice.slice()
    rest.splice(rest.indexOf(die), 1)
    for (const move of moves(board, side, die)) {
      const next = board.slice()
      apply(next, side, move)
      const length = 1 + legal(next, side, rest).count
      if (length > count) {
        options = []
        count = length
      }
      if (length === count) options.push(move)
    }
  }
  if (count === 1 && options.length) {
    const high = Math.max(...options.map((m) => m.die))
    options = options.filter((m) => m.die === high)
  }
  return { count, options }
}

export function backgammon(api: Arcade): Game {
  const c = api.ctx
  const board = Array<number>(26).fill(0)
  for (const [i, n] of [
    [23, 2],
    [12, 5],
    [7, 3],
    [5, 5],
  ]) {
    board[i] = n
    board[23 - i] = -n
  }
  const ivory = '#ffedbf',
    red = '#e85238',
    ink = '#351f21',
    gold = '#ffcf40'
  let side = 1
  let opening = true
  let dice: number[] = []
  let choices: Move[] = []
  let selected = -1
  let winner = ''
  const peer = api.peer
  const random = gameRandom(peer)
  const roll = () => 1 + Math.floor(random() * 6)
  const local = () => !peer || peer.seat === (side === 1 ? 0 : 1)
  const name = () => (side === 1 ? 'ivory' : 'red')
  function home(s: number) {
    return 15 - board.reduce((total, n) => total + Math.max(0, n * s), 0)
  }
  function update() {
    choices = legal(board, side, dice).options
    selected = board[bar(side)] ? bar(side) : -1
  }
  function text(value: string, x: number, y: number, size = 16, color = ivory) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(gameText(value), x, y)
  }
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, 6)
    c.fill()
  }
  function stack(point: number, x: number, y: number, step: number) {
    const count = Math.abs(board[point])
    const visible = Math.min(count, 5)
    for (let i = 0; i < visible; i++) {
      const cy = y + i * step
      c.beginPath()
      c.arc(x, cy, 15, 0, Math.PI * 2)
      c.fillStyle = board[point] > 0 ? ivory : red
      c.fill()
      c.strokeStyle = selected === point ? gold : ink
      c.lineWidth = selected === point ? 4 : 2
      c.stroke()
      if (i === visible - 1 && count > 5) text(String(count), x, cy, 16, ink)
    }
  }
  function play(x: number, y: number) {
    if (winner) {
      api.end(1500, true)
      return
    }
    if (y >= 187 && y <= 233) {
      if (!dice.length) {
        const a = roll()
        let b = roll()
        if (opening) {
          while (b === a) b = roll()
          side = a > b ? 1 : -1
          opening = false
        }
        dice = a === b ? [a, a, a, a] : [a, b]
        update()
      } else if (!choices.length) {
        side *= -1
        dice = []
        selected = -1
      }
      return
    }
    if (!choices.length) return
    let point = off
    if (x < 560) {
      if (x >= 258 && x < 302) point = bar(side)
      else {
        const col = Math.floor((x - (x >= 302 ? 44 : 0)) / 43)
        point = y < 210 ? 12 + col : 11 - col
      }
    }
    const move = choices.find((m) => m.from === selected && m.to === point)
    if (!move) {
      if (choices.some((m) => m.from === point)) selected = point
      return
    }
    apply(board, side, move)
    dice.splice(dice.indexOf(move.die), 1)
    if (home(side) === 15) {
      winner = name()
      if (peer) api.end(local() ? 1500 : home(-side) * 100, local())
      return
    }
    if (!dice.length) side *= -1
    update()
  }
  return {
    help:
      (peer ? (peer.seat ? 'you are red. ' : 'you are ivory. ') : '') +
      'ivory moves 24 → 1, red 1 → 24. tap a checker then a lit point. enter from the bar first. bear off in the last six.',
    down(x, y) {
      if (!local() || (peer && winner)) return
      if (peer) {
        x = Math.max(0, Math.min(640, Math.round(x)))
        y = Math.max(0, Math.min(420, Math.round(y)))
        peer.send(x, y, false)
      }
      play(x, y)
    },
    receive(x, y, up) {
      if (peer && !local() && !up && !winner) play(x, y)
    },
    draw() {
      box(0, 0, 640, 420, ink)
      box(0, 0, 560, 420, '#bd7846')
      box(258, 0, 44, 420, ink)
      for (let i = 0; i < 24; i++) {
        const col = i < 12 ? 11 - i : i - 12
        const x = 21.5 + col * 43 + (col >= 6 ? 44 : 0)
        const y = i < 12 ? 420 : 0
        const step = i < 12 ? -1 : 1
        const target = choices.some((m) => m.from === selected && m.to === i)
        c.fillStyle = target ? gold : i % 2 ? '#1a6563' : '#783c30'
        c.beginPath()
        c.moveTo(x - 21, y)
        c.lineTo(x + 21, y)
        c.lineTo(x, y + step * 182)
        c.fill()
        text(String(i + 1), x, y + step * 11, 14, target ? ink : ivory)
        stack(i, x, y + step * 38, step * 31)
        if (target || choices.some((m) => m.from === i)) {
          box(x - 16, y + step * 180 - 3, 32, 6, target ? gold : '#7effee')
        }
      }
      stack(24, 280, 20, 32)
      stack(25, 280, 400, -32)
      const bear = choices.some((m) => m.from === selected && m.to === off)
      for (const s of [1, -1]) {
        const y = s === 1 ? 314 : 106
        box(565, y - 49, 70, 98, bear && side === s ? gold : '#634132')
        const color = bear && side === s ? ink : ivory
        text(s === 1 ? 'ivory' : 'red', 600, y - 24, 15, color)
        text(String(home(s)), 600, y, 23, color)
        text('off', 600, y + 24, 15, color)
      }
      box(0, 187, 640, 46, ink)
      if (winner) {
        text(winner + (peer ? ' wins' : ' wins · tap to finish'), 320, 210, 21, gold)
        return
      }
      if (opening) {
        text(local() ? 'tap here for the opening roll' : 'waiting for ivory to roll', 320, 210, 20, gold)
        return
      }
      text(name(), 64, 210, 20, side === 1 ? ivory : red)
      dice.forEach((die, i) => {
        box(130 + i * 41, 193, 34, 34, ivory)
        text(String(die), 147 + i * 41, 210, 21, ink)
      })
      let prompt = 'tap here to roll'
      if (dice.length) {
        if (!choices.length) prompt = 'blocked · tap here to pass'
        else if (selected >= 24) prompt = 'enter from the bar'
        else prompt = selected < 0 ? 'choose a checker' : 'choose a gold point'
      }
      text(local() ? prompt : 'waiting for ' + name(), 465, 210, 18, gold)
    },
  }
}
