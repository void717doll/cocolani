import frames from './faceFrames.json'

const masks = [
  ['#4bbd48','#abe477','#9ecd3c','#74c998','#388950','#537834','#285941','#155023'],
  ['#bc4257','#ff9991','#ff7653','#db3054','#8b2a40','#c62b24','#912747','#640827'],
]
const features = [
  ['#ffe52f','#fff6a1','#f8aa15','#eb8323','#bf692b','#ae6839','#6b3d14','#7a541e','#542f18','#191919'],
  ['#ffeb35','#fdd327','#ffad13','#ed7828','#ce561d','#ac4332','#9f2228','#783114','#5a2e27','#191919'],
  ['#ffd5e3','#ff70ae','#993166','#824299','#484479','#965357','#dd3c39','#a20039','#4c088d','#191919'],
]

export function palette(look: string, part: number) {
  return part ? features[part - 1] : masks[Number(look[0]) - 1]
}

const sheets = new Map<string, HTMLImageElement>()
let loading: Promise<void[]> | undefined
export function loadFaces() {
  return loading ??= Promise.all(Object.keys(frames).map(async look => {
    const sheet = new Image()
    sheet.src = '/sheets/faces-' + look + '.webp'
    await sheet.decode()
    sheets.set(look, sheet)
  }))
}

// high resolution front views follow the nine rows of animated poses in each layer.
export function drawFace(look: string, face: string, direction = 0, frame = 0, onlyPart = 0,
  mask = '', limbs = '', scale = 3) {
  const canvas = document.createElement('canvas')
  canvas.width = 96 * scale
  canvas.height = 112 * scale
  const ctx = canvas.getContext('2d')!
  const parts: Record<string, number[]> = frames[look as keyof typeof frames]
  const layer = document.createElement('canvas')
  const keys = ['base1', 'eye' + face[1], 'nose' + face[3], 'mouth' + face[5]]
  for (const [part, key] of keys.entries()) {
    if (onlyPart && part !== onlyPart) continue
    const [x,y,w,h,top,left,start,width,height] = parts[key]
    const large = scale === 3
    layer.width = large ? width : w
    layer.height = large ? height : h
    const paint = layer.getContext('2d', {willReadFrequently:true})!
    paint.drawImage(sheets.get(look)!, large ? 0 : frame*w, top + (large ? 9 : direction)*h,
      layer.width, layer.height, 0, 0, layer.width, layer.height)
    const pixels = paint.getImageData(0,0,layer.width,layer.height)
    const data = pixels.data
    const tint = onlyPart ? '#3c3c3c' : (!part && mask) || palette(look,part)[Number(face[part*2])]
    const colour = parseInt(tint.slice(1),16)
    const body = parseInt(limbs.slice(1),16)
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i+3]) continue
      const r = data[i], g = data[i+1], b = data[i+2]
      let rgb = colour
      let shade
      if (part) {
        if (Math.max(r,g,b) > 110) continue
        shade = Math.min(1, r/60)
      } else if (b > r+6 && b > g+6 && body) {
        rgb = body
        shade = b/84
      } else if (g > r+8 && g > b+8) shade = g/189
      else if (r > g+8 && r > b+8) shade = r/139
      else continue
      data[i] = (rgb >> 16)*shade
      data[i+1] = (rgb >> 8 & 255)*shade
      data[i+2] = (rgb & 255)*shade
    }
    paint.putImageData(pixels,0,0)
    ctx.drawImage(layer, large ? left : x, large ? start : y)
  }
  return canvas
}
