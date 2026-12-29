import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import * as THREE from "three";

type ArcadeWorld3DProps = {
  mode: "runner" | "jet" | "duel";
  lane?: number;
  step?: number;
  title?: string;
};

function House({ position, color, scale = 1 }: { position: [number, number, number]; color: string; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 1.6, 1.5]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.35, 0.9, 4]} />
        <meshStandardMaterial color="#26334d" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.55, 0.77]}>
        <boxGeometry args={[0.38, 0.75, 0.04]} />
        <meshStandardMaterial color="#8be9fd" emissive="#155e75" emissiveIntensity={0.45} />
      </mesh>
      {[-0.52, 0.52].map((x) => <mesh key={x} position={[x, 1, 0.77]}>
        <boxGeometry args={[0.3, 0.32, 0.04]} />
        <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={0.3} />
      </mesh>)}
    </group>
  );
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 0.65, 0]} castShadow><cylinderGeometry args={[0.12, 0.18, 1.3, 7]} /><meshStandardMaterial color="#65432e" /></mesh>
    <mesh position={[0, 1.65, 0]} castShadow><coneGeometry args={[0.8, 1.8, 7]} /><meshStandardMaterial color="#166534" roughness={0.95} /></mesh>
    <mesh position={[0, 2.25, 0]} castShadow><coneGeometry args={[0.58, 1.2, 7]} /><meshStandardMaterial color="#22c55e" roughness={0.95} /></mesh>
  </group>;
}

function MovingVehicle({ mode, lane = 1, step = 0 }: { mode: ArcadeWorld3DProps["mode"]; lane: number; step: number }) {
  const vehicle = useRef<THREE.Group>(null);
  const wing = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (vehicle.current) {
      vehicle.current.position.x = THREE.MathUtils.damp(vehicle.current.position.x, (lane - 1) * 2.05, 5, 1 / 60);
      vehicle.current.position.y = mode === "jet" ? 2.5 + Math.sin(clock.elapsedTime * 2.2) * 0.16 : 0.85 + Math.sin(clock.elapsedTime * 4) * 0.035;
      vehicle.current.rotation.z = mode === "jet" ? Math.sin(clock.elapsedTime * 1.7) * 0.08 : (lane - 1) * -0.08;
      vehicle.current.position.z = mode === "jet" ? -0.4 : 2.1;
    }
    if (wing.current) wing.current.rotation.z = Math.sin(clock.elapsedTime * 8) * 0.015;
  });
  return <group ref={vehicle}>
    {mode === "jet" ? <>
      <mesh castShadow><capsuleGeometry args={[0.28, 2.5, 5, 10]} /><meshStandardMaterial color="#dbeafe" metalness={0.72} roughness={0.25} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} castShadow><boxGeometry args={[2.6, 0.12, 0.72]} /><meshStandardMaterial color="#38bdf8" metalness={0.55} /></mesh>
      <mesh position={[0, 0.22, -0.75]} castShadow><boxGeometry args={[0.8, 0.08, 0.5]} /><meshStandardMaterial color="#94a3b8" metalness={0.6} /></mesh>
      <mesh position={[0, 0.23, 0.18]}><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color="#0ea5e9" metalness={0.7} roughness={0.15} /></mesh>
      <mesh position={[0, 0, -1.55]}><torusGeometry args={[0.24, 0.045, 8, 24]} /><meshStandardMaterial color="#67e8f9" emissive="#0891b2" emissiveIntensity={1.8} /></mesh>
    </> : <>
      <mesh castShadow position={[0, 0.45, 0]}><capsuleGeometry args={[0.28, 0.8, 4, 8]} /><meshStandardMaterial color={mode === "duel" ? "#a5b4fc" : "#22d3ee"} roughness={0.5} /></mesh>
      <mesh castShadow position={[0, 1.1, 0]}><sphereGeometry args={[0.3, 20, 16]} /><meshStandardMaterial color="#f1c7a5" roughness={0.7} /></mesh>
      <mesh position={[0, 1.12, 0.27]}><boxGeometry args={[0.32, 0.07, 0.04]} /><meshStandardMaterial color="#0f172a" /></mesh>
      <mesh ref={wing} position={[0, 0.55, 0]}><boxGeometry args={[0.95, 0.1, 0.2]} /><meshStandardMaterial color="#0e7490" /></mesh>
    </>}
  </group>;
}

function WorldScene({ mode, lane = 1, step = 0 }: ArcadeWorld3DProps) {
  const road = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (road.current && mode !== "duel") road.current.position.z = (clock.elapsedTime * (mode === "jet" ? 2.6 : 3.4)) % 8;
  });
  const houses = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    position: [i % 2 ? 7.2 : -7.2, 0, -13 + Math.floor(i / 2) * 6] as [number, number, number],
    color: ["#64748b", "#475569", "#78716c", "#52525b"][i % 4],
    scale: 0.85 + (i % 3) * 0.12,
  })), []);
  return <>
    <color attach="background" args={["#071426"]} />
    <fog attach="fog" args={["#071426", 13, 38]} />
    <ambientLight intensity={0.72} />
    <directionalLight position={[8, 12, 7]} intensity={2.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <pointLight position={[-4, 5, -4]} color="#22d3ee" intensity={18} distance={22} />
    <Stars radius={75} depth={35} count={mode === "jet" ? 1300 : 350} factor={3} saturation={0.35} fade speed={0.35} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -5]} receiveShadow>
      <planeGeometry args={[80, 90]} /><meshStandardMaterial color={mode === "jet" ? "#0c3150" : "#173b35"} roughness={1} />
    </mesh>
    {mode !== "jet" && <group ref={road}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -5]} receiveShadow><planeGeometry args={[7, 100]} /><meshStandardMaterial color="#273449" roughness={0.94} /></mesh>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 1.15, 0.015, -5]}><boxGeometry args={[0.055, 0.025, 100]} /><meshStandardMaterial color="#cbd5e1" /></mesh>)}
      {Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[0, 0.025, -42 + i * 5]}><boxGeometry args={[0.08, 0.025, 2.4]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    </group>}
    {houses.map((house, i) => <House key={i} position={house.position} color={house.color} scale={house.scale} />)}
    {Array.from({ length: 10 }, (_, i) => <Tree key={i} position={[i % 2 ? 5.3 : -5.3, 0, -18 + Math.floor(i / 2) * 7]} scale={0.8 + (i % 3) * 0.12} />)}
    {mode === "jet" && <group position={[0, 0, -8]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[75, 75]} /><meshStandardMaterial color="#0b3150" transparent opacity={0.28} /></mesh>
      {Array.from({ length: 5 }, (_, i) => <Float key={i} speed={0.7 + i * 0.1} floatIntensity={0.4}><mesh position={[(i - 2) * 5, 3 + (i % 2), -5 - i * 3]}><torusGeometry args={[0.85, 0.08, 10, 28]} /><meshStandardMaterial color="#67e8f9" emissive="#0891b2" emissiveIntensity={1.2} /></mesh></Float>)}
    </group>}
    {mode === "duel" && <group position={[0, 0, -3]}>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[4.8, 4.8, 0.16, 64]} /><meshStandardMaterial color="#263449" metalness={0.25} roughness={0.7} /></mesh>
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[4.2, 0.07, 10, 64]} /><meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.4} /></mesh>
    </group>}
    <MovingVehicle mode={mode} lane={lane} step={step} />
  </>;
}

export default function ArcadeWorld3D(props: ArcadeWorld3DProps) {
  return <div className="relative h-[min(54vh,480px)] min-h-[280px] w-full overflow-hidden rounded-2xl border border-cyan-200/20 bg-slate-950 shadow-[0_20px_60px_rgba(2,8,23,.5)]" aria-label={props.title ?? "Interactive 3D game world"}>
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 5.6, 10.5], fov: 48 }} gl={{ antialias: true, alpha: false }}>
      <WorldScene mode={props.mode} lane={props.lane} step={props.step} />
    </Canvas>
    <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-cyan-200/20 bg-slate-950/70 px-3 py-1 text-[10px] font-black tracking-widest text-cyan-100 backdrop-blur">REALTIME 3D · {props.mode.toUpperCase()}</div>
    <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-white/10 bg-slate-950/65 px-2 py-1 text-[9px] font-semibold text-white/70 backdrop-blur">SSC MASTER AI WORLD ENGINE</div>
  </div>;
}
