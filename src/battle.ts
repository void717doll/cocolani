import { arabic, gameText } from './language.ts'
import { gameRandom } from './arcadeTypes.ts'
import type { Arcade, Game } from './arcadeTypes'

export function battle({ ctx, image, end, peer }: Arcade): Game {
  const fighters = [
    { x: 75, y: 260, hp: 100 },
    { x: 562, y: 279, hp: 100 },
  ]
  const weapons = [
    { name: 'Rock', icon: 0, damage: 35, radius: 42, gravity: 390 },
    { name: 'Coconut', icon: 1, damage: 50, radius: 29, gravity: 360 },
    { name: 'Coconut II', icon: 2, damage: 40, radius: 43, gravity: 370 },
    { name: 'Coconut III', icon: 3, damage: 33, radius: 55, gravity: 380 },
    { name: 'Disc', icon: 7, damage: 32, radius: 40, gravity: 270 },
    { name: 'Cherry bomb', icon: 4, damage: 24, radius: 92, gravity: 440 },
    { name: arabic ? 'بومرانغ' : 'Boomerang', icon: 10, damage: 35, radius: 40, gravity: 320 },
    { name: arabic ? 'فقاعة' : 'Bubble', icon: 13, damage: 19, radius: 80, gravity: 230 },
    { name: arabic ? 'جاذب' : 'Attractor', icon: 15, damage: 22, radius: 66, gravity: 310 },
    { name: arabic ? 'طارد' : 'Repulsor', icon: 16, damage: 28, radius: 60, gravity: 410 },
    { name: arabic ? 'صحة' : 'Health', icon: 17, damage: 0, radius: 46, gravity: 400 },
    { name: arabic ? 'رمح' : 'Spear', icon: 20, damage: 55, radius: 24, gravity: 340 },
    { name: arabic ? 'خنجر' : 'Stiletto', icon: 23, damage: 40, radius: 34, gravity: 350 },
    { name: arabic ? 'بيضة' : 'Egg', icon: 28, damage: 25, radius: 58, gravity: 385 },
  ]
  const slotX = (index: number) => 62 + index * 37
  function slotAt(x: number) {
    return Math.round((x - slotX(0)) / 37)
  }
  let clock = 0
  let hover = -1
  let hurt = false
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
  let vx = 0
  let vy = 0
  let time = 0
  let flying = false
  let waiting = 0
  let wind = 0
  let hit: {x: number, y: number} | undefined
  const origin = () => fighters[side]
  function flight(t: number) {
    return {
      x: origin().x + vx * t + wind * t * t / 2,
      y: origin().y + vy * t + weapons[weapon].gravity * t * t / 2,
    }
  }
  function aim(x: number, y: number) {
    const direction = side ? -1 : 1
    vx = direction * Math.min(520, Math.max(50, direction * (x - origin().x) * 1.35))
    vy = Math.max(-430, Math.min(0, (y - origin().y) * 1.85))
  }
  function launch() {
    time = 0
    flying = true
    aiming = false
    hit = undefined
  }
  function counter() {
    weapon = Math.floor(Math.random() * weapons.length)
    const t = 1.36 + Math.random() * .4
    vx = (fighters[0].x - origin().x + Math.random() * 130 - 65) / t - wind * t / 2
    vy = (fighters[0].y - origin().y) / t - weapons[weapon].gravity * t / 2
    launch()
  }
  function tick(dt: number) {
    if (waiting > 0) {
      waiting -= dt
      if (waiting <= 0) {
        hit = undefined
        side = 1 - side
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
    if (!flying) return
    time += dt
    const point = flight(time)
    const target = fighters[1 - side]
    const d = Math.hypot(point.x - target.x, point.y - target.y)
    const ground = point.x < 148 ? 295 : point.x > 492 ? 314 : 348
    if (d > 23 && point.y < ground && point.x > 0 && point.x < 640) return
    flying = false
    hit = point
    const { radius, damage } = weapons[weapon]
    hurt = d < radius && damage > 0
    if (hurt) target.hp = Math.max(0, target.hp - damage)
    if (!damage && d < radius) origin().hp = Math.min(100, origin().hp + 20)
    if (!target.hp) {
      finished = true
      victory = .7
    }
    waiting = .9
  }
  function text(value: string, x: number, y: number, size = 13, colour = '#321d12') {
    ctx.fillStyle = colour
    ctx.font = 'bold ' + size + 'px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(gameText(value), x, y)
  }
  return {
    help: (peer ? (seat ? 'you are huhu. ' : 'you are yeknom. ') : '') + 'drag up toward your opponent and release to throw. choose a weapon below.',
    down(x,y) {
      if (y > 376 && x >= 563 && x < 596) {
        ctx.canvas.closest('dialog')?.close()
        return
      }
      if (finished || side !== seat || flying || waiting > 0) return
      if (y > 360) {
        const index = slotAt(x)
        if (weapons[index]) weapon = index
      } else { aiming = true; aim(x,y) }
    },
    move(x,y) {
      hover = y > 368 ? slotAt(x) : -1
      if (aiming) aim(x,y)
    },
    up(x,y) {
      if (!aiming) return
      x = Math.round(Math.max(0,Math.min(640,x)))
      y = Math.round(Math.max(0,Math.min(420,y)))
      aim(x,y)
      launch()
      peer?.send(slotX(weapon),390,false)
      peer?.send(x,y,true)
    },
    receive(x,y,up) {
      if (!peer || finished || pending) return
      // a faster peer can finish our throw before its animation finishes here
      const busy = flying || waiting>0
      if ((side === seat) !== busy) return
      if (!up) {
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
        if (victory <= 0) end(100 - fighters[1-seat].hp + fighters[seat].hp, side === seat)
      }
      clock += dt
      elapsed+=dt
      while(elapsed>=1/120 && !finished){
        tick(1/120)
        elapsed-=1/120
      }
      image('field', 320, 193, 640, 386)
      text((peer && side === seat ? 'Your turn · ' : '') + (side ? 'Huhu' : 'Yeknom'), 321, 73, 12)
      text('Wind ' + wind, 321, 85, 10)
      fighters.forEach((fighter, i) => {
        const sign = i ? 455 : 202
        ctx.fillStyle = '#dcb478'
        ctx.fillRect(sign - 13, 118, 27, 14)
        text(String(fighter.hp), sign, 129)
        ctx.save()
        ctx.translate(fighter.x, fighter.y + 34)
        if (i) ctx.scale(-1, 1)
        ctx.beginPath()
        ctx.ellipse(0, 0, 19, 5, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#18100c55'
        ctx.fill()
        if (finished && i === side) {
          image('win' + i + '-' + Math.min(14, Math.floor((.7 - victory) * 21)), 0, -34, 40, 70)
        } else if (i === side && (aiming || flying && time < .45)) {
          const frame = aiming ? 6 : 7 + Math.floor(time * 40)
          image('throw' + i + '-' + frame, 0, -34, 50, 70)
        } else if (i !== side && hit && hurt) {
          image('hurt' + i + '-' + Math.min(19, Math.floor((.9 - waiting) * 23)), 0, -34, 38, 70)
        } else {
          const frame = Math.floor(clock * 13 + i * 5) % 13
          image('idle' + i + '-' + frame, 0, -34, 39, 70)
        }
        ctx.restore()
      })
      if (aiming) {
        ctx.save()
        ctx.translate(origin().x, origin().y)
        ctx.rotate(Math.atan2(vy, vx) + Math.PI / 2)
        const length = Math.min(85, Math.hypot(vx, vy) / 7)
        image('aim', 0, -24 - length / 2, 53, length)
        ctx.restore()
        ctx.fillStyle = '#fff7ce'
        for (let i = 1; i < 13; i++) {
          const p = flight(i * .07)
          ctx.beginPath()
          ctx.arc(p.x, p.y, 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (flying) {
        const p = flight(time)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(time * (side ? -7 : 7))
        image('missile' + weapons[weapon].icon, 0, 0, 35, 35)
        ctx.restore()
      }
      if (hit) {
        const frame = Math.floor((finished ? .7 - victory : .9 - waiting) * 20)
        const size = weapons[weapon].radius * 3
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
        image('weapon' + w.icon, slotX(i), 394, size, size)
      })
    },
  }
}
