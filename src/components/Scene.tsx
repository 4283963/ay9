import { useRef, useEffect } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useStore, getSlotWorldPosition } from '@/store/useStore'
import { Floor } from './Floor'
import { Shelves } from './Shelves'
import { Slots } from './Slots'
import { Cranes, Rails } from './Crane'

type ViewPreset = 'free' | 'top' | 'front' | 'side'

const CAMERA_PRESETS: Record<ViewPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  free: { position: [30, 25, 35], target: [0, 4, 0] },
  top: { position: [0, 50, 0.1], target: [0, 0, 0] },
  front: { position: [0, 8, 45], target: [0, 4, 0] },
  side: { position: [45, 8, 0], target: [0, 4, 0] },
}

function CameraController() {
  const { camera } = useThree()
  const controlsRef = useRef<any>(null)
  const targetPosition = useRef(new THREE.Vector3(30, 25, 35))
  const targetLookAt = useRef(new THREE.Vector3(0, 4, 0))
  const animating = useRef(false)
  const animSpeed = useRef(0.05)
  const focusedSlotId = useStore((s) => s.focusedSlotId)

  useEffect(() => {
    if (focusedSlotId) {
      const worldPos = getSlotWorldPosition(focusedSlotId)
      if (worldPos) {
        targetLookAt.current.set(worldPos.x, worldPos.y, worldPos.z)
        targetPosition.current.set(
          worldPos.x + 5,
          worldPos.y + 4,
          worldPos.z + 8
        )
        animSpeed.current = 0.04
        animating.current = true
      }
    }
  }, [focusedSlotId])

  useEffect(() => {
    const handler = (e: Event) => {
      const preset = (e as CustomEvent<ViewPreset>).detail
      const config = CAMERA_PRESETS[preset]
      if (!config) return
      targetPosition.current.set(...config.position)
      targetLookAt.current.set(...config.target)
      animSpeed.current = 0.05
      animating.current = true
    }
    window.addEventListener('camera-preset', handler)
    return () => window.removeEventListener('camera-preset', handler)
  }, [])

  useFrame(() => {
    if (!animating.current) return

    const speed = animSpeed.current

    camera.position.lerp(targetPosition.current, speed)

    if (controlsRef.current) {
      const currentTarget = new THREE.Vector3()
      controlsRef.current.getTarget(currentTarget)
      currentTarget.lerp(targetLookAt.current, speed)
      controlsRef.current.target.copy(currentTarget)
    }

    if (camera.position.distanceTo(targetPosition.current) < 0.05) {
      animating.current = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3}
      maxDistance={80}
      maxPolarAngle={Math.PI / 2.1}
      target={[0, 4, 0]}
    />
  )
}

export function Scene() {
  return (
    <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: false }}>
      <color attach="background" args={['#070c14']} />
      <fog attach="fog" args={['#070c14', 40, 80]} />

      <PerspectiveCamera makeDefault position={[30, 25, 35]} fov={50} near={0.1} far={200} />

      <ambientLight intensity={0.15} color="#b0c4de" />
      <directionalLight
        position={[20, 30, 15]}
        intensity={0.6}
        color="#e8f0fe"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={100}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <directionalLight position={[-15, 20, -10]} intensity={0.2} color="#80cbc4" />

      <Floor />
      <Shelves />
      <Slots />
      <Cranes />
      <Rails />

      <CameraController />

      <EffectComposer>
        <Bloom
          intensity={0.4}
          luminanceThreshold={0.6}
          luminanceSmoothing={0.3}
        />
      </EffectComposer>
    </Canvas>
  )
}
