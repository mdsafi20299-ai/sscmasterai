import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";

type Props = { lane?: number; step?: number; title?: string; vehicle?: "car" | "bike" };

const towers = [
  { x: -10, z: -8, w: 3.4, h: 14, d: 3.2, color: "#27364c" },
  { x: 10, z: -13, w: 3.8, h: 18, d: 3.5, color: "#34465b" },
  { x: -13, z: -25, w: 4.2, h: 22, d: 4, color: "#263d52" },
  { x: 13, z: -30, w: 4.5, h: 16, d: 4, color: "#3b405a" },
  { x: -8, z: -43, w: 3.6, h: 12, d: 3.4, color: "#30475e" },
  { x: 8, z: -47, w: 4.1, h: 20, d: 3.8, color: "#26364b" },
];

function Building({ x, z, w, h, d, color, night }: typeof towers[number] & { night: boolean }) {
  const windows = useMemo(() => Array.from({ length: Math.floor(h / 1.35) }, (_, row) => row), [h]);
  return <group position={[x, h / 2, z]}>
    <mesh castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.72} metalness={0.22} /></mesh>
    {windows.map((row) => Array.from({ length: Math.max(2, Math.floor(w / 0.75)) }, (_, col) => (
      <mesh key={row + "-" + col} position={[-w / 2 + 0.48 + col * 0.72, -h / 2 + 0.8 + row * 1.35, d / 2 + 0.012]}>
        <planeGeometry args={[0.34, 0.62]} />
        <meshStandardMaterial color={night ? "#ffe5a3" : "#8fc5dd"} emissive={night ? "#f59e0b" : "#1d4b64"} emissiveIntensity={night ? 1.1 : 0.12} />
      </mesh>
    )))}
    <mesh position={[0, h / 2 + 0.12, 0]}><boxGeometry args={[w * 0.82, 0.24, d * 0.82]} /><meshStandardMaterial color="#64748b" metalness={0.7} /></mesh>
  </group>;
}

function Car({ position, color, player = false, lane = 1, step = 0 }: { position: [number, number, number]; color: string; player?: boolean; lane?: number; step?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    if (player) {
      ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, (lane - 1) * 2.15, 7, 1 / 60);
      ref.current.position.y = 0.34 + Math.sin(clock.elapsedTime * 7) * 0.018;
      ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, (lane - 1) * -0.08, 5, 1 / 60);
    } else ref.current.position.z = position[2] + Math.sin(clock.elapsedTime * 0.25 + step) * 0.8;
  });
  return <group ref={ref} position={position}>
    <mesh castShadow position={[0, 0.48, 0]}><boxGeometry args={[1.62, 0.55, 2.75]} /><meshPhysicalMaterial color={color} metalness={0.78} roughness={0.24} clearcoat={0.9} /></mesh>
    <mesh castShadow position={[0, 0.91, -0.18]}><boxGeometry args={[1.25, 0.48, 1.28]} /><meshPhysicalMaterial color="#102235" metalness={0.55} roughness={0.12} transmission={0.12} /></mesh>
    {[-0.62, 0.62].flatMap((x) => [-0.88, 0.88].map((z) => <group key={x + ":" + z} position={[x, 0.3, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.29, 0.29, 0.18, 20]} /><meshStandardMaterial color="#101820" roughness={0.92} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.19, 16]} /><meshStandardMaterial color="#94a3b8" metalness={0.8} /></mesh>
    </group>))}
    {[-0.53, 0.53].map((x) => <mesh key={x} position={[x, 0.55, 1.39]}><boxGeometry args={[0.3, 0.16, 0.04]} /><meshStandardMaterial color="#ff334f" emissive="#ff102f" emissiveIntensity={player ? 2.8 : 1.1} /></mesh>)}
    {[-0.52, 0.52].map((x) => <mesh key={x} position={[x, 0.58, -1.39]}><boxGeometry args={[0.28, 0.14, 0.04]} /><meshStandardMaterial color="#fff2c4" emissive="#ffd36b" emissiveIntensity={1.7} /></mesh>)}
  </group>;
}

function Bike({ lane, step }: { lane: number; step: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, (lane - 1) * 2.15, 7, 1 / 60);
    ref.current.position.y = 0.08 + Math.sin(clock.elapsedTime * 7) * 0.018;
    ref.current.rotation.z = THREE.MathUtils.damp(ref.current.rotation.z, (lane - 1) * -0.09, 5, 1 / 60);
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 1.2 + step) * 0.018;
  });
  return <group ref={ref} position={[0, 0.35, 7]}>
    {[-0.92, 0.92].map((z) => <group key={z} position={[0, 0.42, z]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><torusGeometry args={[0.39, 0.095, 12, 24]} /><meshStandardMaterial color="#111827" roughness={0.86} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 0.16, 16]} /><meshStandardMaterial color="#94a3b8" metalness={0.85} /></mesh>
    </group>)}
    <mesh position={[0, 0.83, 0]} rotation={[0, 0, -0.08]} castShadow><capsuleGeometry args={[0.16, 1.12, 5, 10]} /><meshPhysicalMaterial color="#06b6d4" metalness={0.72} roughness={0.25} clearcoat={0.95} /></mesh>
    <mesh position={[0, 1.05, -0.1]} castShadow><boxGeometry args={[0.42, 0.2, 0.52]} /><meshPhysicalMaterial color="#0f172a" metalness={0.65} roughness={0.25} /></mesh>
    <mesh position={[0, 1.19, 0.02]} castShadow><sphereGeometry args={[0.23, 18, 14]} /><meshPhysicalMaterial color="#e2e8f0" metalness={0.65} roughness={0.18} /></mesh>
    <mesh position={[0, 1.4, -0.28]} castShadow><capsuleGeometry args={[0.2, 0.5, 4, 8]} /><meshStandardMaterial color="#172554" roughness={0.55} /></mesh>
    <mesh position={[0, 1.63, -0.3]}><sphereGeometry args={[0.17, 16, 12]} /><meshStandardMaterial color="#cbd5e1" metalness={0.45} /></mesh>
    <mesh position={[0, 1.65, -0.45]}><boxGeometry args={[0.25, 0.06, 0.04]} /><meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.8} /></mesh>
    <mesh position={[0, 0.9, 1.0]}><boxGeometry args={[0.32, 0.12, 0.05]} /><meshStandardMaterial color="#fb334f" emissive="#fb334f" emissiveIntensity={2.2} /></mesh>
  </group>;
}

function StreetLamp({ x, z, night }: { x: number; z: number; night: boolean }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 3.1, 0]}><cylinderGeometry args={[0.07, 0.1, 6.2, 8]} /><meshStandardMaterial color="#526273" metalness={0.8} /></mesh>
    <mesh position={[-0.5, 6.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 1.05, 8]} /><meshStandardMaterial color="#526273" metalness={0.8} /></mesh>
    <mesh position={[-1, 6.05, 0]}><boxGeometry args={[0.52, 0.12, 0.28]} /><meshStandardMaterial color="#fff0bd" emissive="#ffc85c" emissiveIntensity={night ? 3.2 : 0.25} /></mesh>
    {night && <pointLight position={[-1, 5.7, 0]} color="#ffca72" intensity={10} distance={9} />}
  </group>;
}

function CityScene({ lane, step, night, vehicle }: { lane: number; step: number; night: boolean; vehicle: "car" | "bike" }) {
  const roadRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (roadRef.current) roadRef.current.position.z = (clock.elapsedTime * 4.5) % 8; });
  return <>
    <color attach="background" args={[night ? "#07111f" : "#9bbbd0"]} />
    <fog attach="fog" args={[night ? "#07111f" : "#9bbbd0", 26, 95]} />
    <ambientLight intensity={night ? 0.42 : 1.15} />
    <directionalLight position={[12, 22, 10]} intensity={night ? 1.15 : 2.6} color={night ? "#b9d8ff" : "#fff0d8"} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
    {night && <hemisphereLight args={["#6c91c2", "#101827", 0.7]} />}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -24]} receiveShadow><planeGeometry args={[100, 150]} /><meshStandardMaterial color={night ? "#111d2c" : "#687c83"} roughness={1} /></mesh>
    <group ref={roadRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow><planeGeometry args={[10, 150]} /><meshStandardMaterial color={night ? "#252c38" : "#343e49"} roughness={0.88} /></mesh>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 1.7, 0.015, -30]}><boxGeometry args={[0.07, 0.025, 150]} /><meshStandardMaterial color="#e7e8dc" /></mesh>)}
      {Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[0, 0.02, -70 + i * 6]}><boxGeometry args={[0.12, 0.03, 3]} /><meshStandardMaterial color="#f8fafc" emissive={night ? "#64748b" : "#000000"} emissiveIntensity={0.15} /></mesh>)}
    </group>
    {towers.map((tower) => <Building key={tower.x + ":" + tower.z} {...tower} night={night} />)}
    {Array.from({ length: 8 }, (_, i) => <StreetLamp key={i} x={i % 2 ? 6.2 : -6.2} z={-5 - i * 8} night={night} />)}
    <group position={[-6.8, 5.5, -22]} rotation={[0, 0.12, 0]}>
      <mesh><boxGeometry args={[3.2, 1.25, 0.18]} /><meshStandardMaterial color="#0c2436" emissive="#075985" emissiveIntensity={night ? 0.7 : 0.2} /></mesh>
      <mesh position={[0, 0, 0.11]}><planeGeometry args={[2.85, 0.9]} /><meshBasicMaterial color={night ? "#67e8f9" : "#082f49"} /></mesh>
    </group>
    <Car position={[-2.1, 0, -17]} color="#f59e0b" step={step + 1} />
    <Car position={[2.1, 0, -29]} color="#2563eb" step={step + 2} />
    <Car position={[0, 0, -43]} color="#16a34a" step={step + 3} />
    {vehicle === "bike" ? <Bike lane={lane} step={step} /> : <Car position={[0, 0.35, 7]} color="#e11d48" player lane={lane} step={step} />}
    <ContactShadows position={[0, -0.08, 4]} opacity={night ? 0.42 : 0.22} scale={18} blur={2.4} far={8} />
    {night && <pointLight position={[0, 4, 7]} color="#ef4444" intensity={8} distance={12} />}
  </>;
}

export default function CityRacingWorld3D({ lane = 1, step = 0, title, vehicle = "car" }: Props) {
  const [night, setNight] = useState(true);
  return <div className="relative h-[min(58vh,520px)] min-h-[320px] w-full overflow-hidden rounded-2xl border border-cyan-200/20 bg-slate-950 shadow-[0_24px_70px_rgba(2,8,23,.55)]" aria-label={title ?? "Cinematic 3D city racing world"}>
    <Canvas shadows dpr={[1, 1.6]} gl={{ antialias: true, alpha: false }} camera={{ position: [0, 6.1, 13.5], fov: 47 }}>
      <PerspectiveCamera makeDefault position={[0, 6.1, 13.5]} fov={47} />
      <CityScene lane={lane} step={step} night={night} vehicle={vehicle} />
    </Canvas>
    <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-cyan-200/25 bg-slate-950/75 px-3 py-1 text-[9px] font-black tracking-[.18em] text-cyan-100 backdrop-blur">NEON METROPOLIS · REALTIME 3D</div>
    <button type="button" onClick={() => setNight((value) => !value)} className="absolute right-3 top-3 rounded-full border border-white/20 bg-slate-950/80 px-3 py-2 text-[10px] font-bold text-white backdrop-blur hover:bg-slate-800" aria-label="Toggle day and night mode">{night ? "☀ Day Mode" : "☾ Night Mode"}</button>
    <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-slate-950/70 px-2 py-1 text-[9px] font-semibold text-white/75 backdrop-blur">PBR MATERIALS · HDR LIGHTING · CITY TRAFFIC</div>
  </div>;
}
