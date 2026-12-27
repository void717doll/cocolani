import { advance, aimAt, walkTo, blastDamage, duel, gravity, projectile, step, type Field, type Point } from './battlePhysics.ts'
import { arabic, gameText } from './language.ts'
import { gameRandom } from './arcadeTypes.ts'
import type { Arcade, Game } from './arcadeTypes'

export function battle({ ctx, image, end, peer, keys }: Arcade): Game {
  const fighters = duel()
  const fields: Field[] = []
  const weapons = [
    { name: 'Rock', icon: 0, damage: 7 },
    { name: arabic ? 'كرة المعركة' : 'Battle Ball', icon: 1, damage: 10 },
    { name: arabic ? 'كرة المعركة ٢' : 'Battle Ball II', icon: 2, damage: 15 },
    { name: arabic ? 'كرة المعركة ٣' : 'Battle Ball III', icon: 3, damage: 20 },
    { name: arabic ? 'الصحن الطائر' : 'Frisbee', icon: 7, damage: 20 },
    { name: 'Cherry Bomb', icon: 4, damage: 0 },
    { name: arabic ? 'العصا المعقوفة' : 'Boomerang', icon: 10, damage: 15 },
    { name: arabic ? 'فقاعة' : 'Bubble', icon: 13, damage: 0 },
    { name: arabic ? 'الجذاب' : 'Attractor', icon: 15, damage: 0 },
    { name: arabic ? 'وسيلة الحماية' : 'Repulsor', icon: 16, damage: 0 },
    { name: arabic ? 'صحة' : 'Health', icon: 17, damage: 0 },
    { name: arabic ? 'رمح' : 'Spear', icon: 20, damage: 15 },
    { name: arabic ? 'خنجر' : 'Stiletto', icon: 23, damage: 14 },
    { name: arabic ? 'بيضة' : 'Egg', icon: 28, damage: 0 },
  ]
  const used = [new Set<number>(), new Set<number>()]
  const shieldStart = [0, 0]
  const contacts: { side: number, start: number, angle: number, popped: boolean }[] = []
  const smoke: (Point & { start: number, clip: number })[] = []
  let walking = 0
  let moved = false
  let remoteX: number | undefined
  const slotX = (index: number) => 62 + index * 37
  function slotAt(x: number) {
    return Math.round((x - slotX(0)) / 37)
  }
  let clock = 0
  let hover = -1
  let hurt = -1
  let winner = -1
  let shieldRadius = 40
  let victory = 0
  const random = gameRandom(peer)
  const seat = peer?.seat ?? 0
  let elapsed = 0
  let finished = false
  let pending: {x:number,y:number,weapon:number} | undefined
  let remoteWeapon = 0
  let weapon = 0
  let side = 0
  let aiming = false
  let cursor: Point | undefined
  let vx = 0
  let vy = 0
  let time = 0
  let shot: ReturnType<typeof projectile> | undefined
  let waiting = 0
  let wind = 0
  let hit: Point | undefined
  const origin = () => fighters[side]
  function aim(x: number, y: number) {
    const aim = aimAt(origin(), x, y)
    shieldRadius = aim.radius
    vx = aim.vx
    vy = aim.vy
  }
  function launch() {
    if (used[side].has(weapon)) weapon = 0
    const icon = weapons[weapon].icon
    if (icon > 3 && icon !== 20) used[side].add(weapon)
    moved = false
    time = 0
    shot = projectile(origin(), weapons[weapon].icon, vx, vy, side)
    hurt = -1
    aiming = false
    hit = undefined
  }
  function counter() {
    const offensive = [0, 1, 2, 3, 4, 5, 6, 11, 12, 13].filter(index => !used[side].has(index))
    weapon = offensive[Math.floor(random() * offensive.length)]
    const t = 1.36 + random() * .4
    vx = (fighters[0].x - origin().x + random() * 130 - 65) / t - wind * t / 2
    vy = (fighters[0].y - origin().y) / t - gravity * t / 2
    const icon = weapons[weapon].icon
    if (icon === 7 || icon === 20 || icon === 10) {
      vx *= 1.45
      vy = icon === 10 ? -15 : -22
    }
    launch()
  }

  function damage(index: number, amount: number) {
    const fighter = fighters[index]
    fighter.hp = Math.max(0, Math.min(100, fighter.hp - amount))
    if (amount > 0) hurt = index
    if (!fighter.hp) {
      winner = 1 - index
      finished = true
      victory = .7
    }
  }

  function impact(point?: Point) {
    hit = point
    shot = undefined
    waiting = .9
  }

  function explode(point: Point, icon: number) {
    fighters.forEach((fighter, i) => {
      const distance = Math.hypot(point.x - fighter.x, point.y - fighter.y)
      const amount = blastDamage(distance)
      if (amount) damage(i, icon === 17 ? -amount : amount)
    })
    impact(point)
  }

  function tick(dt: number) {
    if (waiting > 0) {
      waiting -= dt
      if (waiting <= 0) {
        hit = undefined
        side = 1 - side
        weapon = 0
        if (side !== seat && remoteX !== undefined) {
          walkTo(fighters, side, remoteX)
          remoteX = undefined
        }
        wind = Math.round(random() * 50 - 25)
        if (!peer && side) counter()
        if (peer && pending && side !== seat) {
          weapon = pending.weapon
          aim(pending.x,pending.y)
          pending = undefined
          launch()
        }
      }
    }
    walking = 0
    if (!shot) {
      if (side === seat && waiting <= 0 && !aiming && keys) {
        const right = keys.has('ArrowRight') || keys.has('KeyD')
        const left = keys.has('ArrowLeft') || keys.has('KeyA')
        if (right !== left) {
          walking = right ? 1 : -1
          walkTo(fighters, side, origin().x + walking * 90 * dt)
          moved = true
        }
      }
      return
    }
    time += dt
    // release on frame 18 of the throw, starting at the held pose.
    if (time < 10 / 30) return
    const { icon } = shot
    if (icon === 13) {
      shieldStart[side] = clock
      origin().shield = 4
      origin().radius = shieldRadius
      impact()
      return
    }
    const event = advance(shot, wind, fields)
    const victim = 1 - shot.owner
    const target = fighters[victim]
    const d = Math.hypot(shot.x - target.x, shot.y - target.y)
    if (target.shield && d < target.radius) {
      target.shield--
      contacts.push({side:victim, start:clock, popped:!target.shield,
        angle:Math.atan2(shot.y - target.y, shot.x - target.x)})
      shot.owner = victim
      shot.vx *= -1
      shot.vy *= -1
      shot.dx *= -1
      shot.dy *= -1
      shot.contact = false
      return
    }
    if (event === 'expired') {
      impact()
      return
    }
    if (icon === 15 || icon === 16) {
      const { x, y } = shot
      const index = fields.findIndex(field => Math.hypot(field.x - x, field.y - y) < 16)
      if (index >= 0) {
        fields.splice(index, 1)
        explode(shot, icon)
      } else if (event === 'field') {
        fields.push({ x, y, icon })
        impact()
      } else if (event === 'ground') impact()
      return
    }
    if (icon === 4 || icon === 17 || icon === 28) {
      if (event === 'ground' || d < 23) explode(shot, icon)
      return
    }
    if (icon === 10 && shot.age > .15 && Math.hypot(shot.x - origin().x, shot.y - origin().y) < 23) {
      used[side].delete(weapon)
      impact()
      return
    }
    if (d < 23 && !shot.contact) {
      damage(victim, weapons[weapon].damage)
      shot.contact = true
      if (icon !== 10 || finished) {
        impact(shot)
        return
      }
    }
    if (event === 'ground') impact()
  }
  function text(value: string, x: number, y: number, size = 13, colour = '#321d12') {
    ctx.fillStyle = colour
    ctx.font = 'bold ' + size + 'px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(gameText(value), x, y)
  }
  return {
    help: arabic ? 'تحرّك بالأسهم، ثم صوّب واضغط للرمي.' : (peer ? (seat ? 'you are huhu. ' : 'you are yeknom. ') : '') + 'move with A/D or the arrow keys. select a weapon, then aim and click to throw.',
    down(x,y) {
      if (y > 376 && x >= 563 && x < 596) {
        ctx.canvas.closest('.player')?.dispatchEvent(new Event('leave'))
        return
      }
      if (finished || side !== seat || shot || waiting > 0) return
      if (y > 360) {
        const index = slotAt(x)
        if (weapons[index] && !used[side].has(index)) weapon = index
      } else { aiming = true; aim(x,y) }
    },
    move(x,y) {
      hover = y > 368 ? slotAt(x) : -1
      cursor = y < 360 ? {x,y} : undefined
      if (aiming) aim(x,y)
    },
    up(x,y) {
      if (!aiming) return
      x = Math.round(Math.max(0,Math.min(640,x)))
      y = Math.round(Math.max(0,Math.min(420,y)))
      if (moved) {
        walkTo(fighters, side, Math.round(origin().x))
        peer?.send(origin().x, 355, false)
      }
      aim(x,y)
      launch()
      peer?.send(slotX(weapon),390,false)
      peer?.send(x,y,true)
    },
    receive(x,y,up) {
      if (!peer || finished || pending) return
      // a faster peer can finish our throw before its animation finishes here
      const busy = !!shot || waiting > 0
      if ((side === seat) !== busy) return
      if (!up) {
        if (y === 355) {
          if (busy) remoteX = x
          else walkTo(fighters, side, x)
        }
        if (y > 360 && weapons[slotAt(x)]) remoteWeapon = slotAt(x)
      } else if (busy) {
        pending={x,y,weapon:remoteWeapon}
      } else {
        weapon=remoteWeapon
        aim(x,y)
        launch()
      }
    },
    draw(dt) {
      if (victory > 0) {
        victory -= dt
        if (victory <= 0) end(100 - fighters[1-seat].hp + fighters[seat].hp, winner === seat)
      }
      clock += dt
      elapsed += dt
      while (elapsed >= step && !finished) {
        tick(step)
        elapsed -= step
      }
      const targeting = aiming || !!cursor && !finished && side === seat && !shot && waiting <= 0 && !walking
      if (targeting && cursor && !aiming) aim(cursor.x, cursor.y)
      image('field', 320, 193, 640, 386)
      if (shot && shot.age > 0 && shot.icon === 4 && clock - (smoke.at(-1)?.start ?? -1) >= .04) {
        smoke.push({x:shot.x, y:shot.y, start:clock, clip:Math.floor(clock*25)%3})
      }
      while (smoke.length && clock - smoke[0].start > 16/30) smoke.shift()
      for (const puff of smoke) {
        const frame = Math.floor((clock - puff.start)*30)
        if (frame < (puff.clip ? 14 : 16)) image('smoke' + ([0,16,30][puff.clip]+frame), puff.x, puff.y-8, 41, 32)
      }
      text((peer && side === seat ? 'Your turn · ' : '') + (side ? 'Huhu' : 'Yeknom'), 321, 73, 12)
      text('Wind ' + wind, 321, 85, 10)
      fighters.forEach((fighter, i) => {
        const sign = i ? 455 : 202
        ctx.fillStyle = '#dcb478'
        ctx.fillRect(sign - 13, 118, 27, 14)
        text(String(fighter.hp), sign, 129)
        ctx.save()
        ctx.translate(fighter.x, fighter.y + 34)
        if (i === side && (aiming || shot || walking) ? (walking || vx) < 0 : i === 1) ctx.scale(-1, 1)
        ctx.beginPath()
        ctx.ellipse(0, 0, 19, 5, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#18100c55'
        ctx.fill()
        if (finished && i === winner) {
          image('win' + i + '-' + Math.min(14, Math.floor((.7 - victory) * 21)), 0, -34, 40, 70)
        } else if (i === side && (aiming || shot && time < .6)) {
          const frame = aiming ? 6 : 7 + Math.floor(time * 30)
          image('throw' + i + '-' + frame, 0, -34, 50, 70)
        } else if (walking && i === side) {
          image('walk' + i + '-' + Math.floor(clock * 30) % 23, 0, -34, 40, 74)
        } else if (i === hurt && hit) {
          image('hurt' + i + '-' + Math.min(19, Math.floor((.9 - waiting) * 23)), 0, -34, 38, 70)
        } else {
          const frame = Math.floor(clock * 13 + i * 5) % 13
          image('idle' + i + '-' + frame, 0, -34, 39, 70)
        }
        ctx.restore()
        const preview = targeting && i === side && weapons[weapon].icon === 13
        if (fighter.shield || preview) {
          const radius = preview ? shieldRadius : fighter.radius
          const frame = Math.min(18, Math.floor((clock - shieldStart[i])*30))
          if (preview) image('shieldPreview', fighter.x, fighter.y, radius*2, radius*2)
          else image('shield' + (i*19 + frame), fighter.x, fighter.y, radius*150/53, radius*116/53)
          if (!preview) text(String(fighter.shield), fighter.x, fighter.y - radius + 13)
        }
      })
      while (contacts.length && clock - contacts[0].start >= .5) contacts.shift()
      for (const effect of contacts) {
        const {x,y,radius} = fighters[effect.side]
        const frame = effect.side*15 + Math.floor((clock-effect.start)*30)
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(effect.angle)
        if (effect.popped) image('pop' + frame, 0, 0, radius*170/53, radius*130/53)
        else image('shock' + frame, 0, 0, radius*108/53, radius*154/53)
        ctx.restore()
      }
      for (const field of fields) image('flight' + field.icon, field.x, field.y, 35, 35)
      if (targeting && weapons[weapon].icon !== 13) {
        ctx.save()
        ctx.translate(origin().x, origin().y - 3.5)
        ctx.rotate(Math.atan2(vy, vx) + Math.PI / 2)
        const length = Math.min(85, Math.hypot(vx, vy) / 7)
        image('aimBase', 0, -30, 57, 20)
        image('aimHead', 0, -24 - length / 2, length*24/85, length)
        ctx.restore()
      }
      if (shot && shot.age > 0) {
        ctx.save()
        ctx.translate(shot.x, shot.y)
        if (shot.icon === 7 || shot.icon === 20) ctx.rotate(Math.atan2(shot.vy, shot.vx) + Math.PI/2)
        else ctx.rotate(shot.age * (side ? -1 : 1) * (shot.icon === 10 ? 29 : 10))
        image('flight' + shot.icon, 0, 0, 38, 38)
        ctx.restore()
      }
      if (hit && [4, 17, 28, 15, 16].includes(weapons[weapon].icon)) {
        const frame = Math.floor((finished ? .7 - victory : .9 - waiting) * 20)
        const size = 260
        if (frame >= 0 && frame < 12) image('blast' + frame, hit.x, hit.y - size * .12, size, size)
      }
      image('toolbar', 320, 384, 640, 72)
      image('close', 580, 393, 23, 23)
      const selected = weapons[hover] ?? weapons[weapon]
      text(selected.name, 320, 373, 11, '#fff4da')
      weapons.forEach((w,i) => {
        if (weapon === i) {
          ctx.fillStyle = '#fff6ae'
          ctx.fillRect(slotX(i) - 16, 378, 32, 32)
        }
        const size = hover === i ? 34 : 28
        ctx.save()
        if (used[side].has(i)) ctx.globalAlpha = .32
        image('weapon' + w.icon, slotX(i), 394, size, size)
        ctx.restore()
      })
    },
  }
}
