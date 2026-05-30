import { create } from 'zustand'

export type CraneTaskStatus = 'IDLE' | 'MOVING' | 'LOADING' | 'UNLOADING' | 'ERROR'
export type SlotStatusType = 'EMPTY' | 'OCCUPIED' | 'RESERVED' | 'ERROR'
export type AlarmLevel = 'INFO' | 'WARNING' | 'CRITICAL'

export interface CraneData {
  craneId: string
  x: number
  y: number
  z: number
  speed: number
  taskStatus: CraneTaskStatus
  timestamp: number
}

export interface SlotData {
  slotId: string
  status: SlotStatusType
  timestamp: number
}

export interface AlarmData {
  alarmId: string
  level: AlarmLevel
  message: string
  timestamp: number
}

interface WarehouseState {
  cranes: Record<string, CraneData>
  slots: Record<string, SlotData>
  alarms: AlarmData[]
  wsConnected: boolean
  selectedCraneId: string | null
  panelCollapsed: boolean
  focusedSlotId: string | null

  updateCrane: (data: CraneData) => void
  updateSlot: (data: SlotData) => void
  addAlarm: (data: AlarmData) => void
  setWsConnected: (connected: boolean) => void
  setSelectedCraneId: (id: string | null) => void
  setPanelCollapsed: (collapsed: boolean) => void
  setFocusedSlotId: (id: string | null) => void
  loadSnapshot: (data: { cranes: CraneData[]; slots: SlotData[] }) => void
}

export const useStore = create<WarehouseState>((set) => ({
  cranes: {},
  slots: {},
  alarms: [],
  wsConnected: false,
  selectedCraneId: null,
  panelCollapsed: false,
  focusedSlotId: null,

  updateCrane: (data) =>
    set((state) => ({
      cranes: { ...state.cranes, [data.craneId]: data },
    })),

  updateSlot: (data) =>
    set((state) => ({
      slots: { ...state.slots, [data.slotId]: data },
    })),

  addAlarm: (data) =>
    set((state) => ({
      alarms: [data, ...state.alarms].slice(0, 50),
    })),

  setWsConnected: (connected) => set({ wsConnected: connected }),

  setSelectedCraneId: (id) => set({ selectedCraneId: id }),

  setPanelCollapsed: (collapsed) => set({ panelCollapsed: collapsed }),

  setFocusedSlotId: (id) => set({ focusedSlotId: id }),

  loadSnapshot: (data) => {
    const cranes: Record<string, CraneData> = {}
    for (const c of data.cranes) {
      cranes[c.craneId] = c
    }
    const slots: Record<string, SlotData> = {}
    for (const s of data.slots) {
      slots[s.slotId] = s
    }
    set({ cranes, slots })
  },
}))

export const SLOT_STATUS_COLORS: Record<SlotStatusType, string> = {
  EMPTY: '#37474f',
  OCCUPIED: '#00e676',
  RESERVED: '#ffab00',
  ERROR: '#ff1744',
}

export const CRANE_STATUS_COLORS: Record<CraneTaskStatus, string> = {
  IDLE: '#78909c',
  MOVING: '#00e5ff',
  LOADING: '#ffab00',
  UNLOADING: '#7c4dff',
  ERROR: '#ff1744',
}

export const ROWS = 4
export const COLUMNS = 10
export const LAYERS = 5
export const CRANE_COUNT = 2

const SLOT_WIDTH = 1.0
const SLOT_HEIGHT = 1.5
const AISLE_WIDTH = 4

export function getSlotWorldPosition(slotId: string): { x: number; y: number; z: number } | null {
  const parts = slotId.split('-')
  if (parts.length !== 3) return null
  const row = parts[0].charCodeAt(0) - 65
  const col = parseInt(parts[1], 10) - 1
  const layer = parseInt(parts[2], 10) - 1
  if (row < 0 || row >= ROWS || col < 0 || col >= COLUMNS || layer < 0 || layer >= LAYERS) return null

  const x =
    row * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH) -
    (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2 +
    col * SLOT_WIDTH +
    SLOT_WIDTH / 2
  const y = layer * SLOT_HEIGHT + SLOT_HEIGHT / 2 + 0.04
  return { x, y, z: 0 }
}
