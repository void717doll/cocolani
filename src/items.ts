export type Item = {
  id: string
  name: string
  slot: 'hat' | 'hand' | 'neck' | 'decor'
  price: number
  shop: string
}

const palettes = [
  ['mango', '#ffc043', '#ed6941', '#fff4ac'],
  ['lagoon', '#46d6cc', '#3673ae', '#bcfff1'],
  ['orchid', '#fa86a1', '#9953a0', '#ffdfdb'],
] as const

const ink = '#442d36'
const wood = '#c37740'
const gold = '#ffd454'
const cream = '#fff5dc'

function path(d: string, fill = 'none') {
  return `<path d="${d}" fill="${fill}"/>`
}

function dot(x: number, y: number, r: number, fill: string) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
}

function charm(shape: string) {
  return path('M10 27 Q50 94 90 27') +
    [16, 27, 38, 62, 73, 84].map(x => dot(x, 60 - (x - 50) ** 2 / 48, 6, gold)).join('') +
    `<g transform="translate(50 67) scale(.57) translate(-50 -50)">${shape}</g>`
}

type Design = [Item['shop'], Item['slot'], string, number, string]

function designs(color: string, shade: string, light: string): Design[] {
  const star = path('M50 8 62 36 94 39 69 59 77 90 50 73 23 90 31 59 6 39 38 36Z', color) + dot(50, 51, 10, light)
  const flower = path('M32 32C26 1 74 1 68 32C101 18 103 68 74 61C94 91 51 99 50 74C42 102 5 84 26 61C-3 69 1 18 32 32Z', color) + dot(50, 50, 16, gold)
  const leaf = path('M26 78 Q3 22 86 11 Q86 95 26 78Z', color) + path('M14 89 70 30 M36 65 36 45 M50 51 69 51')
  const gem = path('M9 38 29 14H71L91 38 50 89Z', color) + path('M9 38H91L50 89Z', shade) + path('M33 38 50 14 67 38 50 89Z', light)
  const ball = dot(50, 50, 37, color) + path('M15 39Q48 60 82 32 M51 13Q24 47 55 87') + dot(34, 29, 6, light)
  const shell = path('M34 85Q-9 49 13 36Q11 16 32 22Q50 1 68 22Q89 16 87 36Q109 49 66 85Z', color) + path('M13 36 40 74 32 22 M87 36 60 74 68 22') + path('M30 86Q50 57 70 86Z', light)
  const fish = path('M71 41 92 22V78L71 59Q39 93 6 50Q39 7 71 41Z', color) + path('M40 47Q80 38 51 64Z', shade) + dot(25, 46, 4, ink)
  const band = path('M16 54Q50 47 84 54L85 69Q50 62 15 69Z', shade)
  const stick = path('M24 91 16 85 66 19 74 25Z', wood)
  const pot = path('M21 52H79L70 85Q50 93 30 85Z', color) + path('M18 51H82V63H18Z', shade) + path('M32 68 41 77 50 68 59 77 68 68')
  const bloom = `<g transform="translate(25 4) scale(.5)">${flower}</g>`

  return [
    ['market', 'hat', 'sun hat', 10, path('M19 60Q20 18 50 20Q80 18 81 60Z', color) + band + path('M5 78Q6 48 50 61Q94 48 95 78Q50 67 5 78Z', light)],
    ['market', 'hat', 'fruit crown', 26, path('M17 62 9 23 35 42 50 11 65 42 91 23 83 62Z', color) + band + dot(50, 49, 10, light)],
    ['market', 'hat', 'sun visor', 14, path('M15 58Q13 15 53 22Q83 26 84 58Z', color) + path('M42 25Q57 34 51 55') + band + path('M39 65Q77 51 95 72Q63 83 39 65Z', light)],
    ['market', 'neck', 'jewel', 24, charm(gem)],
    ['market', 'neck', 'sunburst', 18, charm(star)],
    ['market', 'neck', 'pearl', 12, charm(ball)],
    ['market', 'hand', 'beach ball', 8, ball],
    ['market', 'hand', 'fruit punch', 12, path('M52 44 64 13H86') + path('M21 35H79L68 86H32Z', color) + path('M23 48Q38 38 52 50T77 48L68 86H32Z', shade) + dot(26, 31, 17, gold) + path('M18 22 34 40 M18 40 34 22')],
    ['market', 'hand', 'ice pop', 10, path('M44 61H56V87Q50 96 44 87Z', wood) + path('M25 69V35C25 2 75 2 75 35V69Z', color) + path('M25 43Q35 56 45 44T75 44V69H25Z', shade) + dot(39, 28, 5, light)],
    ['market', 'decor', 'festival drum', 24, path('M18 30H82L76 80Q50 95 24 80Z', color) + path('M23 42 36 74 50 44 64 74 77 42') + path('M18 30C18 6 82 6 82 30C82 51 18 51 18 30Z', cream)],
    ['market', 'decor', 'pillow', 16, path('M13 20Q50 33 87 20Q77 50 87 80Q50 67 13 80Q23 50 13 20Z', color) + path('M31 50 50 33 69 50 50 67Z', shade) + dot(50, 50, 5, gold)],
    ['market', 'decor', 'paper lantern', 30, path('M37 15H63V87H37Z', wood) + dot(50, 50, 34, color) + path('M44 18Q19 50 44 82 M56 18Q81 50 56 82 M19 38H81 M19 62H81')],

    ['dock', 'hat', 'captain hat', 22, path('M19 56Q-8 25 50 15Q108 25 81 56Z', color) + path('M15 60Q50 94 85 60Z', ink) + band + dot(50, 42, 10, gold)],
    ['dock', 'hat', 'privateer hat', 28, path('M21 68 6 31Q25 53 34 28Q50 4 66 28Q75 53 94 31L79 68Z', shade) + path('M16 48Q50 73 84 48L79 68H21Z', color) + dot(50, 39, 8, cream)],
    ['dock', 'hat', 'sailor wrap', 10, path('M68 55Q101 31 93 58L81 59Q99 68 85 82L67 61Z', shade) + path('M16 59Q12 18 47 21Q83 18 80 59Z', color) + band + dot(38, 38, 6, light)],
    ['dock', 'neck', 'scallop', 10, charm(shell)],
    ['dock', 'neck', 'reef fish', 18, charm(fish)],
    ['dock', 'neck', 'life ring', 16, charm(dot(50, 50, 37, color) + dot(50, 50, 17, light) + path('M23 25 38 38 M62 62 77 75 M23 75 38 62 M62 38 77 25'))],
    ['dock', 'hand', 'oar', 14, stick + path('M44 38Q59 13 77 8L92 23Q84 46 61 52Z', color) + path('M56 41 77 21')],
    ['dock', 'hand', 'surfboard', 24, path('M13 79Q26 15 87 8Q87 66 27 91Z', color) + path('M33 33 66 64 55 73 25 46Z', light) + path('M21 83 79 18')],
    ['dock', 'hand', 'spyglass', 20, path('M13 72 66 15 85 38 24 85Z', wood) + path('M33 47 67 13 88 39 50 67Z', color) + path('M58 16 69 7 95 37 83 46Z M7 69 17 60 36 82 25 91Z', gold)],
    ['dock', 'decor', 'treasure chest', 36, path('M12 80V38Q12 16 30 16H70Q88 16 88 38V80Z', color) + path('M12 44H88V56H12Z M21 18H31V80H21Z M69 18H79V80H69Z', gold) + dot(50, 51, 10, shade)],
    ['dock', 'decor', 'model boat', 32, path('M50 10V68 M50 12 14 59H50Z', color) + path('M57 26 83 59H57Z', light) + path('M7 67H93L73 86H25Z', shade)],
    ['dock', 'decor', 'shell seat', 38, shell + path('M16 69C16 48 84 48 84 69C84 93 16 93 16 69Z', light)],

    ['grove', 'hat', 'bloom band', 14, band + `<g transform="translate(-24 15)">${bloom}</g><g transform="translate(24 15)">${bloom}</g><g transform="translate(0 7)">${bloom}</g>`],
    ['grove', 'hat', 'leaf crest', 20, `<g transform="translate(100 0) scale(-1 1)">${leaf}</g>` + leaf + band],
    ['grove', 'hat', 'mushroom cap', 24, path('M7 65Q24 -23 80 32L94 65Q50 56 7 65Z', color) + dot(32, 44, 8, light) + dot(59, 31, 9, light) + dot(75, 49, 5, light)],
    ['grove', 'neck', 'hibiscus', 10, charm(flower)],
    ['grove', 'neck', 'palm leaf', 12, charm(leaf)],
    ['grove', 'neck', 'tusk', 22, charm(path('M24 14H74Q79 64 18 88Q48 55 24 14Z', light) + path('M20 10H78V32H20Z', color))],
    ['grove', 'hand', 'blossom wand', 16, stick + `<g transform="translate(17 0)">${bloom}</g>`],
    ['grove', 'hand', 'torch', 22, stick + path('M48 44Q39 19 66 6L63 24 88 15Q94 59 48 44Z', color) + path('M51 44 69 30 65 45Z', light)],
    ['grove', 'hand', 'kite', 14, path('M45 66Q6 53 21 89') + path('M15 34 53 7 86 39 46 81Z', color) + path('M15 34 53 7 46 81 86 39Z', shade)],
    ['grove', 'decor', 'planter', 16, path('M50 60Q7 54 13 20Q37 20 42 36Q31 17 50 6Q68 19 58 36Q63 20 87 20Q93 54 50 60Z', '#7ac948') + pot],
    ['grove', 'decor', 'hibiscus vase', 26, path('M50 33V56 M50 53Q24 52 20 32Q43 30 50 53Z', '#7ac948') + bloom + pot],
    ['grove', 'decor', 'guardian mask', 32, path('M18 14Q50 25 82 14V59Q80 80 50 92Q20 80 18 59Z', color) + path('M25 34 43 42Q34 59 25 34Z M75 34 57 42Q66 59 75 34Z', cream) + path('M50 39 60 60H40Z M35 68H65Q50 84 35 68Z', shade)],
  ]
}

export const items: Item[] = []
const icons = new Map<string, string>()

for (const [index, [theme, color, shade, light]] of palettes.entries()) {
  for (const [shop, slot, design, basePrice, drawing] of designs(color, shade, light)) {
    const name = `${theme} ${design}`
    const id = name.replaceAll(' ', '-')
    items.push({ id, name, slot, price: basePrice + index * 5, shop })
    icons.set(id, drawing)
  }
}

export function icon(item: Item): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
    <g stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${icons.get(item.id) ?? ''}</g>
  </svg>`
}
