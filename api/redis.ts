import { EventEmitter } from 'events'
import Redis from 'ioredis'

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'
const FALLBACK_MODE = process.env.REDIS_FALLBACK === 'true'

const memEmitter = new EventEmitter()
const memStore = new Map<string, Record<string, string>>()
let memConnected = false

let _redisPublisher: Redis | null = null
let _redisSubscriber: Redis | null = null
let redisReady = false

const CHANNELS = {
  cranePosition: 'asrs:crane:position',
  slotStatus: 'asrs:slot:status',
  alarm: 'asrs:alarm',
}

if (!FALLBACK_MODE) {
  _redisPublisher = new Redis(REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null })
  _redisSubscriber = new Redis(REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null })

  _redisPublisher.on('connect', () => { redisReady = true; console.log('[Redis] Publisher connected') })
  _redisPublisher.on('error', (err) => { console.error('[Redis] Publisher error:', err.message) })

  _redisSubscriber.on('connect', () => { console.log('[Redis] Subscriber connected') })
  _redisSubscriber.on('error', (err) => { console.error('[Redis] Subscriber error:', err.message) })

  _redisPublisher.connect().catch(() => {
    console.log('[Redis] Connection failed, falling back to in-memory mode')
    memConnected = true
  })
  _redisSubscriber.connect().catch(() => {})
} else {
  memConnected = true
  console.log('[Redis] Running in fallback (in-memory) mode')
}

export const redisPublisher = _redisPublisher!
export const redisSubscriber = _redisSubscriber!

export async function publish(channel: string, data: string) {
  if (redisReady && _redisPublisher) {
    try {
      await _redisPublisher.publish(channel, data)
    } catch {
      memEmitter.emit(channel, data)
    }
  } else {
    memEmitter.emit(channel, data)
  }
}

export async function hset(key: string, data: Record<string, string>) {
  if (redisReady && _redisPublisher) {
    try {
      await _redisPublisher.hset(key, data)
    } catch {
      memStore.set(key, data)
    }
  } else {
    memStore.set(key, data)
  }
}

export async function subscribeAll(onMessage: (channel: string, data: string) => void) {
  const channels = Object.values(CHANNELS)

  if (redisReady && _redisSubscriber) {
    try {
      await _redisSubscriber.subscribe(...channels)
      _redisSubscriber.on('message', (channel, data) => {
        onMessage(channel, data)
      })
      console.log(`[Redis] Subscribed to: ${channels.join(', ')}`)
      return
    } catch {}
  }

  for (const ch of channels) {
    memEmitter.on(ch, (data: string) => {
      onMessage(ch, data)
    })
  }
  console.log(`[Memory] Subscribed to: ${channels.join(', ')}`)
  memConnected = true
}

export async function getSnapshot() {
  const cranes: Array<{
    type: 'crane_position'
    craneId: string
    x: number
    y: number
    z: number
    speed: number
    taskStatus: string
    timestamp: number
  }> = []
  const slots: Array<{
    type: 'slot_status'
    slotId: string
    status: string
    timestamp: number
  }> = []

  if (redisReady && _redisPublisher) {
    try {
      const craneKeys = await _redisPublisher.keys('asrs:crane:*')
      const slotKeys = await _redisPublisher.keys('asrs:slot:*')

      for (const key of craneKeys) {
        const data = await _redisPublisher.hgetall(key)
        cranes.push({
          type: 'crane_position',
          craneId: data.craneId || key.split(':').pop() || '',
          x: parseFloat(data.x) || 0,
          y: parseFloat(data.y) || 0,
          z: parseFloat(data.z) || 0,
          speed: parseFloat(data.speed) || 0,
          taskStatus: data.taskStatus || 'IDLE',
          timestamp: parseInt(data.timestamp) || Date.now(),
        })
      }

      for (const key of slotKeys) {
        const data = await _redisPublisher.hgetall(key)
        slots.push({
          type: 'slot_status',
          slotId: data.slotId || key.split(':').pop() || '',
          status: data.status || 'EMPTY',
          timestamp: parseInt(data.timestamp) || Date.now(),
        })
      }

      return { cranes, slots }
    } catch {}
  }

  for (const [key, data] of memStore.entries()) {
    if (key.startsWith('asrs:crane:')) {
      cranes.push({
        type: 'crane_position',
        craneId: data.craneId || key.split(':').pop() || '',
        x: parseFloat(data.x) || 0,
        y: parseFloat(data.y) || 0,
        z: parseFloat(data.z) || 0,
        speed: parseFloat(data.speed) || 0,
        taskStatus: data.taskStatus || 'IDLE',
        timestamp: parseInt(data.timestamp) || Date.now(),
      })
    } else if (key.startsWith('asrs:slot:')) {
      slots.push({
        type: 'slot_status',
        slotId: data.slotId || key.split(':').pop() || '',
        status: data.status || 'EMPTY',
        timestamp: parseInt(data.timestamp) || Date.now(),
      })
    }
  }

  return { cranes, slots }
}

export { CHANNELS }
