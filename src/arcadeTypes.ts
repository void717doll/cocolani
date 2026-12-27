export type Arcade = {
  ctx: CanvasRenderingContext2D
  keys: Set<string>
  end: (score: number, won: boolean) => void
  image: (id: string, x: number, y: number, w: number, h: number) => void
}

export type Game = {
  help: string
  draw: (dt: number) => void
  down: (x: number, y: number) => void
  move?: (x: number, y: number) => void
  up?: (x: number, y: number) => void
}
