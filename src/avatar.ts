import { Assets, Container, Graphics, Sprite, Texture, type Spritesheet } from 'pixi.js'
import { drawFace, loadFaces } from './face'
import { items } from './items'
import { state } from './state'

export async function createAvatar() {
  const [bodySheet, outfits, characters] = await Promise.all([
    Assets.load<Spritesheet>('/sheets/avatar.json'),
    Assets.load<Spritesheet>('/sheets/outfits.json'),
    Assets.load<Spritesheet>('/sheets/characters.json'),
    loadFaces(),
  ])
  const actor = new Container()
  const body = new Sprite(bodySheet.textures['avatar-0-0'])
  const layers = new Container()
  layers.scale.set(.8)
  layers.position.set(-133, -116)
  actor.addChild(new Graphics().ellipse(0, 0, 19, 5).fill({ color: 0x241a12, alpha: .23 }), layers)
  body.position.set(118, 40)
  layers.addChild(body)
  let facing = 0
  let look = state.look
  let features = ''
  let mask = ''
  let limbs = ''
  const painted = new Map<Texture, Texture>()
  function clearPaint() {
    for (const texture of painted.values()) texture.destroy(true)
    painted.clear()
  }
  actor.on('destroyed', clearPaint)
  const gear = (['hair', 'hat', 'hand'] as const).map(slot => {
    const sprite = layers.addChild(new Sprite())
    // all outfit frames share a padded registration point, including long hair and balloons.
    sprite.position.set(-200, -200)
    return { sprite, slot, id: '' }
  })

  function pose(direction: number, frame = 0) {
    facing = direction
    const key = '-' + direction + '-' + frame
    const original = look === '1M' ? bodySheet.textures['avatar' + key] : characters.textures['avatar' + look + key]
    if (features) {
      if (!painted.has(original)) {
        const canvas = drawFace(look, features, direction, frame, 0, mask, limbs, 1)
        painted.set(original, Texture.from(canvas, true))
      }
      body.texture = painted.get(original)!
    } else if (mask || limbs) {
      if (!painted.has(original)) {
        const canvas = paint(original, mask, limbs)
        painted.set(original, new Texture({
          source: Texture.from(canvas, true).source,
          orig: original.orig, trim: original.trim,
        }))
      }
      body.texture = painted.get(original)!
    } else body.texture = original
    for (const part of gear) {
      if (part.id) part.sprite.texture = outfits.textures[part.id + '-' + direction]
    }
  }

  function dress(equipped = state.equipped, appearance = state.look, face = state.mask ?? '', bodyColour = state.limbs ?? '', custom = state.face ?? '') {
    if (features !== custom || mask !== face || limbs !== bodyColour || look !== appearance) clearPaint()
    features = custom
    mask = face
    limbs = bodyColour
    look = appearance
    for (const part of gear) {
      const item = items.find(i => i.slot === part.slot && i.id === equipped[part.slot])
      part.id = item?.id ?? ''
      part.sprite.visible = !!item
    }
    pose(facing)
  }
  return { actor, pose, dress }
}

// the flattened sheets use green or burgundy masks and navy limbs on all four characters.
function paint(texture: Texture, mask: string, limbs: string) {
  const { x, y, width, height } = texture.frame
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  context.drawImage(texture.source.resource, x, y, width, height, 0, 0, width, height)
  if (!mask && !limbs) return canvas
  const pixels = context.getImageData(0, 0, width, height)
  const data = pixels.data
  const face = parseInt(mask.slice(1), 16)
  const body = parseInt(limbs.slice(1), 16)
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    const navy = b > r + 6 && b > g + 6
    const colour = navy ? body : face
    if (!colour) continue
    let shade
    if (navy) shade = b / 84
    else if (g > r + 8 && g > b + 8) shade = g / 189
    else if (r > g + 8 && r > b + 8) shade = r / 139
    else continue
    data[i] = (colour >> 16) * shade
    data[i + 1] = ((colour >> 8) & 255) * shade
    data[i + 2] = (colour & 255) * shade
  }
  context.putImageData(pixels, 0, 0)
  return canvas
}

export function preview(look: string, mask: string, limbs: string) {
  if (state.face && look === state.look) return drawFace(look, state.face, 0, 0, 0, mask, limbs, 1)
  const sheet = Assets.get<Spritesheet>(look === '1M' ? '/sheets/avatar.json' : '/sheets/characters.json')
  return paint(sheet.textures[look === '1M' ? 'avatar-0-0' : 'avatar' + look + '-0-0'], mask, limbs)
}
