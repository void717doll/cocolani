import { speak } from './speech'
import { logChat } from './panels'
import { Container, Text, type Texture } from 'pixi.js'
import { createAvatar } from './avatar'
import { account, bind, state } from './state'

type Guest = Awaited<ReturnType<typeof createAvatar>>
type Update = {
  name?: string
  id: number
  room: string
  left?: boolean
  x: number
  y: number
  facing: number
  frame: number
  equipped: typeof state.equipped
  look: string
  face: string
  mask: string
  limbs: string
  say?: string
}

export function connectGuests(actor: Container, bubble: Texture, render: () => void, social: (data: import('./social').Packet) => void) {
  const layer = new Container()
  let room = ''
  let facing = 0
  let frame = 0
  const guests = new Map<number, Promise<Guest>>()
  let socket: WebSocket | undefined

  function remove(id: number) {
    guests.get(id)?.then(guest => {
      guest.actor.destroy({ children: true })
      render()
    })
    guests.delete(id)
  }

  async function receive(event: MessageEvent) {
    const packet = JSON.parse(event.data)
    if (packet.type) return social(packet)
    const update: Update = packet
    const { id } = update
    if (update.left) return remove(id)
    if (update.room !== room) return
    let pending = guests.get(id)
    if (!pending) {
      pending = createAvatar()
      guests.set(id, pending)
    }
    const guest = await pending
    if (guests.get(id) !== pending) return
    if (!guest.actor.parent) layer.addChild(guest.actor)
    guest.actor.position.set(update.x, update.y)
    guest.dress(update.equipped, update.look, update.mask, update.limbs, update.face)
    guest.pose(update.facing, update.frame)
    if (update.name && !guest.actor.getChildByLabel('name')) {
      const name = new Text({ text: update.name, style: {fontSize: 13, fill: 'white', stroke: {color: 'black', width: 3}} })
      name.label = 'name'
      name.anchor.set(.5, 0)
      guest.actor.addChild(name)
    }
    if (update.say) {
      logChat(update.name ?? 'Guest', update.say)
      speak(guest.actor, bubble, update.say, render)
    }
    render()
  }

  function send(say?: string) {
    if (!room || socket?.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify({
      room, x: actor.x, y: actor.y, facing, frame, say,
      look: state.look, face: state.face, mask: state.mask, limbs: state.limbs, equipped: state.equipped,
    }))
  }

  if (location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    socket = new WebSocket('ws://' + location.host + '/island')
    socket.onopen = () => { bind(socket); send() }
    socket.onmessage = receive
    socket.onclose = event => {
      if (location.pathname.startsWith('/game')) {
        if (event.code === 4001) return location.replace('/login')
        document.querySelector('main')!.hidden = true
        const retry = document.createElement('a')
        retry.href = '/game'
        retry.style.color = 'white'
        retry.textContent = event.code === 4002 ? 'Game opened in another tab. Resume here.' : 'Connection lost. Reconnect.'
        document.querySelectorAll('dialog').forEach(dialog => dialog.close())
        document.body.append(retry)
      }
      bind()
      if (account) social({type: 'profile', account: null})
      for (const id of guests.keys()) remove(id)
    }
  }
  function publish(id: string, direction: number, pose: number) {
    if (room !== id) {
      for (const key of guests.keys()) remove(key)
      room = id
    }
    facing = direction
    frame = pose
    send()
  }
  return { layer, publish, send }
}
