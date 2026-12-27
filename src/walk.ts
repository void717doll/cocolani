export type Point = { x: number, y: number }

export function walk(x: number, y: number, targetX: number, targetY: number, dt: number) {
  const dx = targetX - x
  const dy = targetY - y
  const distance = Math.hypot(dx, dy)
  // the client advances five pixels per frame at 21 fps.
  const step = 105 * Math.max(0, dt)
  if (distance <= step) return { x: targetX, y: targetY, arrived: true }
  const fraction = step / distance
  return { x: x + dx * fraction, y: y + dy * fraction, arrived: false }
}

export function direction(from: Point, to: Point) {
  const angle = Math.atan2(from.x - to.x, from.y - to.y)
  return Math.round(angle * 4 / Math.PI + 4) % 8
}

// pad ids and solid pixels are independent. some doors extend behind a wall.
export function navigation(width: number, height: number, pixels: Uint8Array, walls = pixels) {
  function index({x, y}: Point) {
    if (x < 0 || y < 0 || x >= width || y >= height) return -1
    return Math.floor(y) * width + Math.floor(x)
  }

  function at(point: Point) {
    return pixels[index(point)] ?? 255
  }

  function blocked(point: Point) {
    const i = index(point)
    return i < 0 || walls[i] === 255
  }

  function centre(i: number) {
    return { x: i % width + .5, y: Math.floor(i / width) + .5 }
  }

  // visit every pixel crossed by the segment, including both sides of a diagonal corner.
  function clear(a: Point, b: Point) {
    let i = index(a)
    const end = index(b)
    if (i < 0 || end < 0 || walls[i] === 255) return false
    const dx = b.x - a.x
    const dy = b.y - a.y
    const sx = Math.sign(dx)
    const sy = Math.sign(dy) * width
    const stepX = Math.abs(1 / dx)
    const stepY = Math.abs(1 / dy)
    let tx = dx ? (Math.floor(a.x) + Number(dx > 0) - a.x) / dx : Infinity
    let ty = dy ? (Math.floor(a.y) + Number(dy > 0) - a.y) / dy : Infinity
    while (i !== end) {
      const horizontal = i % width !== end % width
      const vertical = Math.floor(i / width) !== Math.floor(end / width)
      if (horizontal && vertical && Math.abs(tx - ty) < 1e-9) {
        if (walls[i + sx] === 255 || walls[i + sy] === 255) return false
        i += sx + sy
        tx += stepX
        ty += stepY
      } else if (horizontal && (!vertical || tx < ty)) {
        i += sx
        tx += stepX
      } else {
        i += sy
        ty += stepY
      }
      if (walls[i] === 255) return false
    }
    return true
  }

  const queue = new Int32Array(width * height)
  const parent = new Int32Array(queue.length)
  function nearest(point: Point, from?: Point) {
    if (from) {
      const path = route(from, point, true)
      return path.at(-1) ?? from
    }
    let best = Infinity
    let closest = point
    for (let i = 0; i < pixels.length; i++) {
      if (walls[i] === 255 || pixels[i]) continue
      const d = (point.x - (i % width + .5)) ** 2 + (point.y - (Math.floor(i / width) + .5)) ** 2
      if (d < best) {
        best = d
        closest = centre(i)
      }
    }
    return closest
  }

  function route(from: Point, to: Point, approach = false) {
    const start = index(from)
    const target = index(to)
    if (blocked(from) || target < 0) return []
    const pad = at(to) !== 0 && at(to) !== 255
    if (blocked(to) && !pad && !approach) return []
    if (clear(from, to) && !(approach && pad)) return [to]

    // use the actual floor instead of a coarse grid that drops narrow passages.
    parent.fill(-1)
    parent[start] = start
    queue[0] = start
    let tail = 1
    let closest = start
    let best = Infinity
    let padDistance = Infinity
    let padIndex = -1
    function visit(next: number, previous: number) {
      if (parent[next] !== -1 || walls[next] === 255) return
      parent[next] = previous
      queue[tail++] = next
    }
    for (let head = 0; head < tail; head++) {
      const i = queue[head]
      const x = i % width
      const y = Math.floor(i / width)
      if (!approach || !pixels[i]) {
        const d = (x + .5 - to.x) ** 2 + (y + .5 - to.y) ** 2
        if (d < best) {
          best = d
          closest = i
        }
        if (i === target) {
          closest = i
          break
        }
        if (pad && pixels[i] === pixels[target] && d < padDistance) {
          padDistance = d
          padIndex = i
        }
      }
      if (x > 0) visit(i - 1, i)
      if (x + 1 < width) visit(i + 1, i)
      if (y > 0) visit(i - width, i)
      if (y + 1 < height) visit(i + width, i)
    }
    if (closest !== target && !approach) {
      if (padIndex !== -1) closest = padIndex
      else if (!pad || best > 120 ** 2) return []
    }
    const path = [closest === target ? to : centre(closest)]
    // collapse straight runs before checking sight lines around bends.
    let i = closest
    while (i !== start) {
      const delta = parent[i] - i
      const corner = i
      do { i = parent[i] } while (i !== start && parent[i] - i === delta)
      if (!clear(i === start ? from : centre(i), path[0])) path.unshift(centre(corner))
    }
    return path
  }
  return { at, route, nearest, blocked }
}
