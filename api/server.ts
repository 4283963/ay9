import app from './app.js'
import { initWebSocket } from './ws.js'
import { initSimulator } from './simulator.js'
import { redisPublisher, redisSubscriber } from './redis.js'

const PORT = process.env.PORT || 3001

const server = app.listen(PORT, () => {
  console.log(`[Server] Ready on port ${PORT}`)
})

initWebSocket(server)

setTimeout(async () => {
  try {
    await initSimulator()
  } catch (err) {
    console.error('[Simulator] Failed to start:', (err as Error).message)
  }
}, 1500)

const shutdown = () => {
  console.log('Shutting down...')
  try { redisPublisher?.disconnect() } catch {}
  try { redisSubscriber?.disconnect() } catch {}
  server.close(() => {
    process.exit(0)
  })
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

export default app
