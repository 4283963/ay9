import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, SLOT_STATUS_COLORS, ROWS, COLUMNS, LAYERS, type SlotStatusType } from '@/store/useStore'
import { SLOT_WIDTH, SLOT_HEIGHT, SLOT_DEPTH, AISLE_WIDTH } from './Shelves'

const SLOT_GAP = 0.08
const BOX_W = SLOT_WIDTH - SLOT_GAP * 2
const BOX_H = SLOT_HEIGHT - SLOT_GAP * 2
const BOX_D = SLOT_DEPTH - SLOT_GAP * 2
const boxGeo = new THREE.BoxGeometry(BOX_W, BOX_H, BOX_D)

const HIGHLIGHT_COLOR = new THREE.Color('#ffab00')
const BREATH_SPEED = 3.0
const BREATH_MIN = 0.3
const BREATH_MAX = 1.2
const DIM_OPACITY = 0.08

interface SlotCubeProps {
  slotId: string
  row: number
  col: number
  layer: number
}

function SlotCube({ slotId, row, col, layer }: SlotCubeProps) {
  const status = useStore((s) => s.slots[slotId]?.status ?? 'EMPTY')
  const focusedSlotId = useStore((s) => s.focusedSlotId)
  const isFocused = focusedSlotId === slotId
  const isDimmed = focusedSlotId !== null && !isFocused
  const matRef = useRef<THREE.MeshStandardMaterial>(null)

  const xOffset =
    row * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH) -
    (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2 +
    col * SLOT_WIDTH +
    SLOT_WIDTH / 2
  const yOffset = layer * SLOT_HEIGHT + SLOT_HEIGHT / 2 + 0.04

  const baseColor = SLOT_STATUS_COLORS[status]

  useFrame((_state, delta) => {
    if (!matRef.current) return

    if (isFocused) {
      const t = performance.now() / 1000
      const breath = (Math.sin(t * BREATH_SPEED) + 1) / 2
      const emissiveIntensity = BREATH_MIN + (BREATH_MAX - BREATH_MIN) * breath

      matRef.current.color.copy(HIGHLIGHT_COLOR)
      matRef.current.emissive.copy(HIGHLIGHT_COLOR)
      matRef.current.emissiveIntensity = emissiveIntensity
      matRef.current.opacity = 1
      matRef.current.transparent = false
      matRef.current.roughness = 0.2
      matRef.current.metalness = 0.6
    } else if (isDimmed) {
      matRef.current.color.set(baseColor)
      matRef.current.emissive.set('#000000')
      matRef.current.emissiveIntensity = 0
      matRef.current.transparent = true
      matRef.current.opacity = DIM_OPACITY
      matRef.current.roughness = 0.8
      matRef.current.metalness = 0.2
    } else {
      matRef.current.color.set(baseColor)
      matRef.current.emissive.set(status === 'OCCUPIED' ? baseColor : '#000000')
      matRef.current.emissiveIntensity = status === 'OCCUPIED' ? 0.15 : 0
      matRef.current.transparent = status === 'EMPTY'
      matRef.current.opacity = status === 'EMPTY' ? 0.3 : 1
      matRef.current.roughness = status === 'EMPTY' ? 0.8 : 0.4
      matRef.current.metalness = status === 'EMPTY' ? 0.2 : 0.5
    }
  })

  return (
    <mesh
      geometry={boxGeo}
      position={[xOffset, yOffset, 0]}
      castShadow
    >
      <meshStandardMaterial ref={matRef} color={baseColor} />
    </mesh>
  )
}

export function Slots() {
  const cubes = useMemo(() => {
    const items: Array<{ slotId: string; row: number; col: number; layer: number }> = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLUMNS; c++) {
        for (let l = 0; l < LAYERS; l++) {
          const slotId = `${String.fromCharCode(65 + r)}-${String(c + 1).padStart(2, '0')}-${String(l + 1).padStart(2, '0')}`
          items.push({ slotId, row: r, col: c, layer: l })
        }
      }
    }
    return items
  }, [])

  return (
    <group>
      {cubes.map((c) => (
        <SlotCube key={c.slotId} {...c} />
      ))}
    </group>
  )
}
