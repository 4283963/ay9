import { useRef, useMemo } from 'react'
import * as THREE from 'three'

const GRID_SIZE = 60
const GRID_DIVISIONS = 60

export function Floor() {
  const gridRef = useRef<THREE.GridHelper>(null)

  const gridMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#1a3a4a',
        transparent: true,
        opacity: 0.4,
      }),
    []
  )

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[GRID_SIZE, GRID_SIZE]} />
        <meshStandardMaterial color="#060b12" roughness={0.9} metalness={0.1} />
      </mesh>
      <gridHelper
        ref={gridRef}
        args={[GRID_SIZE, GRID_DIVISIONS, '#0d3040', '#0d3040']}
        material={gridMaterial}
      />
    </group>
  )
}
