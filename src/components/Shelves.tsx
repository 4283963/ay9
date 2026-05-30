import { useMemo } from 'react'
import * as THREE from 'three'
import { ROWS, COLUMNS, LAYERS } from '@/store/useStore'

const SHELF_HEIGHT = LAYERS * 1.8
const SLOT_WIDTH = 1.0
const SLOT_HEIGHT = 1.5
const SLOT_DEPTH = 1.0
const AISLE_WIDTH = 4
const SHELF_SPACING = 2.5

const pillarGeo = new THREE.BoxGeometry(0.12, SHELF_HEIGHT, 0.12)
const beamGeo = new THREE.BoxGeometry(SLOT_WIDTH * COLUMNS + 0.2, 0.08, 0.08)
const pillarMat = new THREE.MeshStandardMaterial({
  color: '#3a4a5a',
  roughness: 0.5,
  metalness: 0.8,
})
const beamMat = new THREE.MeshStandardMaterial({
  color: '#2a3a4a',
  roughness: 0.5,
  metalness: 0.7,
})

function ShelfRow({ rowIndex }: { rowIndex: number }) {
  const xOffset = rowIndex * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)

  return (
    <group position={[xOffset - (ROWS * (COLUMNS * SLOT_WIDTH + AISLE_WIDTH)) / 2, 0, 0]}>
      <Pillars count={COLUMNS + 1} height={SHELF_HEIGHT} width={SLOT_WIDTH} />
      <Beams layers={LAYERS} count={COLUMNS} width={SLOT_WIDTH} height={SHELF_HEIGHT} />
    </group>
  )
}

function Pillars({ count, height, width }: { count: number; height: number; width: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={`p-${i}`}
          geometry={pillarGeo}
          material={pillarMat}
          position={[i * width, height / 2, 0]}
          castShadow
        />
      ))}
    </>
  )
}

function Beams({
  layers,
  count,
  width,
  height,
}: {
  layers: number
  count: number
  width: number
  height: number
}) {
  const beamX = (count * width) / 2

  return (
    <>
      {Array.from({ length: layers + 1 }, (_, l) => (
        <mesh
          key={`b-${l}`}
          geometry={beamGeo}
          material={beamMat}
          position={[beamX, l * (height / layers), 0]}
        />
      ))}
    </>
  )
}

export function Shelves() {
  return (
    <group>
      {Array.from({ length: ROWS }, (_, i) => (
        <ShelfRow key={i} rowIndex={i} />
      ))}
    </group>
  )
}

export { SLOT_WIDTH, SLOT_HEIGHT, SLOT_DEPTH, AISLE_WIDTH, SHELF_SPACING }
