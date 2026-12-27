import type { PreviewServer, ViteDevServer } from 'vite'
import { WebSocket, WebSocketServer } from 'ws'
import rooms from './src/rooms.json'
import { items } from './src/items'

const slots = new Map(items.map(item => [item.id, item.slot]))

function parse(text: string) {
  const data = JSON.parse(text)
  if (!data || typeof data !== 'object') return
  const { room, x, y, facing, frame, look, equipped, say } = data
  if (typeof room !== 'string' || !Object.hasOwn(rooms, room)) return
  if (![x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 4096)) return
  if (!Number.isInteger(facing) || facing < 0 || facing > 8) return
  if (!Number.isInteger(frame) || frame < 0 || frame > (facing === 8 ? 11 : 10)) return
  if (!['1M', '1F', '2M', '2F'].includes(look)) return
  if (!equipped || typeof equipped !== 'object' || Array.isArray(equipped)) return
  if (say !== undefined && (typeof say !== 'string' || say.length > 72)) return
  const outfit: Record<string, string> = {}
  for (const slot of ['hat', 'hair', 'hand']) {
    const item = equipped[slot]
    if (item === undefined) continue
    if (slots.get(item) !== slot) return
    outfit[slot] = item
  }
  return { room, x, y, facing, frame, look, equipped: outfit, say: say?.trim() }
}

type Snapshot = Omit<NonNullable<ReturnType<typeof parse>>, 'say'> & { id: number }

export function island(server: ViteDevServer | PreviewServer) {
  const http = server.httpServer
  if (!http) return
  const relay = new WebSocketServer({ noServer: true, maxPayload: 1024 })
  const guests = new Map<WebSocket, Snapshot>()
  let nextId = 1

  http.on('upgrade', (req, socket, head) => {
    if (req.url !== '/island') return
    const { host, origin } = req.headers
    if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) ||
        origin !== 'http://' + host || relay.clients.size >= 64) {
      socket.destroy()
      return
    }
    relay.handleUpgrade(req, socket, head, client => {
      const id = nextId++
      let windowStart = Date.now()
      let messages = 0
      let lastChat = 0

      function send(peer: WebSocket, packet: object) {
        if (peer.readyState === WebSocket.OPEN && peer.bufferedAmount < 65536) {
          peer.send(JSON.stringify(packet))
        }
      }

      function leave() {
        const previous = guests.get(client)
        guests.delete(client)
        if (!previous) return
        for (const [peer, guest] of guests) {
          if (guest.room === previous.room) send(peer, { id, left: true })
        }
      }

      client.on('close', leave)
      client.on('error', () => client.terminate())
      client.on('message', (raw, binary) => {
        const now = Date.now()
        if (now - windowStart >= 1000) {
          windowStart = now
          messages = 0
        }
        if (binary || ++messages > 40) return client.close(1008)
        let packet
        try {
          packet = parse(raw.toString())
        } catch {
          return client.close(1007)
        }
        if (!packet) return
        const { say, ...state } = packet
        const joining = guests.get(client)?.room !== state.room
        if (joining) leave()
        if (/^home_.*_interior$/.test(state.room)) return
        const snapshot = { ...state, id }
        const chat = say && now - lastChat >= 750
        if (chat) lastChat = now
        for (const [peer, guest] of guests) {
          if (peer === client || guest.room !== state.room) continue
          if (joining) send(client, guest)
          send(peer, chat ? { ...snapshot, say } : snapshot)
        }
        guests.set(client, snapshot)
      })
    })
  })
}
