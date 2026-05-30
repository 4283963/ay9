import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, CRANE_STATUS_COLORS, type CraneTaskStatus, ROWS, COLUMNS, LAYERS, CRANE_COUNT } from '@/store/useStore'
import { SLOT_WIDTH, SLOT_HEIGHT, AISLE_WIDTH } from './Shelves'

const MAX_X = LAYERS * 2
const MAX_Y = COLUMNS * 2
const MAX_Z = ROWS * COLUMNS * 2 * CRANE_COUNT

const WORLD_MIN_X = -(ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2
const WORLD_MAX_X = (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2
const WORLD_MIN_Y = 0
const WORLD_MAX_Y = LAYERS * SLOT_HEIGHT
const WORLD_MIN_Z = -20
const WORLD_MAX_Z = 20

const SMOOTHING_FACTOR = 0.06
const MIN_DELTA = 0.001

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function worldX(x: number): number {
  const raw = (x / MAX_X) * (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) -
    (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2
  return clamp(raw, WORLD_MIN_X, WORLD_MAX_X)
}

function worldY(y: number): number {
  const raw = (y / MAX_Y) * (LAYERS * SLOT_HEIGHT)
  return clamp(raw, WORLD_MIN_Y, WORLD_MAX_Y)
}

function worldZ(z: number): number {
  const raw = (z / MAX_Z) * 40 - 20
  return clamp(raw, WORLD_MIN_Z, WORLD_MAX_Z)
}

const craneBodyMat = new THREE.MeshStandardMaterial({
  color: '#b0bec5',
  roughness: 0.3,
  metalness: 0.9,
})

const craneAccentMat = new THREE.MeshStandardMaterial({
  color: '#00e5ff',
  roughness: 0.2,
  metalness: 0.8,
  emissive: '#00e5ff',
  emissiveIntensity: 0.3,
})

const railMat = new THREE.MeshStandardMaterial({
  color: '#546e7a',
  roughness: 0.4,
  metalness: 0.9,
})

function CraneModel({ craneId }: { craneId: string }) {
  const groupRef = useRef<THREE.Group>(null)
  const targetPos = useRef(new THREE.Vector3())
  const smoothedPos = useRef(new THREE.Vector3())
  const lastStatusRef = useRef<CraneTaskStatus>('IDLE')
  const initialized = useRef(false)

  const craneData = useStore((s) => s.cranes[craneId])

  const accentMat = useMemo(() => {
    const mat = craneAccentMat.clone()
    return mat
  }, [])

  useEffect(() => {
    if (!craneData) return

    const tx = worldX(craneData.x)
    const ty = worldY(craneData.y)
    const tz = worldZ(craneData.z)

    targetPos.current.set(tx, ty, tz)

    if (!initialized.current && groupRef.current) {
      smoothedPos.current.copy(targetPos.current)
      groupRef.current.position.copy(targetPos.current)
      initialized.current = true
    }
  }, [craneData?.x, craneData?.y, craneData?.z, craneData?.timestamp])

  useEffect(() => {
    if (!craneData) return
    if (craneData.taskStatus !== lastStatusRef.current) {
      lastStatusRef.current = craneData.taskStatus
      const color = CRANE_STATUS_COLORS[craneData.taskStatus]
      accentMat.color.set(color)
      accentMat.emissive.set(color)
    }
  }, [craneData?.taskStatus, accentMat])

  useFrame((_state, delta) => {
    if (!groupRef.current || !initialized.current) return

    const factor = 1 - Math.pow(1 - SMOOTHING_FACTOR, delta * 60)

    smoothedPos.current.lerp(targetPos.current, factor)

    const dx = Math.abs(smoothedPos.current.x - groupRef.current.position.x)
    const dy = Math.abs(smoothedPos.current.y - groupRef.current.position.y)
    const dz = Math.abs(smoothedPos.current.z - groupRef.current.position.z)

    if (dx > MIN_DELTA || dy > MIN_DELTA || dz > MIN_DELTA) {
      groupRef.current.position.lerp(smoothedPos.current, factor)
    }
  })

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[1.2, 0.6, 1.2]} />
        <meshStandardMaterial {...craneBodyMat} />
      </mesh>

      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[0.3, 0.8, 0.3]} />
        <meshStandardMaterial {...accentMat} />
      </mesh>

      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[1.6, 0.1, 0.1]} />
        <meshStandardMaterial {...accentMat} />
      </mesh>

      <mesh position={[-0.7, 1.35, 0]}>
        <boxGeometry args={[0.08, 0.4, 0.08]} />
        <meshStandardMaterial {...craneBodyMat} />
      </mesh>
      <mesh position={[0.7, 1.35, 0]}>
        <boxGeometry args={[0.08, 0.4, 0.08]} />
        <meshStandardMaterial {...craneBodyMat} />
      </mesh>

      <mesh position={[-0.7, 1.1, 0]}>
        <boxGeometry args={[0.15, 0.15, 0.5]} />
        <meshStandardMaterial color="#ff9100" emissive="#ff9100" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.7, 1.1, 0]}>
        <boxGeometry args={[0.15, 0.15, 0.5]} />
        <meshStandardMaterial color="#ff9100" emissive="#ff9100" emissiveIntensity={0.5} />
      </mesh>

      <pointLight
        position={[0, 1.6, 0]}
        color="#00e5ff"
        intensity={2}
        distance={8}
      />
    </group>
  )
}

export function Cranes() {
  const craneIds = useMemo(
    () => Array.from({ length: CRANE_COUNT }, (_, i) => `CRANE-0${i + 1}`),
    []
  )

  return (
    <group>
      {craneIds.map((id) => (
        <CraneModel key={id} craneId={id} />
      ))}
    </group>
  )
}

export function Rails() {
  const totalWidth = ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)
  const halfWidth = totalWidth / 2

  return (
    <group>
      <mesh position={[0, 0.05, -22]} material={railMat} receiveShadow>
        <boxGeometry args={[totalWidth, 0.1, 0.3]} />
      </mesh>
      <mesh position={[0, 0.05, 22]} material={railMat} receiveShadow>
        <boxGeometry args={[totalWidth, 0.1, 0.3]} />
      </mesh>
      <mesh position={[-halfWidth, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} material={railMat}>
        <boxGeometry args={[44, 0.1, 0.3]} />
      </mesh>
      <mesh position={[halfWidth, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} material={railMat}>
        <boxGeometry args={[44, 0.1, 0.3]} />
      </mesh>
    </group>
  )
}
