export type Arcade = {
  ctx: CanvasRenderingContext2D
  peer?: { seat: 0 | 1, seed: number, send: (x: number, y: number, up: boolean) => void }
  keys: Set<string>
  end: (score: number, won: boolean) => void
  image: (id: string, x: number, y: number, w: number, h: number) => void
}

export type Game = {
  help: string
  draw: (dt: number) => void
  down: (x: number, y: number) => void
  receive?: (x: number, y: number, up: boolean) => void
  move?: (x: number, y: number) => void
  up?: (x: number, y: number) => void
}

// both seats advance the same sequence once per roll or wind change
export function gameRandom(peer: Arcade['peer']) {
  if (!peer) return Math.random
  let state = peer.seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
