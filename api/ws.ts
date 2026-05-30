import { WebSocketServer, WebSocket } from 'ws'
import type { Server } from 'http'
import { subscribeAll, CHANNELS } from './redis.js'

const clients = new Set<WebSocket>()

export function initWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', (ws) => {
    clients.add(ws)
    console.log(`[WS] Client connected. Total: ${clients.size}`)

    ws.on('close', () => {
      clients.delete(ws)
      console.log(`[WS] Client disconnected. Total: ${clients.size}`)
    })

    ws.on('error', (err) => {
      console.error('[WS] Client error:', err.message)
      clients.delete(ws)
    })
  })

  subscribeAll((channel, data) => {
    const message = JSON.stringify({ channel, data: JSON.parse(data) })
    broadcast(message)
  })

  console.log('[WS] WebSocket server initialized on /ws')
}

function broadcast(message: string) {
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message)
    }
  }
}

export function sendToClient(ws: WebSocket, message: string) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(message)
  }
}

export { clients }
