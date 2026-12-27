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

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// the exported mask stores an exit number on each pad and 255 on blocked pixels.
export function navigation(width: number, height: number, pixels: Uint8Array) {
  function at({ x, y }: Point) {
    if (x < 0 || y < 0 || x >= width || y >= height) return 255
    return pixels[Math.floor(y) * width + Math.floor(x)]
  }

  function clear(a: Point, b: Point) {
    const steps = Math.ceil(distance(a, b) / 3)
    for (let i = 1; i <= steps; i++) {
      const fraction = i / steps
      if (at({ x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction }) === 255) return false
    }
    return true
  }

  const grid: Point[] = []
  for (let y = 20; y < height; y += 40) {
    for (let x = 20; x < width; x += 40) {
      if (at({ x, y }) !== 255) grid.push({ x, y })
    }
  }

  function nearest(point: Point) {
    let closest = point
    let best = Infinity
    for (const node of grid) {
      const d = distance(point, node)
      if (d < best) {
        closest = node
        best = d
      }
    }
    return closest
  }

  function route(from: Point, to: Point) {
    if (at(to) === 255) return []
    if (clear(from, to)) return [to]
    const open = new Set([from])
    const costs = new Map([[from, 0]])
    const previous = new Map<Point, Point>()
    let approach = from
    while (open.size) {
      let current = from
      let best = Infinity
      for (const node of open) {
        const score = costs.get(node)! + distance(node, to)
        if (score < best) {
          current = node
          best = score
        }
      }
      open.delete(current)
      if (distance(current, to) < distance(approach, to)) approach = current
      if (clear(current, to)) {
        const path = [to]
        while (current !== from) {
          const parent = previous.get(current)!
          if (!clear(parent, path[0])) path.unshift(current)
          current = parent
        }
        return path
      }
      for (const node of grid) {
        const d = distance(node, current)
        if (d > (current === from ? 100 : 57)) continue
        const cost = costs.get(current)! + d
        if (cost >= (costs.get(node) ?? Infinity) || !clear(current, node)) continue
        previous.set(node, current)
        costs.set(node, cost)
        open.add(node)
      }
    }
    // some door pads are behind the collision boundary. approach from the walkable side.
    if (at(to) && distance(approach, to) <= 120) {
      const path = [approach]
      while (previous.get(path[0]) && previous.get(path[0]) !== from) path.unshift(previous.get(path[0])!)
      return path
    }
    return []
  }
  return { at, route, nearest }
}
