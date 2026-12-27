export function walk(x: number, y: number, targetX: number, targetY: number, dt: number) {
  const dx = targetX - x
  const dy = targetY - y
  const distance = Math.hypot(dx, dy)
  const step = 320 * Math.max(0, dt)
  if (distance <= step) return { x: targetX, y: targetY, arrived: true }

  const fraction = step / distance
  return { x: x + dx * fraction, y: y + dy * fraction, arrived: false }
}
