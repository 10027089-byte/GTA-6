"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { Environment } from "@react-three/drei"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"

type Props = { drive: boolean; active: string; mobile: { forward: boolean; reverse: boolean; left: boolean; right: boolean } }

function Palm({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const leaves = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4)
  return <group position={position} scale={scale}>
    <mesh position={[0, 2.1, 0]} castShadow><cylinderGeometry args={[.12, .2, 4.2, 7]} /><meshStandardMaterial color="#76523e" roughness={1} /></mesh>
    {leaves.map((angle, i) => <group key={i} position={[0, 4.05, 0]} rotation={[.13, angle, .25]}>
      <mesh position={[0, .65, 0]} rotation={[0, 0, -.13]} castShadow><coneGeometry args={[.18, 1.6, 5]} /><meshStandardMaterial color={i % 2 ? "#277261" : "#39866c"} roughness={.9} /></mesh>
    </group>)}
  </group>
}

function Building({ position, size, color, accent, seed }: { position: [number, number, number]; size: [number, number, number]; color: string; accent: string; seed: number }) {
  const windows = []
  for (let y = 0; y < Math.floor(size[1] / 1.25); y++) for (let x = 0; x < Math.floor(size[0] / 1.25); x++) windows.push([x, y])
  return <group position={position}>
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.62} /></mesh>
    <mesh position={[0, size[1] + .13, 0]}><boxGeometry args={[size[0] + .2, .22, size[2] + .2]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.7} /></mesh>
    {windows.map(([x, y]) => <mesh key={`${x}-${y}`} position={[-size[0] / 2 + .62 + x * 1.25, .75 + y * 1.25, size[2] / 2 + .012]}>
      <planeGeometry args={[.48, .63]} /><meshBasicMaterial color={(x * 11 + y * 7 + seed) % 5 === 0 ? "#4de2df" : (x * 5 + y * 3 + seed) % 3 === 0 ? "#fcae75" : "#ffdfb0"} toneMapped={false} /></mesh>)}
    <mesh position={[0, size[1] * .19, size[2] / 2 + .018]}><planeGeometry args={[size[0] * .42, .45]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>
  </group>
}

function Car({ position, rotation, onTop }: { position: [number, number, number]; rotation: number; onTop: boolean }) {
  const wheelRefs = useRef<THREE.Group[]>([])
  const body = useRef<THREE.Group>(null)
  useFrame((_, delta) => { if (body.current) body.current.position.y = .04 + Math.sin(Date.now() * .002) * .012; wheelRefs.current.forEach(w => { if (w) w.rotation.x -= delta * (onTop ? 5 : .18) }) })
  return <group position={position} rotation={[0, rotation, 0]}>
    <group ref={body}>
      <mesh position={[0, .56, 0]} castShadow><boxGeometry args={[1.85, .48, 3.65]} /><meshStandardMaterial color="#d92754" metalness={.68} roughness={.23} /></mesh>
      <mesh position={[0, .91, -.12]} castShadow><boxGeometry args={[1.52, .54, 1.72]} /><meshStandardMaterial color="#a7254a" metalness={.6} roughness={.22} /></mesh>
      <mesh position={[0, 1.02, -.12]}><boxGeometry args={[1.43, .38, 1.61]} /><meshStandardMaterial color="#152334" metalness={.5} roughness={.18} transparent opacity={.82} /></mesh>
      <mesh position={[0, .36, 1.84]}><boxGeometry args={[1.42, .22, .08]} /><meshStandardMaterial color="#ffe9ba" emissive="#ffbb66" emissiveIntensity={4} toneMapped={false} /></mesh>
      {[ -.57, .57 ].map((x) => <mesh key={x} position={[x, .34, -1.85]}><boxGeometry args={[.4, .19, .08]} /><meshBasicMaterial color="#ff334f" toneMapped={false} /></mesh>)}
      {[[-1, .38, 1.12], [1, .38, 1.12], [-1, .38, -1.13], [1, .38, -1.13]].map((p, i) => <group key={i} ref={el => { if (el) wheelRefs.current[i] = el }} position={p as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow><cylinderGeometry args={[.38, .38, .23, 16]} /><meshStandardMaterial color="#171820" roughness={.95} /></mesh>
        <mesh><cylinderGeometry args={[.21, .21, .24, 12]} /><meshStandardMaterial color="#b9aab1" metalness={.8} roughness={.23} /></mesh>
      </group>)}
      <mesh position={[0, .23, 0]}><boxGeometry args={[1.65, .08, 3.35]} /><meshBasicMaterial color="#e93374" /></mesh>
    </group>
  </group>
}

function Person({ position, active, drive, variant }: { position: [number, number, number]; active: boolean; drive: boolean; variant: string }) {
  const group = useRef<THREE.Group>(null)
  const legs = useRef<THREE.Group[]>([])
  const arms = useRef<THREE.Group[]>([])
  const lucia = variant === "LUCIA"
  useFrame(({ clock }) => {
    if (!group.current) return
    const moving = active && !drive
    const t = clock.elapsedTime * (moving ? 9 : 1.5)
    group.current.position.y = moving ? Math.abs(Math.sin(t)) * .07 : 0
    legs.current.forEach((leg, i) => { if (leg) leg.rotation.x = moving ? Math.sin(t + i * Math.PI) * .55 : 0 })
    arms.current.forEach((arm, i) => { if (arm) arm.rotation.x = moving ? Math.sin(t + (i + 1) * Math.PI) * .42 : 0 })
  })
  return <group ref={group} position={position}>
    <mesh position={[0, .92, 0]} castShadow><capsuleGeometry args={[.25, .5, 5, 8]} /><meshStandardMaterial color={lucia ? "#241f2a" : "#eee9df"} roughness={.8} /></mesh>
    <mesh position={[0, 1.57, 0]} castShadow><sphereGeometry args={[.23, 14, 12]} /><meshStandardMaterial color={lucia ? "#bd8064" : "#d3a083"} roughness={.85} /></mesh>
    {lucia ? <mesh position={[0, 1.8, -.04]}><sphereGeometry args={[.25, 12, 8]} /><meshStandardMaterial color="#211822" /></mesh> : <group position={[0, 1.79, -.07]} rotation={[.35, 0, 0]}><mesh><boxGeometry args={[.43, .1, .44]} /><meshStandardMaterial color="#e4d5ca" /></mesh><mesh position={[0, -.04, -.22]}><boxGeometry args={[.43, .08, .19]} /><meshStandardMaterial color="#bd533f" /></mesh></group>}
    {[ -.13, .13 ].map((x, i) => <group key={x} ref={el => { if (el) legs.current[i] = el }} position={[x, .56, 0]}><mesh position={[0, -.27, 0]} castShadow><capsuleGeometry args={[.11, .48, 4, 7]} /><meshStandardMaterial color={lucia ? "#25304a" : "#66717b"} /></mesh><mesh position={[0, -.57, .04]} castShadow><boxGeometry args={[.2, .12, .36]} /><meshStandardMaterial color="#17171d" /></mesh></group>)}
    {[ -.32, .32 ].map((x, i) => <group key={x} ref={el => { if (el) arms.current[i] = el }} position={[x, 1.18, 0]}><mesh position={[0, -.22, 0]} castShadow><capsuleGeometry args={[.09, .43, 4, 7]} /><meshStandardMaterial color={lucia ? "#bd8064" : "#d3a083"} /></mesh></group>)}
  </group>
}

function World({ drive, active, mobile }: Props) {
  const posRef = useRef(new THREE.Vector3(0, 0, 2))
  const carRig = useRef<THREE.Group>(null)
  const personRig = useRef<THREE.Group>(null)
  const carPos = useRef(new THREE.Vector3(0, 0, 0))
  const carRotation = useRef(0)
  const speed = useRef(0)
  const keys = useRef<Set<string>>(new Set())
  const cameraTarget = useRef(new THREE.Vector3())
  const lookTarget = useRef(new THREE.Vector3())
  const cameraOffset = useRef(new THREE.Vector3())
  const obstacleBoxes = useMemo(() => {
    const boxes: THREE.Box3[] = []
    for (let row = 0; row < 6; row++) for (const side of [-1, 1]) {
      const index = row * 2 + (side === 1 ? 1 : 0)
      const h = 9 + (index * 7 % 14)
      const w = 5 + (index * 3 % 5)
      const z = (row - 1) * 11
      const x = side * (10 + w / 2 + row % 2 * 2)
      boxes.push(new THREE.Box3(new THREE.Vector3(x - w / 2 - .6, 0, z - 3.1), new THREE.Vector3(x + w / 2 + .6, h, z + 3.1)))
    }
    return boxes
  }, [])
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault(); keys.current.add(e.key.toLowerCase()) }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    window.addEventListener("keydown", down); window.addEventListener("keyup", up)
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up) }
  }, [])
  useFrame((state, delta) => {
    const dt = Math.min(delta, .04)
    const k = keys.current
    if (drive) {
      window.__viceSpeed = speed.current
      if (k.has("w") || k.has("arrowup") || mobile.forward) speed.current = Math.min(speed.current + dt * 13, 29)
      else if (k.has("s") || k.has("arrowdown") || mobile.reverse) speed.current = Math.max(speed.current - dt * 17, -8)
      else speed.current *= Math.max(0, 1 - dt * 1.15)
      const steering = (k.has("a") || k.has("arrowleft") || mobile.left ? 1 : 0) - (k.has("d") || k.has("arrowright") || mobile.right ? 1 : 0)
      const drifting = k.has("shift")
      if (drifting) speed.current *= Math.max(0, 1 - dt * .32)
      carRotation.current += steering * dt * (drifting ? 2.15 : 1.35 + Math.min(Math.abs(speed.current) / 18, 1)) * Math.sign(speed.current || 1)
      const next = carPos.current.clone().add(new THREE.Vector3(Math.sin(carRotation.current), 0, Math.cos(carRotation.current)).multiplyScalar(speed.current * dt))
      const blocked = obstacleBoxes.some(b => b.containsPoint(new THREE.Vector3(next.x, 1, next.z)))
      if (!blocked && Math.abs(next.x) < 24) carPos.current.copy(next)
      else speed.current *= -.18
      posRef.current.copy(carPos.current).add(new THREE.Vector3(-Math.sin(carRotation.current) * 2.2, 0, -Math.cos(carRotation.current) * 2.2))
    } else {
      speed.current *= Math.max(0, 1 - dt * 5)
      const forward = (k.has("w") || k.has("arrowup") || mobile.forward ? 1 : 0) - (k.has("s") || k.has("arrowdown") || mobile.reverse ? 1 : 0)
      const side = (k.has("a") || k.has("arrowleft") || mobile.left ? 1 : 0) - (k.has("d") || k.has("arrowright") || mobile.right ? 1 : 0)
      const direction = new THREE.Vector3(side, 0, -forward).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraTarget.current.y)
      const next = posRef.current.clone().addScaledVector(direction, dt * 5.3)
      if (!obstacleBoxes.some(b => b.containsPoint(new THREE.Vector3(next.x, 1, next.z)))) posRef.current.copy(next)
      if (direction.lengthSq() > 0) posRef.current.y = 0
    }
    const focus = drive ? carPos.current : posRef.current
    lookTarget.current.lerp(new THREE.Vector3(focus.x, 1, focus.z), 1 - Math.exp(-dt * 8))
    const heading = drive ? carRotation.current : cameraTarget.current.y
    cameraOffset.current.set(Math.sin(heading) * (drive ? -8 : -5.3), drive ? 4.5 : 3.1, Math.cos(heading) * (drive ? -8 : -5.3))
    cameraTarget.current.lerp(new THREE.Vector3(focus.x, 0, focus.z).add(cameraOffset.current), 1 - Math.exp(-dt * 4.2))
    state.camera.position.copy(cameraTarget.current)
    state.camera.lookAt(lookTarget.current)
    if (carRig.current) {
      carRig.current.position.copy(carPos.current)
      carRig.current.rotation.y = carRotation.current
    }
    if (personRig.current) personRig.current.position.set(posRef.current.x, 0, posRef.current.z)
  })
  const buildings = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, width = 5 + (i * 3 % 5), height = 9 + (i * 7 % 14)
    return { position: [side * (10 + width / 2 + row % 2 * 2), 0, (row - 1) * 11] as [number, number, number], size: [width, height, 5.8] as [number, number, number], color: ["#38344f", "#494052", "#38505a", "#68505c"][i % 4], accent: i % 2 ? "#ff4b85" : "#42d8db", seed: i }
  }), [])
  return <>
    <color attach="background" args={["#e78791"]} />
    <fog attach="fog" args={["#d77e8c", 62, 155]} />
    <Environment preset="sunset" />
    <ambientLight intensity={1.65} color="#c1b5ff" />
    <directionalLight position={[-25, 35, 18]} intensity={3.2} color="#ffd1a6" castShadow shadow-mapSize={[1024, 1024]} />
    <hemisphereLight args={["#ffa7c7", "#1a2131", 1.2]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.12, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#777568" roughness={1} /></mesh>
    <mesh position={[0, -.055, -4]} receiveShadow><boxGeometry args={[8.2, .12, 210]} /><meshStandardMaterial color="#252631" roughness={.93} /></mesh>
    {[-3.45, 3.45].map(x => <mesh key={`line${x}`} position={[x, .015, -4]}><boxGeometry args={[.12, .015, 210]} /><meshBasicMaterial color="#e2c99e" /></mesh>)}
    {Array.from({ length: 21 }, (_, i) => <mesh key={`dash${i}`} position={[0, .02, 94 - i * 10]}><boxGeometry args={[.14, .02, 4.2]} /><meshBasicMaterial color="#eddbad" /></mesh>)}
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 6, -.005, -4]}><boxGeometry args={[3.3, .06, 210]} /><meshStandardMaterial color="#c4a990" roughness={.95} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <Palm key={i} position={[side * (8.8 + (i % 2) * .3), 0, 45 - i * 12]} scale={.8 + (i % 3) * .1} />)}
    </group>)}
    {buildings.map((b, i) => <Building key={i} {...b} />)}
    <mesh position={[0, 25, -120]}><sphereGeometry args={[22, 32, 24]} /><meshBasicMaterial color="#ffbd8d" toneMapped={false} /></mesh>
    <group ref={carRig}><Car position={[0, 0, 0]} rotation={0} onTop={drive} /></group>
    <group ref={personRig}><Person position={[0, 0, 0]} active={!drive} drive={drive} variant={active} /></group>
  </>
}

export default function ViceCity() {
  const [drive, setDrive] = useState(true)
  const [active, setActive] = useState("JASON")
  const [speed, setSpeed] = useState(0)
  const [mobile, setMobile] = useState({ forward: false, reverse: false, left: false, right: false })
  const [prompt, setPrompt] = useState("")
  const setKey = useCallback((key: keyof typeof mobile, value: boolean) => setMobile(s => ({ ...s, [key]: value })), [])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key.toLowerCase() === "e") { setDrive(v => !v); setPrompt(drive ? "HAS BAJADO DEL VEHÍCULO" : "TE HAS SUBIDO AL VEHÍCULO"); window.setTimeout(() => setPrompt(""), 1800) }
      if (e.key.toLowerCase() === "c") setActive(v => v === "JASON" ? "LUCIA" : "JASON")
    }
    window.addEventListener("keydown", down); return () => window.removeEventListener("keydown", down)
  }, [drive])
  useEffect(() => {
    const id = window.setInterval(() => setSpeed(drive ? Math.min(Math.round(Math.abs(window.__viceSpeed ?? 0) * 3.6), 196) : 0), 100)
    return () => window.clearInterval(id)
  }, [drive])
  return <main className={`game-shell ${drive ? "car-mode" : ""}`}>
    <div className="canvas-wrap"><Canvas shadows camera={{ position: [0, 5, 10], fov: 58 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}><World drive={drive} active={active} mobile={mobile} /></Canvas></div>
    <div className="fade-edge" />
    <header className="topbar"><div className="brand"><div className="brand-mark">✳</div><div className="brand-copy"><div className="brand-title">NEON COAST</div><div className="brand-sub">LEONIDA • 1986</div></div></div><div className="top-actions"><div className="top-chip mission-tag">FREE ROAM</div><div className="top-chip hide-mobile">MIAMI, FL</div><div className="top-chip">18:42&nbsp; ◷</div></div></header>
    <div className="character-switch"><button className={`switch-btn ${active === "JASON" ? "active" : ""}`} onClick={() => setActive("JASON")}>01&nbsp; JASON</button><button className={`switch-btn ${active === "LUCIA" ? "active" : ""}`} onClick={() => setActive("LUCIA")}>02&nbsp; LUCIA</button></div>
    <div className="mode-pill">{drive ? "● VEHÍCULO" : "● A PIE"}</div>
    <aside className="left-rail"><span className="chapter">VICE CITY · OCEAN DRIVE</span><span className="side-line" /></aside>
    {prompt && <div className="prompt" role="status">{prompt}</div>}
    <nav className="mobile-controls" aria-label="Controles táctiles"><button aria-label="Girar a la izquierda" onTouchStart={() => setKey("left", true)} onTouchEnd={() => setKey("left", false)} onClick={() => setKey("left", !mobile.left)}>◀</button><button aria-label="Avanzar" onTouchStart={() => setKey("forward", true)} onTouchEnd={() => setKey("forward", false)} onClick={() => setKey("forward", !mobile.forward)}>▲</button><button aria-label="Retroceder" onTouchStart={() => setKey("reverse", true)} onTouchEnd={() => setKey("reverse", false)} onClick={() => setKey("reverse", !mobile.reverse)}>▼</button><button aria-label="Girar a la derecha" onTouchStart={() => setKey("right", true)} onTouchEnd={() => setKey("right", false)} onClick={() => setKey("right", !mobile.right)}>▶</button><button className="wide" onClick={() => setDrive(v => !v)}>E · AUTO</button><button className="wide" onClick={() => setActive(v => v === "JASON" ? "LUCIA" : "JASON")}>C · CAMBIAR</button></nav>
    <footer className="bottom-ui"><div className="location"><div className="location-kicker">Vice City · Leonida</div><div className="location-name">OCEAN DRIVE</div><div className="location-detail">SOUTH BEACH&nbsp; / &nbsp;SUNSET DISTRICT</div></div><div className="center-controls"><span className="control-key"><i className="keycap">W</i><i className="keycap">A</i><i className="keycap">S</i><i className="keycap">D</i> MOVER</span><span className="control-key"><i className="keycap">E</i> ENTRAR / SALIR</span><span className="control-key"><i className="keycap">C</i> CAMBIAR</span><span className="control-key"><i className="keycap">SHIFT</i> DERRAPE</span></div><div className="right-hud"><div className="minimap" aria-label="Minimapa de la ciudad"><div className="map-water"/><div className="map-road horizontal"/><div className="map-road vertical"/><div className="map-block" style={{ left: 15, top: 17, width: 23, height: 25 }}/><div className="map-block" style={{ right: 17, bottom: 18, width: 23, height: 20 }}/><div className="map-label">VICE CITY</div><div className="map-player"/></div><div className="speed-card"><div><span className="speed-number">{String(speed).padStart(2, "0")}</span><span className="speed-unit">KM/H</span></div><div className="speed-label">{drive ? "SPORT · DRIVE" : active + " · WALK"}</div></div></div></footer>
  </main>
}

declare global { interface Window { __viceSpeed?: number } }
