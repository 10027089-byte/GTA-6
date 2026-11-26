"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { Environment } from "@react-three/drei"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"

type MobileInput = { forward: boolean; reverse: boolean; left: boolean; right: boolean }
type Marker = { kind: "traffic" | "police"; x: number; z: number }
type WorldProps = {
  drive: boolean
  active: string
  mobile: MobileInput
  weapon: number
  wanted: number
  shotPulse: number
  aimNdc: THREE.Vector2
  aiming: boolean
  onDriveChange: (value: boolean) => void
  onCrime: (amount?: number) => void
  onMessage: (message: string) => void
  onMapUpdate: (markers: Marker[]) => void
}

const WEAPONS = ["PUÑOS", "PISTOLA", "SUBFUSIL"]
const TRAFFIC_COLORS = ["#36a7b8", "#e1b55c", "#6688be", "#d84c51", "#d3d0bf", "#5c9d74", "#8768a8", "#df744b"]

function Palm({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 2.15, 0]} castShadow><cylinderGeometry args={[.11, .2, 4.3, 8]} /><meshStandardMaterial color="#76523c" roughness={1} /></mesh>
    {Array.from({ length: 9 }, (_, i) => <group key={i} position={[0, 4.12, 0]} rotation={[.05, i * Math.PI * 2 / 9, -.26 + (i % 3) * .08]}>
      <mesh position={[0, .78, 0]} scale={[.18, 1, .08]} castShadow><coneGeometry args={[.2, 1.75, 5]} /><meshStandardMaterial color={i % 2 ? "#247461" : "#3e9872"} roughness={.9} /></mesh>
      <mesh position={[0, 1.42, 0]} scale={[.08, .8, .05]}><coneGeometry args={[.12, 1.35, 4]} /><meshStandardMaterial color="#4ca47a" roughness={1} /></mesh>
    </group>)}
  </group>
}

function Building({ position, size, color, accent, seed }: { position: [number, number, number]; size: [number, number, number]; color: string; accent: string; seed: number }) {
  const windows = useMemo(() => {
    const result: [number, number][] = []
    for (let y = 0; y < Math.floor(size[1] / 1.45); y++) for (let x = 0; x < Math.floor(size[0] / 1.35); x++) result.push([x, y])
    return result
  }, [size])
  return <group position={position}>
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.65} /></mesh>
    <mesh position={[0, size[1] + .13, 0]}><boxGeometry args={[size[0] + .22, .22, size[2] + .2]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.85} /></mesh>
    {windows.map(([x, y]) => <mesh key={`${x}-${y}`} position={[-size[0] / 2 + .62 + x * 1.35, .78 + y * 1.45, size[2] / 2 + .016]}>
      <planeGeometry args={[.48, .68]} /><meshBasicMaterial color={(x * 7 + y * 5 + seed) % 7 === 0 ? "#53ece4" : (x * 3 + y * 11 + seed) % 4 === 0 ? "#ff8dba" : "#ffd9a6"} toneMapped={false} /></mesh>)}
    <mesh position={[0, size[1] * .18, size[2] / 2 + .025]}><planeGeometry args={[size[0] * .53, .48]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>
    <mesh position={[0, size[1] * .18, size[2] / 2 + .028]}><boxGeometry args={[size[0] * .55, .06, .03]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>
  </group>
}

function CarModel({ color, police = false, driver = "JASON", moving = false }: { color: string; police?: boolean; driver?: string; moving?: boolean }) {
  const wheels = useRef<THREE.Group[]>([])
  const lights = useRef<THREE.Mesh[]>([])
  useFrame((_, delta) => {
    wheels.current.forEach(wheel => { if (wheel) wheel.rotation.x -= delta * (moving ? 4 : .15) })
    lights.current.forEach((light, index) => { if (light) light.material = light.material as THREE.MeshBasicMaterial; if (light) (light.material as THREE.MeshBasicMaterial).opacity = .35 + (Math.sin(Date.now() * .012 + index * Math.PI) + 1) * .32 })
  })
  return <group>
    <mesh position={[0, .55, 0]} castShadow><boxGeometry args={[1.8, .48, 3.55]} /><meshStandardMaterial color={color} metalness={.63} roughness={.26} /></mesh>
    <mesh position={[0, .89, -.12]} castShadow><boxGeometry args={[1.47, .52, 1.68]} /><meshStandardMaterial color={police ? "#141c29" : color} metalness={.45} roughness={.23} /></mesh>
    <mesh position={[0, .98, -.12]}><boxGeometry args={[1.39, .34, 1.57]} /><meshStandardMaterial color="#172633" metalness={.4} roughness={.2} transparent opacity={.88} /></mesh>
    <mesh position={[0, .31, 1.8]}><boxGeometry args={[1.35, .19, .08]} /><meshStandardMaterial color="#fff0c6" emissive="#ffbe70" emissiveIntensity={3.5} toneMapped={false} /></mesh>
    {[-.58, .58].map(x => <mesh key={x} position={[x, .32, -1.8]}><boxGeometry args={[.36, .16, .08]} /><meshBasicMaterial color="#ff3459" toneMapped={false} /></mesh>)}
    {[[-.98, .36, 1.08], [.98, .36, 1.08], [-.98, .36, -1.1], [.98, .36, -1.1]].map((p, i) => <group key={i} ref={node => { if (node) wheels.current[i] = node }} position={p as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[.34, .34, .22, 14]} /><meshStandardMaterial color="#171820" roughness={.95} /></mesh>
      <mesh><cylinderGeometry args={[.19, .19, .23, 12]} /><meshStandardMaterial color="#aaa8ad" metalness={.8} roughness={.25} /></mesh>
    </group>)}
    {police && <>
      <mesh position={[0, 1.22, -.1]}><boxGeometry args={[.7, .11, .27]} /><meshStandardMaterial color="#252b35" /></mesh>
      {[-.23, .23].map((x, i) => <mesh key={i} ref={node => { if (node) lights.current[i] = node }} position={[x, 1.31, -.1]}><boxGeometry args={[.21, .15, .19]} /><meshBasicMaterial color={i ? "#3189ff" : "#ff3358"} transparent toneMapped={false} /></mesh>)}
    </>}
    {moving && <group position={[0, .75, -.38]}>
      <mesh position={[0, .24, 0]}><capsuleGeometry args={[.2, .36, 4, 7]} /><meshStandardMaterial color={driver === "LUCIA" ? "#201a25" : "#ece7dd"} /></mesh>
      <mesh position={[0, .64, 0]}><sphereGeometry args={[.17, 12, 10]} /><meshStandardMaterial color={driver === "LUCIA" ? "#bd8064" : "#d3a083"} /></mesh>
    </group>}
  </group>
}

function Avatar({ variant, walking, running, jump, companion = false, motion, attackPulse = 0 }: { variant: string; walking: boolean; running: boolean; jump: number; companion?: boolean; motion?: { walking: boolean; running: boolean; jump: number }; attackPulse?: number }) {
  const body = useRef<THREE.Group>(null)
  const attackUntil = useRef(0)
  useEffect(() => { if (attackPulse) attackUntil.current = performance.now() + 220 }, [attackPulse])
  const legs = useRef<THREE.Group[]>([])
  const arms = useRef<THREE.Group[]>([])
  const lucia = variant === "LUCIA"
  useFrame(({ clock }) => {
    if (!body.current) return
    const isWalking = motion?.walking ?? walking
    const isRunning = motion?.running ?? running
    const jumpHeight = motion?.jump ?? jump
    const cycle = clock.elapsedTime * (isRunning ? 13 : 8)
    const stride = isWalking ? Math.sin(cycle) * (isRunning ? .78 : .48) : 0
    legs.current.forEach((leg, index) => { if (leg) leg.rotation.x = index ? -stride : stride })
    arms.current.forEach((arm, index) => { if (arm) arm.rotation.x = attackUntil.current > performance.now() && index === 0 ? -1.15 : index ? stride * .55 : -stride * .55 })
    body.current.rotation.z = walking ? Math.sin(cycle / 2) * .025 : 0
    body.current.position.y = jumpHeight
  })
  return <group ref={body}>
    <mesh position={[0, .98, 0]} castShadow><capsuleGeometry args={[.24, .5, 5, 9]} /><meshStandardMaterial color={lucia ? "#211c2c" : "#ece9df"} roughness={.77} /></mesh>
    <mesh position={[0, 1.63, 0]} castShadow><sphereGeometry args={[.215, 18, 14]} /><meshStandardMaterial color={lucia ? "#bd8064" : "#d3a083"} roughness={.86} /></mesh>
    {lucia ? <>
      <mesh position={[0, 1.78, -.09]}><sphereGeometry args={[.24, 14, 10]} /><meshStandardMaterial color="#211721" /></mesh>
      <mesh position={[0, 1.54, .225]}><boxGeometry args={[.28, .07, .035]} /><meshStandardMaterial color="#392536" /></mesh>
    </> : <>
      <group position={[0, 1.83, -.05]} rotation={[.32, 0, 0]}><mesh><boxGeometry args={[.43, .105, .43]} /><meshStandardMaterial color="#e4d8cc" /></mesh><mesh position={[0, -.045, -.22]}><boxGeometry args={[.43, .075, .2]} /><meshStandardMaterial color="#bd533f" /></mesh></group>
      <mesh position={[0, .98, .246]}><boxGeometry args={[.28, .16, .025]} /><meshStandardMaterial color="#e5dfd2" /></mesh>
    </>}
    {[-.13, .13].map((x, i) => <group key={x} ref={node => { if (node) legs.current[i] = node }} position={[x, .62, 0]}>
      <mesh position={[0, -.3, 0]} castShadow><capsuleGeometry args={[.105, .52, 4, 8]} /><meshStandardMaterial color={lucia ? "#293451" : "#626e78"} roughness={.88} /></mesh>
      <mesh position={[0, -.61, .09]} castShadow><boxGeometry args={[.19, .12, .35]} /><meshStandardMaterial color="#19191e" /></mesh>
    </group>)}
    {[-.31, .31].map((x, i) => <group key={x} ref={node => { if (node) arms.current[i] = node }} position={[x, 1.25, 0]}>
      <mesh position={[0, -.25, 0]} castShadow><capsuleGeometry args={[.085, .45, 4, 8]} /><meshStandardMaterial color={lucia ? "#bd8064" : "#d3a083"} roughness={.86} /></mesh>
      <mesh position={[0, -.52, .03]}><sphereGeometry args={[.08, 8, 7]} /><meshStandardMaterial color={lucia ? "#bd8064" : "#d3a083"} /></mesh>
    </group>)}
    {companion && <mesh position={[0, 2.04, 0]}><sphereGeometry args={[.045, 8, 6]} /><meshBasicMaterial color="#5de6e4" /></mesh>}
  </group>
}

function ShotEffect({ pulse, position, heading }: { pulse: number; position: THREE.Vector3; heading: number }) {
  const group = useRef<THREE.Group>(null)
  const expiry = useRef(0)
  useEffect(() => { if (pulse && group.current) { group.current.visible = true; expiry.current = performance.now() + 145 } }, [pulse])
  useFrame(() => { if (!group.current) return; group.current.position.set(position.x, 1.2, position.z); group.current.rotation.y = heading; if (performance.now() > expiry.current) group.current.visible = false })
  return <group ref={group} visible={false}>
    <mesh position={[0, 0, 1.05]}><sphereGeometry args={[.2, 8, 8]} /><meshBasicMaterial color="#ffefad" toneMapped={false} /></mesh>
    <mesh position={[0, 0, 6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.025, .045, 10, 6]} /><meshBasicMaterial color="#ffc976" transparent opacity={.8} toneMapped={false} /></mesh>
  </group>
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return <group position={position}>
    <mesh position={[0, 3.3, 0]}><cylinderGeometry args={[.07, .11, 6.6, 7]} /><meshStandardMaterial color="#303039" metalness={.65} roughness={.55} /></mesh>
    <mesh position={[.55, 6.48, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.055, .055, 1.2, 8]} /><meshStandardMaterial color="#303039" metalness={.65} /></mesh>
    <mesh position={[1.05, 6.42, 0]}><sphereGeometry args={[.18, 10, 8]} /><meshBasicMaterial color="#ffe5ac" toneMapped={false} /></mesh>
  </group>
}

function World({ drive, active, mobile, weapon, wanted, shotPulse, aimNdc, aiming, onDriveChange, onCrime, onMessage, onMapUpdate }: WorldProps) {
  const actorPositions = useRef([new THREE.Vector3(-1.25, 0, 1), new THREE.Vector3(1.25, 0, 3.4)])
  const actorRoots = useRef<(THREE.Group | null)[]>([null, null])
  const mainCar = useRef<THREE.Group>(null)
  const trafficRoots = useRef<(THREE.Group | null)[]>([])
  const pedestrianRoots = useRef<(THREE.Group | null)[]>([])
  const policeRoots = useRef<(THREE.Group | null)[]>([])
  const carPos = useRef(new THREE.Vector3(0, 0, 0))
  const carHeading = useRef(0)
  const speed = useRef(0)
  const footHeading = useRef(0)
  const keys = useRef(new Set<string>())
  const jumps = useRef([0, 0])
  const actorMotion = useRef([{ walking: false, running: false, jump: 0 }, { walking: false, running: false, jump: 0 }])
  const jumpVelocity = useRef([0, 0])
  const firedAt = useRef(0)
  const crashAt = useRef(0)
  const mapTimer = useRef(0)
  const cameraPosition = useRef(new THREE.Vector3(0, 5, -9))
  const cameraLook = useRef(new THREE.Vector3())
  const traffic = useMemo(() => Array.from({ length: 8 }, (_, index) => ({
    x: index % 2 ? 2.15 : -2.15,
    z: -38 + Math.floor(index / 2) * 23 + (index % 2) * 8,
    direction: index % 2 ? -1 : 1,
    speed: 4.2 + index % 4 * .65,
    color: TRAFFIC_COLORS[index],
    hijacked: false,
  })), [])
  const pedestrians = useMemo(() => Array.from({ length: 12 }, (_, index) => ({
    x: index % 2 ? 7.4 : -7.4,
    z: -52 + index * 17,
    direction: index % 3 === 0 ? -1 : 1,
    fleeing: 0,
  })), [])
  const police = useMemo(() => Array.from({ length: 2 }, (_, index) => ({ x: index ? 9 : -9, z: -34 - index * 8 })), [])
  const buildings = useMemo(() => Array.from({ length: 36 }, (_, i) => {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, width = 5 + (i * 3 % 5), height = 10 + (i * 7 % 17)
    return { position: [side * (10.5 + width / 2 + row % 2 * 1.5), 0, -10 + row * 11] as [number, number, number], size: [width, height, 6] as [number, number, number], color: ["#38344f", "#494052", "#38505a", "#68505c"][i % 4], accent: i % 2 ? "#ff4b85" : "#42d8db", seed: i }
  }), [])
  const obstacles = useMemo(() => buildings.map(building => {
    const [x, , z] = building.position, [w, h, d] = building.size
    return new THREE.Box3(new THREE.Vector3(x - w / 2 - .5, 0, z - d / 2 - .5), new THREE.Vector3(x + w / 2 + .5, h, z + d / 2 + .5))
  }), [buildings])

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault()
      keys.current.add(event.key.toLowerCase())
    }
    const keyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase())
    window.addEventListener("keydown", keyDown)
    window.addEventListener("keyup", keyUp)
    return () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp) }
  }, [])

  useEffect(() => {
    const interact = (event: KeyboardEvent) => {
      if (event.repeat || event.key.toLowerCase() !== "e") return
      const actorIndex = active === "JASON" ? 0 : 1
      if (drive) {
        const direction = new THREE.Vector3(Math.sin(carHeading.current), 0, Math.cos(carHeading.current))
        actorPositions.current[actorIndex].copy(carPos.current).add(new THREE.Vector3(direction.z * 1.35, 0, -direction.x * 1.35))
        actorPositions.current[1 - actorIndex].copy(carPos.current).add(new THREE.Vector3(-direction.z * 1.8, 0, direction.x * 1.8))
        onDriveChange(false)
        onMessage("HAS BAJADO DEL VEHÍCULO")
        return
      }
      const actor = actorPositions.current[actorIndex]
      const nearTraffic = traffic.map((vehicle, index) => ({ vehicle, index, distance: Math.hypot(vehicle.x - actor.x, vehicle.z - actor.z) })).filter(item => !item.vehicle.hijacked).sort((a, b) => a.distance - b.distance)[0]
      const nearOwnCar = Math.hypot(carPos.current.x - actor.x, carPos.current.z - actor.z)
      if (nearTraffic && nearTraffic.distance < 3.8) {
        const { vehicle } = nearTraffic
        carPos.current.set(vehicle.x, 0, vehicle.z)
        vehicle.hijacked = true
        speed.current = vehicle.speed * vehicle.direction
        carHeading.current = vehicle.direction < 0 ? Math.PI : 0
        onDriveChange(true)
        onCrime(1)
        onMessage("VEHÍCULO ROBADO · BÚSQUEDA ACTIVA")
      } else if (nearOwnCar < 3.8) {
        onDriveChange(true)
        onMessage("TE HAS SUBIDO AL VEHÍCULO")
      } else onMessage("ACÉRCATE A UN VEHÍCULO PARA ENTRAR")
    }
    window.addEventListener("keydown", interact)
    return () => window.removeEventListener("keydown", interact)
  }, [active, drive, onCrime, onDriveChange, onMessage, traffic])

  useEffect(() => {
    if (!shotPulse || weapon === 0) return
    pedestrians.forEach(pedestrian => { pedestrian.fleeing = Math.max(pedestrian.fleeing, performance.now() + 4500) })
  }, [shotPulse, weapon, pedestrians])

  useFrame((state, delta) => {
    const dt = Math.min(delta, .04), now = performance.now(), key = keys.current
    const actorIndex = active === "JASON" ? 0 : 1
    const actor = actorPositions.current[actorIndex]
    const actorSpeed = drive ? speed.current : 0

    if (drive) {
      if (key.has("w") || key.has("arrowup") || mobile.forward) speed.current = Math.min(speed.current + dt * 12, 27)
      else if (key.has("s") || key.has("arrowdown") || mobile.reverse) speed.current = Math.max(speed.current - dt * 15, -8)
      else speed.current *= Math.max(0, 1 - dt * 1.2)
      const steer = Number(key.has("a") || key.has("arrowleft") || mobile.left) - Number(key.has("d") || key.has("arrowright") || mobile.right)
      const drifting = key.has("shift")
      carHeading.current += steer * dt * (drifting ? 2.1 : 1.15 + Math.min(Math.abs(speed.current) / 18, 1)) * Math.sign(speed.current || 1)
      const proposed = carPos.current.clone().add(new THREE.Vector3(Math.sin(carHeading.current), 0, Math.cos(carHeading.current)).multiplyScalar(speed.current * dt))
      if (Math.abs(proposed.x) < 24 && !obstacles.some(box => box.containsPoint(new THREE.Vector3(proposed.x, 1, proposed.z)))) carPos.current.copy(proposed)
      else { if (Math.abs(speed.current) > 4 && now - crashAt.current > 1800) { onCrime(1); crashAt.current = now } speed.current *= -.17 }
      for (const vehicle of traffic) {
        if (vehicle.hijacked) continue
        if (Math.abs(vehicle.x - carPos.current.x) < 1.7 && Math.abs(vehicle.z - carPos.current.z) < 2.8 && Math.abs(speed.current) > 4) {
          if (now - crashAt.current > 1800) { onCrime(1); crashAt.current = now }
          vehicle.z += vehicle.direction * 12
          speed.current *= .45
        }
      }
    } else {
      speed.current *= Math.max(0, 1 - dt * 5)
      const forward = Number(key.has("w") || key.has("arrowup") || mobile.forward) - Number(key.has("s") || key.has("arrowdown") || mobile.reverse)
      const strafe = Number(key.has("d") || key.has("arrowright") || mobile.right) - Number(key.has("a") || key.has("arrowleft") || mobile.left)
      const direction = new THREE.Vector3(strafe, 0, forward).normalize()
      if (direction.lengthSq()) {
        footHeading.current = Math.atan2(direction.x, direction.z)
        const pace = key.has("shift") ? 8.4 : 5.2
        const proposed = actor.clone().addScaledVector(direction, dt * pace)
        const companion = actorPositions.current[1 - actorIndex]
        const overlapsCompanion = Math.hypot(proposed.x - companion.x, proposed.z - companion.z) < 1.1
        if (Math.abs(proposed.x) < 22 && !overlapsCompanion && !obstacles.some(box => box.containsPoint(new THREE.Vector3(proposed.x, 1, proposed.z)))) actor.copy(proposed)
      }
      if (key.has(" ") && jumpVelocity.current[actorIndex] <= 0) jumpVelocity.current[actorIndex] = 5.4
      jumpVelocity.current[actorIndex] -= 13 * dt
      jumps.current[actorIndex] = Math.max(0, jumps.current[actorIndex] + jumpVelocity.current[actorIndex] * dt)
      if (jumps.current[actorIndex] === 0) jumpVelocity.current[actorIndex] = 0
    }

    if (!drive && weapon > 0 && aiming) {
      state.raycaster.setFromCamera(aimNdc, state.camera)
      const ray = state.raycaster.ray.direction
      if (Math.abs(ray.x) + Math.abs(ray.z) > .001) footHeading.current = Math.atan2(ray.x, ray.z)
    }

    traffic.forEach((vehicle, index) => {
      const root = trafficRoots.current[index]
      if (!root || vehicle.hijacked) { if (root) root.visible = false; return }
      root.visible = true
      const stoppedByCar = traffic.some((other, otherIndex) => otherIndex !== index && !other.hijacked && Math.abs(other.x - vehicle.x) < .6 && (other.z - vehicle.z) * vehicle.direction > 0 && Math.abs(other.z - vehicle.z) < 7)
      const nearPlayer = drive && Math.abs(carPos.current.x - vehicle.x) < 2.2 && (carPos.current.z - vehicle.z) * vehicle.direction > 0 && Math.abs(carPos.current.z - vehicle.z) < 7
      if (!stoppedByCar && !nearPlayer) vehicle.z += vehicle.direction * vehicle.speed * dt
      if (vehicle.z > 110) vehicle.z = -100
      if (vehicle.z < -105) vehicle.z = 105
      root.position.set(vehicle.x, 0, vehicle.z)
      root.rotation.y = vehicle.direction < 0 ? Math.PI : 0
    })

    pedestrians.forEach((pedestrian, index) => {
      const root = pedestrianRoots.current[index]
      if (!root) return
      const distance = Math.hypot(actor.x - pedestrian.x, actor.z - pedestrian.z)
      if ((drive && Math.abs(actorSpeed) > 10 && distance < 5) || (distance < .85 && drive && Math.abs(actorSpeed) > 3)) pedestrian.fleeing = Math.max(pedestrian.fleeing, now + 3500)
      const fleeing = pedestrian.fleeing > now
      if (distance < .85 && drive && Math.abs(actorSpeed) > 5 && now - crashAt.current > 1800) { onCrime(1); crashAt.current = now; pedestrian.fleeing = now + 5000 }
      pedestrian.z += pedestrian.direction * (fleeing ? 6.4 : 1.15) * dt
      if (fleeing && distance < 8) pedestrian.x += Math.sign(pedestrian.x - actor.x) * dt * 2.6
      if (pedestrian.z > 120) pedestrian.z = -100
      if (pedestrian.z < -105) pedestrian.z = 110
      root.position.set(pedestrian.x, 0, pedestrian.z)
      root.rotation.y = pedestrian.direction > 0 ? 0 : Math.PI
    })

    police.forEach((officer, index) => {
      const root = policeRoots.current[index]
      if (!root) return
      root.visible = wanted > 0
      if (!wanted) return
      const target = drive ? carPos.current : actor
      const deltaToPlayer = new THREE.Vector3(target.x - officer.x, 0, target.z - officer.z)
      const distance = deltaToPlayer.length()
      if (distance > 6) { deltaToPlayer.normalize(); officer.x += deltaToPlayer.x * dt * (3 + wanted * .28); officer.z += deltaToPlayer.z * dt * (3 + wanted * .28) }
      root.position.set(officer.x, 0, officer.z)
      root.rotation.y = Math.atan2(deltaToPlayer.x, deltaToPlayer.z)
    })

    actorPositions.current.forEach((position, index) => {
      const root = actorRoots.current[index]
      const moving = !drive && index === actorIndex && (key.has("w") || key.has("a") || key.has("s") || key.has("d") || key.has("arrowup") || key.has("arrowdown") || key.has("arrowleft") || key.has("arrowright") || mobile.forward || mobile.reverse || mobile.left || mobile.right)
      actorMotion.current[index].walking = Boolean(moving)
      actorMotion.current[index].running = Boolean(moving && key.has("shift"))
      actorMotion.current[index].jump = index === actorIndex ? jumps.current[index] : 0
      if (!root) return
      root.visible = !drive
      root.position.set(position.x, 0, position.z)
      root.rotation.y = index === actorIndex ? footHeading.current : 0
    })
    if (mainCar.current) { mainCar.current.position.copy(carPos.current); mainCar.current.rotation.y = carHeading.current }
    const focus = drive ? carPos.current : actor
    const heading = drive ? carHeading.current : footHeading.current
    const followDistance = drive ? 8 : 5.6
    const targetCamera = new THREE.Vector3(focus.x - Math.sin(heading) * followDistance, drive ? 4.6 : 3.35, focus.z - Math.cos(heading) * followDistance)
    cameraPosition.current.lerp(targetCamera, 1 - Math.exp(-dt * 4.2))
    cameraLook.current.lerp(new THREE.Vector3(focus.x, drive ? .9 : 1.1 + jumps.current[actorIndex], focus.z), 1 - Math.exp(-dt * 7))
    state.camera.position.copy(cameraPosition.current)
    state.camera.lookAt(cameraLook.current)
    ;(window as Window & { __viceSpeed?: number }).__viceSpeed = speed.current

    mapTimer.current += dt
    if (mapTimer.current > .2) {
      mapTimer.current = 0
      onMapUpdate([
        ...traffic.filter(vehicle => !vehicle.hijacked).map(vehicle => ({ kind: "traffic" as const, x: vehicle.x - focus.x, z: vehicle.z - focus.z })),
        ...police.filter(() => wanted > 0).map(officer => ({ kind: "police" as const, x: officer.x - focus.x, z: officer.z - focus.z })),
      ])
    }
  })

  const actorIndex = active === "JASON" ? 0 : 1
  const actorPosition = actorPositions.current[actorIndex]
  const activeHeading = drive ? carHeading.current : footHeading.current
  return <>
    <color attach="background" args={["#e78791"]} />
    <fog attach="fog" args={["#d77e8c", 72, 190]} />
    <Environment preset="sunset" />
    <ambientLight intensity={1.6} color="#c1b5ff" />
    <directionalLight position={[-25, 35, 18]} intensity={3.1} color="#ffd1a6" castShadow shadow-mapSize={[1024, 1024]} />
    <hemisphereLight args={["#ffa7c7", "#1a2131", 1.1]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.16, 0]} receiveShadow><planeGeometry args={[420, 420]} /><meshStandardMaterial color="#6d6b63" roughness={1} /></mesh>
    <mesh position={[0, -.05, 24]} receiveShadow><boxGeometry args={[8.4, .13, 280]} /><meshStandardMaterial color="#252631" roughness={.93} /></mesh>
    {[-3.5, 3.5].map(x => <mesh key={`edge${x}`} position={[x, .02, 24]}><boxGeometry args={[.12, .02, 280]} /><meshBasicMaterial color="#e2c99e" /></mesh>)}
    {Array.from({ length: 27 }, (_, i) => <mesh key={`dash${i}`} position={[0, .025, -108 + i * 10]}><boxGeometry args={[.14, .02, 4.4]} /><meshBasicMaterial color="#eddbad" /></mesh>)}
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 6, -.005, 24]}><boxGeometry args={[3.4, .07, 280]} /><meshStandardMaterial color="#c5a98f" roughness={.95} /></mesh>
      {Array.from({ length: 15 }, (_, i) => <Palm key={i} position={[side * 8.8, 0, -94 + i * 17]} scale={.82 + i % 3 * .1} />)}
    </group>)}
    {Array.from({ length: 6 }, (_, i) => <group key={`cross-${i}`} position={[0, .02, -70 + i * 38]}><mesh><boxGeometry args={[8.4, .025, 1.2]} /><meshBasicMaterial color="#3c3d45" /></mesh>{Array.from({ length: 8 }, (_, j) => <mesh key={j} position={[-3.5 + j, .02, 0]}><boxGeometry args={[.42, .025, 1.8]} /><meshBasicMaterial color="#f2ead8" /></mesh>)}</group>)}
    {buildings.map((building, index) => <Building key={index} {...building} />)}
    {Array.from({ length: 8 }, (_, i) => <StreetLamp key={i} position={[i % 2 ? 5.7 : -5.7, 0, -82 + Math.floor(i / 2) * 48]} />)}
    <mesh position={[27, -.1, 25]}><boxGeometry args={[15, .08, 300]} /><meshStandardMaterial color="#d4b37d" roughness={1} /></mesh>
    <mesh position={[43, -.13, 25]}><boxGeometry args={[19, .05, 330]} /><meshStandardMaterial color="#1b697b" roughness={.28} metalness={.12} /></mesh>
    {Array.from({ length: 10 }, (_, i) => <mesh key={`wave${i}`} position={[34 + i * 1.8, -.04, -108 + i * 24]}><boxGeometry args={[.045, .012, 13]} /><meshBasicMaterial color="#7ce2df" transparent opacity={.6} /></mesh>)}
    {[-1, 1].map(side => Array.from({ length: 4 }, (_, i) => <Palm key={`beach-${side}-${i}`} position={[side === 1 ? 20 + i % 2 * 2 : -20, 0, -68 + i * 54]} scale={.75} />))}
    <mesh position={[0, 25, 190]}><sphereGeometry args={[22, 32, 24]} /><meshBasicMaterial color="#ffbd8d" toneMapped={false} /></mesh>
    <group ref={mainCar}><CarModel color="#d92754" driver={active} moving={drive} /></group>
    {actorPositions.current.map((_, index) => <group key={`player-${index}`} ref={node => { actorRoots.current[index] = node }}>
      <Avatar variant={index === 0 ? "JASON" : "LUCIA"} walking={false} running={false} jump={0} companion={index !== actorIndex} motion={actorMotion.current[index]} attackPulse={index === actorIndex && weapon === 0 ? shotPulse : 0} />
    </group>)}
    {traffic.map((vehicle, index) => <group key={`traffic-${index}`} ref={node => { trafficRoots.current[index] = node }}><CarModel color={vehicle.color} moving /></group>)}
    {pedestrians.map((pedestrian, index) => <group key={`pedestrian-${index}`} ref={node => { pedestrianRoots.current[index] = node }}><Avatar variant={index % 2 ? "LUCIA" : "JASON"} walking running jump={0} /></group>)}
    {police.map((_, index) => <group key={`police-${index}`} ref={node => { policeRoots.current[index] = node }}><CarModel color="#f1f2f4" police moving /></group>)}
    {!drive && weapon > 0 && <ShotEffect pulse={shotPulse} position={actorPosition} heading={activeHeading} />}
  </>
}

export default function ViceCity() {
  const [drive, setDrive] = useState(true)
  const [active, setActive] = useState("JASON")
  const [weapon, setWeapon] = useState(1)
  const [wanted, setWanted] = useState(0)
  const [blinking, setBlinking] = useState(false)
  const [speed, setSpeed] = useState(0)
  const [mobile, setMobile] = useState<MobileInput>({ forward: false, reverse: false, left: false, right: false })
  const [prompt, setPrompt] = useState("")
  const [shotPulse, setShotPulse] = useState(0)
  const [mapMarkers, setMapMarkers] = useState<Marker[]>([])
  const [aiming, setAiming] = useState(false)
  const [aimScreen, setAimScreen] = useState({ x: 50, y: 50 })
  const aimNdc = useRef(new THREE.Vector2(0, 0))
  const crimeTime = useRef(0)
  const messageTimer = useRef<number | null>(null)
  const setKey = useCallback((key: keyof MobileInput, value: boolean) => setMobile(current => ({ ...current, [key]: value })), [])
  const showMessage = useCallback((message: string) => {
    setPrompt(message)
    if (messageTimer.current) window.clearTimeout(messageTimer.current)
    messageTimer.current = window.setTimeout(() => setPrompt(""), 1900)
  }, [])
  const reportCrime = useCallback((amount = 1) => {
    crimeTime.current = Date.now()
    setBlinking(false)
    setWanted(level => Math.min(5, level + amount))
  }, [])
  const updateMap = useCallback((markers: Marker[]) => setMapMarkers(markers), [])
  const changeWeapon = useCallback((step: number) => setWeapon(current => (current + step + WEAPONS.length) % WEAPONS.length), [])
  const fire = useCallback(() => {
    if (drive) return
    setShotPulse(value => value + 1)
    if (weapon > 0) reportCrime(1)
  }, [drive, reportCrime, weapon])

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      if (event.repeat) return
      const key = event.key.toLowerCase()
      if (key === "c") setActive(value => value === "JASON" ? "LUCIA" : "JASON")
      if (key === "1" || key === "2" || key === "3") setWeapon(Number(key) - 1)
    }
    const wheel = (event: WheelEvent) => { event.preventDefault(); changeWeapon(event.deltaY > 0 ? 1 : -1) }
    window.addEventListener("keydown", handleKeys)
    window.addEventListener("wheel", wheel, { passive: false })
    return () => { window.removeEventListener("keydown", handleKeys); window.removeEventListener("wheel", wheel) }
  }, [changeWeapon])
  useEffect(() => {
    const id = window.setInterval(() => {
      setSpeed(drive ? Math.min(Math.round(Math.abs((window as Window & { __viceSpeed?: number }).__viceSpeed ?? 0) * 3.6), 196) : 0)
      if (wanted > 0 && Date.now() - crimeTime.current > 14000) {
        setBlinking(Math.floor(Date.now() / 360) % 2 === 0)
        if (Date.now() - crimeTime.current > 18000) {
          setWanted(level => Math.max(0, level - 1))
          crimeTime.current = Date.now()
          setBlinking(false)
        }
      }
    }, 180)
    return () => window.clearInterval(id)
  }, [drive, wanted])
  useEffect(() => () => { if (messageTimer.current) window.clearTimeout(messageTimer.current) }, [])

  return <main className={`game-shell ${drive ? "car-mode" : ""}`} onPointerMove={event => { if (event.target instanceof HTMLCanvasElement) { const rect = event.target.getBoundingClientRect(); aimNdc.current.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height * 2 - 1)); setAimScreen({ x: (event.clientX - rect.left) / rect.width * 100, y: (event.clientY - rect.top) / rect.height * 100 }); setAiming(true) } }} onPointerDown={event => { if (event.target instanceof HTMLCanvasElement && !drive) fire() }}>
    <div className="canvas-wrap"><Canvas shadows camera={{ position: [0, 5, -10], fov: 58 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}><World drive={drive} active={active} mobile={mobile} weapon={weapon} wanted={wanted} shotPulse={shotPulse} aimNdc={aimNdc.current} aiming={aiming} onDriveChange={setDrive} onCrime={reportCrime} onMessage={showMessage} onMapUpdate={updateMap} /></Canvas></div>
    <div className="fade-edge" />
    {!drive && weapon > 0 && <div className="aim-reticle" style={{ left: `${aimScreen.x}%`, top: `${aimScreen.y}%` }} aria-hidden="true"><span /></div>}
    <header className="topbar">
      <div className="brand"><div className="brand-mark">✳</div><div className="brand-copy"><div className="brand-title">NEON COAST</div><div className="brand-sub">LEONIDA • 1986</div></div></div>
      <div className="hud-stack"><div className="top-actions"><div className="top-chip mission-tag">FREE ROAM</div><div className="top-chip hide-mobile">MIAMI, FL</div><div className="top-chip">18:42&nbsp; ◷</div></div>
        <div className="wanted-weapon"><div className={`wanted-stars ${blinking ? "blinking" : ""}`} aria-label={`Nivel de búsqueda: ${wanted} de 5 estrellas`}>{Array.from({ length: 5 }, (_, index) => <span key={index} className={index < wanted ? "wanted-active" : ""}>★</span>)}</div>
          <div className="weapon-selector" aria-label="Selector de armas"><span className="weapon-wheel">RUEDA · 1 2 3</span>{WEAPONS.map((name, index) => <button key={name} className={`weapon-button ${weapon === index ? "selected" : ""}`} aria-pressed={weapon === index} onClick={() => setWeapon(index)}>{index + 1}&nbsp; {name}</button>)}</div>
        </div>
      </div>
    </header>
    <div className="character-switch"><button className={`switch-btn ${active === "JASON" ? "active" : ""}`} aria-pressed={active === "JASON"} onClick={() => setActive("JASON")}>01&nbsp; JASON</button><button className={`switch-btn ${active === "LUCIA" ? "active" : ""}`} aria-pressed={active === "LUCIA"} onClick={() => setActive("LUCIA")}>02&nbsp; LUCIA</button></div>
    <div className="mode-pill">{drive ? `● VEHÍCULO · ${active}` : `● A PIE · ${active}`}</div>
    <aside className="left-rail"><span className="chapter">VICE CITY · OCEAN DRIVE</span><span className="side-line" /></aside>
    {prompt && <div className="prompt" role="status">{prompt}</div>}
    <nav className="mobile-controls" aria-label="Controles táctiles">
      {([ ["left", "Mover a la izquierda", "◀"], ["forward", "Avanzar", "▲"], ["reverse", "Retroceder", "▼"], ["right", "Mover a la derecha", "▶"] ] as const).map(([key, label, symbol]) => <button key={key} aria-label={label} onPointerDown={event => { event.preventDefault(); setKey(key, true) }} onPointerUp={() => setKey(key, false)} onPointerCancel={() => setKey(key, false)} onPointerLeave={() => setKey(key, false)}>{symbol}</button>)}
      <button className="wide" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }))}>E · AUTO</button><button className="wide" onClick={() => setActive(value => value === "JASON" ? "LUCIA" : "JASON")}>C · CAMBIAR</button><button className="wide" onClick={fire}>DISPARAR</button>
    </nav>
    <footer className="bottom-ui"><div className="location"><div className="location-kicker">Vice City · Leonida</div><div className="location-name">OCEAN DRIVE</div><div className="location-detail">SOUTH BEACH&nbsp; / &nbsp;SUNSET DISTRICT</div></div>
      <div className="center-controls"><span className="control-key"><i className="keycap">W</i><i className="keycap">A</i><i className="keycap">S</i><i className="keycap">D</i> MOVER</span><span className="control-key"><i className="keycap">E</i> ENTRAR / ROBAR</span><span className="control-key"><i className="keycap">C</i> CAMBIAR</span><span className="control-key"><i className="keycap">SHIFT</i> CORRER / DERRAPE</span><span className="control-key"><i className="keycap">SPACE</i> SALTAR</span></div>
      <div className="right-hud"><div className="minimap" aria-label="Minimapa en tiempo real de Vice City"><div className="map-water"/><div className="map-road horizontal"/><div className="map-road vertical"/><div className="map-block" style={{ left: "12%", top: "17%", width: "20%", height: "24%" }}/><div className="map-block" style={{ right: "12%", bottom: "14%", width: "21%", height: "22%" }}/><div className="map-label">VICE CITY</div>{mapMarkers.map((marker, index) => <span key={`${marker.kind}-${index}`} className={`map-marker ${marker.kind}`} style={{ left: `${Math.max(8, Math.min(92, 50 + marker.x * 1.8))}%`, top: `${Math.max(12, Math.min(88, 50 + marker.z * 1.15))}%` }} />)}<div className="map-player"/></div><div className="speed-card"><div><span className="speed-number">{String(speed).padStart(2, "0")}</span><span className="speed-unit">KM/H</span></div><div className="speed-label">{drive ? "SPORT · DRIVE" : `${active} · WALK`}</div></div></div>
    </footer>
  </main>
}

declare global { interface Window { __viceSpeed?: number } }
