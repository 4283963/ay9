import { publish, hset, CHANNELS } from './redis.js'

const ROWS = 4
const COLUMNS = 10
const LAYERS = 5
const CRANE_COUNT = 2

const CRANE_IDS = Array.from({ length: CRANE_COUNT }, (_, i) => `CRANE-0${i + 1}`)

interface CraneState {
  craneId: string
  x: number
  y: number
  z: number
  targetX: number
  targetY: number
  targetZ: number
  speed: number
  taskStatus: 'IDLE' | 'MOVING' | 'LOADING' | 'UNLOADING' | 'ERROR'
}

const SLOT_STATUSES: Array<'EMPTY' | 'OCCUPIED' | 'RESERVED' | 'ERROR'> = ['EMPTY', 'OCCUPIED', 'RESERVED', 'ERROR']
const CRANE_STATUSES: Array<CraneState['taskStatus']> = ['IDLE', 'MOVING', 'LOADING', 'UNLOADING']

const cranes: CraneState[] = CRANE_IDS.map((id, i) => ({
  craneId: id,
  x: 0,
  y: 0,
  z: i * (ROWS * COLUMNS * 2),
  targetX: 0,
  targetY: 0,
  targetZ: 0,
  speed: 0,
  taskStatus: 'IDLE',
}))

const MAX_X = LAYERS * 2
const MAX_Y = COLUMNS * 2
const MAX_Z = ROWS * COLUMNS * 2 * CRANE_COUNT

function randomTarget(crane: CraneState) {
  crane.targetX = Math.round(Math.random() * MAX_X * 10) / 10
  crane.targetY = Math.round(Math.random() * MAX_Y * 10) / 10
  crane.targetZ = Math.round(Math.random() * MAX_Z * 10) / 10
  crane.taskStatus = 'MOVING'
}

function lerp(current: number, target: number, factor: number): number {
  const diff = target - current
  if (Math.abs(diff) < 0.05) return target
  return current + diff * factor
}

async function publishCranePosition(crane: CraneState) {
  const message = JSON.stringify({
    type: 'crane_position',
    craneId: crane.craneId,
    x: Math.round(crane.x * 100) / 100,
    y: Math.round(crane.y * 100) / 100,
    z: Math.round(crane.z * 100) / 100,
    speed: crane.speed,
    taskStatus: crane.taskStatus,
    timestamp: Date.now(),
  })

  await publish(CHANNELS.cranePosition, message)
  await hset(`asrs:crane:${crane.craneId}`, {
    craneId: crane.craneId,
    x: crane.x.toFixed(2),
    y: crane.y.toFixed(2),
    z: crane.z.toFixed(2),
    speed: crane.speed.toFixed(2),
    taskStatus: crane.taskStatus,
    timestamp: Date.now().toString(),
  })
}

async function publishSlotStatus(slotId: string, status: string) {
  const message = JSON.stringify({
    type: 'slot_status',
    slotId,
    status,
    timestamp: Date.now(),
  })

  await publish(CHANNELS.slotStatus, message)
  await hset(`asrs:slot:${slotId}`, {
    slotId,
    status,
    timestamp: Date.now().toString(),
  })
}

async function publishAlarm(level: 'INFO' | 'WARNING' | 'CRITICAL', message: string) {
  const alarmId = `ALM-${Date.now().toString(36).toUpperCase()}`
  const msg = JSON.stringify({
    type: 'alarm',
    alarmId,
    level,
    message,
    timestamp: Date.now(),
  })

  await publish(CHANNELS.alarm, msg)
}

let tickCount = 0

async function tick() {
  tickCount++

  for (const crane of cranes) {
    if (crane.taskStatus === 'IDLE') {
      if (Math.random() < 0.3) {
        randomTarget(crane)
      }
    } else if (crane.taskStatus === 'MOVING') {
      crane.x = lerp(crane.x, crane.targetX, 0.08)
      crane.y = lerp(crane.y, crane.targetY, 0.08)
      crane.z = lerp(crane.z, crane.targetZ, 0.06)
      crane.speed = Math.round(
        Math.sqrt(
          (crane.targetX - crane.x) ** 2 +
          (crane.targetY - crane.y) ** 2 +
          (crane.targetZ - crane.z) ** 2
        ) * 10
      ) / 10

      const arrived =
        Math.abs(crane.x - crane.targetX) < 0.1 &&
        Math.abs(crane.y - crane.targetY) < 0.1 &&
        Math.abs(crane.z - crane.targetZ) < 0.1

      if (arrived) {
        crane.x = crane.targetX
        crane.y = crane.targetY
        crane.z = crane.targetZ
        crane.speed = 0
        crane.taskStatus = Math.random() < 0.5 ? 'LOADING' : 'UNLOADING'
      }
    } else if (crane.taskStatus === 'LOADING' || crane.taskStatus === 'UNLOADING') {
      if (Math.random() < 0.15) {
        const wasLoading = crane.taskStatus === 'LOADING'
        crane.taskStatus = 'IDLE'
        crane.speed = 0

        const row = Math.floor(Math.random() * ROWS)
        const col = Math.floor(Math.random() * COLUMNS)
        const layer = Math.floor(Math.random() * LAYERS)
        const slotId = `${String.fromCharCode(65 + row)}-${String(col + 1).padStart(2, '0')}-${String(layer + 1).padStart(2, '0')}`
        const status = wasLoading ? 'OCCUPIED' : 'EMPTY'
        await publishSlotStatus(slotId, status)
      }
    }

    await publishCranePosition(crane)
  }

  if (tickCount % 50 === 0) {
    const row = Math.floor(Math.random() * ROWS)
    const col = Math.floor(Math.random() * COLUMNS)
    const layer = Math.floor(Math.random() * LAYERS)
    const slotId = `${String.fromCharCode(65 + row)}-${String(col + 1).padStart(2, '0')}-${String(layer + 1).padStart(2, '0')}`
    const status = SLOT_STATUSES[Math.floor(Math.random() * SLOT_STATUSES.length)]
    await publishSlotStatus(slotId, status)
  }

  if (tickCount % 200 === 0 && Math.random() < 0.5) {
    const crane = cranes[Math.floor(Math.random() * cranes.length)]
    await publishAlarm(
      Math.random() < 0.3 ? 'CRITICAL' : 'WARNING',
      `堆垛机 ${crane.craneId} ${Math.random() < 0.5 ? '速度异常' : '温度偏高'}`
    )
  }
}

export async function initSimulator() {
  for (const crane of cranes) {
    await publishCranePosition(crane)
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLUMNS; c++) {
      for (let l = 0; l < LAYERS; l++) {
        const slotId = `${String.fromCharCode(65 + r)}-${String(c + 1).padStart(2, '0')}-${String(l + 1).padStart(2, '0')}`
        const status = Math.random() < 0.6 ? 'EMPTY' : 'OCCUPIED'
        await publishSlotStatus(slotId, status)
      }
    }
  }

  setInterval(tick, 50)
  console.log('[Simulator] Data emitter started (50ms interval = 20Hz)')
}
