import { gameText } from './language.ts'
import { gameRandom } from './arcadeTypes.ts'
import type { Arcade, Game } from './arcadeTypes'

export function battle({ ctx, image, end, peer }: Arcade): Game {
  const fighters = [
    { x: 75, y: 260, hp: 100, icon: 'avatar1M' },
    { x: 562, y: 279, hp: 100, icon: 'avatar2F' },
  ]
  const weapons = [
    { name: 'Rock', icon: 'obj10', damage: 35, radius: 42, gravity: 390 },
    { name: 'Cherry bomb', icon: 'obj2001', damage: 24, radius: 92, gravity: 440 },
    { name: 'Coconut', icon: 'obj711', damage: 50, radius: 29, gravity: 360 },
    { name: 'Disc', icon: 'obj2003', damage: 32, radius: 40, gravity: 270 },
  ]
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
    if (d < radius) target.hp = Math.max(0, target.hp - damage)
    if (!target.hp) {
      finished = true
      end(100 - fighters[1-seat].hp + fighters[seat].hp, side === seat)
    }
    waiting = .9
  }
  function text(value: string, x: number, y: number) {
    ctx.fillStyle = '#fff4ce'
    ctx.font = 'bold 15px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(gameText(value), x, y)
  }
  return {
    help: (peer ? (seat ? 'you are huhu. ' : 'you are yeknom. ') : '') + 'drag up toward your opponent and release to throw. choose a weapon below.',
    down(x,y) {
      if (finished || side !== seat || flying || waiting > 0) return
      if (y > 360) weapon = Math.min(3, Math.max(0, Math.floor(x / 160)))
      else { aiming = true; aim(x,y) }
    },
    move(x,y) {
      if (aiming) aim(x,y)
    },
    up(x,y) {
      if (!aiming) return
      x = Math.round(Math.max(0,Math.min(640,x)))
      y = Math.round(Math.max(0,Math.min(420,y)))
      aim(x,y)
      launch()
      peer?.send(weapon*160+80,390,false)
      peer?.send(x,y,true)
    },
    receive(x,y,up) {
      if (!peer || finished || pending) return
      // a faster peer can finish our throw before its animation finishes here
      const busy = flying || waiting>0
      if ((side === seat) !== busy) return
      if (!up) {
        if (y>360) remoteWeapon=Math.min(3,Math.max(0,Math.floor(x/160)))
      } else if (busy) {
        pending={x,y,weapon:remoteWeapon}
      } else {
        weapon=remoteWeapon
        aim(x,y)
        launch()
      }
    },
    draw(dt) {
      elapsed+=dt
      while(elapsed>=1/120 && !finished){
        tick(1/120)
        elapsed-=1/120
      }
      ctx.fillStyle = '#265967'
      ctx.fillRect(0, 0, 640, 360)
      ctx.fillStyle = '#377f88'
      ctx.fillRect(0, 348, 640, 12)
      text((peer && side===seat ? 'Your turn · ' : '') + (side ? 'Huhu' : 'Yeknom') + '   ·   Wind ' + wind, 320, 25)
      fighters.forEach((fighter, i) => {
        ctx.fillStyle = '#50342b'
        ctx.fillRect(i ? 492 : 0, fighter.y+30, 148, 80)
        ctx.fillStyle = '#9db853'
        ctx.fillRect(i ? 492 : 0, fighter.y+30, 148, 10)
        image(fighter.icon, fighter.x, fighter.y, 44, 74)
        text(fighter.hp + ' hp', fighter.x, fighter.y - 45)
      })
      if (aiming) {
        ctx.fillStyle = '#ffe6ac'
        for (let i = 1; i < 13; i++) {
          const p = flight(i * .07)
          ctx.fillRect(p.x-2, p.y-2, 4, 4)
        }
      }
      if (flying) {
        const p = flight(time)
        image(weapons[weapon].icon, p.x, p.y, 24, 24)
      }
      if (hit) {
        ctx.fillStyle = '#ffbc4588'
        ctx.beginPath()
        ctx.arc(hit.x,hit.y,weapons[weapon].radius,0,Math.PI*2)
        ctx.fill()
      }
      weapons.forEach((w,i) => {
        ctx.fillStyle = weapon === i ? '#966235' : '#1a3039'
        ctx.fillRect(160*i,360,159,60)
        image(w.icon, 24 + i*160, 391, 29, 29)
        text(w.name, 95 + i*160, 396)
      })
    },
  }
}
