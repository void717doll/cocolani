import { Assets, Container, Graphics, Sprite, type Spritesheet } from 'pixi.js'
import { items } from './items'
import { state } from './state'

export async function createAvatar() {
  const [bodySheet, outfits, characters] = await Promise.all([
    Assets.load<Spritesheet>('/sheets/avatar.json'),
    Assets.load<Spritesheet>('/sheets/outfits.json'),
    Assets.load<Spritesheet>('/sheets/characters.json'),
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
  const gear = (['hair', 'hat', 'hand'] as const).map(slot => {
    const sprite = layers.addChild(new Sprite())
    // all outfit frames share a padded registration point, including long hair and balloons.
    sprite.position.set(-200, -200)
    return { sprite, slot, id: '' }
  })

  function pose(direction: number, frame = 0) {
    facing = direction
    const key = '-' + direction + '-' + frame
    body.texture = look === '1M' ? bodySheet.textures['avatar' + key] : characters.textures['avatar' + look + key]
    for (const part of gear) {
      if (part.id) part.sprite.texture = outfits.textures[part.id + '-' + direction]
    }
  }

  function dress(equipped = state.equipped, appearance = state.look) {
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
