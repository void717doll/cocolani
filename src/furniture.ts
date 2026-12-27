import footprints from './footprints.json' with { type: 'json' }
import type { GameState } from './state.ts'

// each dir1 collision frame is stored as rows with start and exclusive end offsets from the placement point.
const masks: Record<string, number[][]> = footprints

export function blockFurniture(walls: Uint8Array, width: number, decor: GameState['decor']) {
  const height = walls.length / width
  for (const piece of decor) {
    if (!Object.hasOwn(masks, piece.id)) continue
    const x = Math.floor(piece.x)
    const y = Math.floor(piece.y)
    for (const [dy, left, right] of masks[piece.id]) {
      const row = y + dy
      if (row < 0 || row >= height) continue
      const start = Math.max(0, x + left)
      const end = Math.min(width, x + right)
      if (end > start) walls.fill(255, row * width + start, row * width + end)
    }
  }
}
