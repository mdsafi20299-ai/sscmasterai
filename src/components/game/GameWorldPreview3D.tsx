import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { GameKind } from "@/data/funGamesCatalog";
import type { GameWorldProfile } from "@/data/gameWorldProfiles";

type Props = { profile: GameWorldProfile; kind: GameKind; title: string };

type PropSeed = { x: number; z: number; scale: number; color: string; shape: number };

function HeroModel({ kind, colors }: { kind: GameKind; colors: [string, string, string] }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.16;
    group.current.position.y = 1.15 + Math.sin(clock.elapsedTime * 1.7) * 0.12;
  });

  return <group ref={group} position={[0, 1.15, 0]}>
    {kind === "word" ? <>
      <mesh castShadow rotation={[0.08, 0.2, -0.12]}><boxGeometry args={[1.3, 0.18, 1.05]} /><meshStandardMaterial color={colors[1]} metalness={0.2} roughness={0.45} /></mesh>
      <mesh position={[0, 0.13, 0]} rotation={[0.08, 0.2, -0.12]}><boxGeometry args={[1.18, 0.08, 0.92]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    </> : kind === "math" ? <>
      <mesh castShadow rotation={[0.3, 0.6, 0.2]}><dodecahedronGeometry args={[0.72, 0]} /><meshStandardMaterial color={colors[1]} metalness={0.35} roughness={0.3} /></mesh>
      <mesh position={[0.85, -0.35, 0.2]} rotation={[0.2, 0.5, 0]}><torusGeometry args={[0.36, 0.09, 10, 32]} /><meshStandardMaterial color={colors[2]} emissive={colors[2]} emissiveIntensity={0.25} /></mesh>
    </> : kind === "quiz" ? <>
      <mesh castShadow><octahedronGeometry args={[0.78, 1]} /><meshStandardMaterial color={colors[1]} metalness={0.45} roughness={0.25} /></mesh>
      <mesh position={[0, 0, 0.72]}><sphereGeometry args={[0.14, 16, 12]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} /></mesh>
    </> : kind === "memory" ? <>
      <mesh castShadow><sphereGeometry args={[0.68, 24, 18]} /><meshStandardMaterial color={colors[1]} metalness={0.35} roughness={0.22} /></mesh>
      <mesh rotation={[Math.PI / 2, 0.2, 0]}><torusGeometry args={[0.95, 0.07, 10, 48]} /><meshStandardMaterial color={colors[2]} emissive={colors[2]} emissiveIntensity={0.8} /></mesh>
    </> : kind === "jet" ? <>
      <mesh castShadow><capsuleGeometry args={[0.24, 1.7, 5, 10]} /><meshStandardMaterial color={colors[1]} metalness={0.7} roughness={0.22} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[1.9, 0.1, 0.55]} /><meshStandardMaterial color={colors[2]} metalness={0.55} /></mesh>
    </> : kind === "duel" ? <>
      <mesh castShadow position={[0, 0.1, 0]}><boxGeometry args={[0.9, 1.05, 0.65]} /><meshStandardMaterial color={colors[1]} metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0.72, 0.05, 0.12]} rotation={[0, 0, -0.2]}><torusGeometry args={[0.48, 0.1, 8, 28]} /><meshStandardMaterial color={colors[2]} emissive={colors[2]} emissiveIntensity={0.5} /></mesh>
    </> : kind === "collect" ? <>
      <mesh castShadow position={[0, -0.18, 0]}><boxGeometry args={[1.05, 0.65, 0.8]} /><meshStandardMaterial color={colors[1]} metalness={0.25} roughness={0.55} /></mesh>
      <mesh castShadow position={[0, 0.28, 0]}><boxGeometry args={[1.1, 0.12, 0.86]} /><meshStandardMaterial color={colors[2]} metalness={0.55} /></mesh>
      <mesh position={[0, 0.65, 0]}><octahedronGeometry args={[0.25, 0]} /><meshStandardMaterial color="#e0f2fe" emissive={colors[2]} emissiveIntensity={0.5} /></mesh>
    </> : kind === "puzzle" ? <>
      <mesh castShadow rotation={[0.3, 0.5, 0.2]}><torusKnotGeometry args={[0.52, 0.18, 80, 10]} /><meshStandardMaterial color={colors[1]} metalness={0.35} roughness={0.3} /></mesh>
    </> : kind === "creative" ? <>
      <mesh position={[-0.45, 0, 0]}><sphereGeometry args={[0.42, 18, 14]} /><meshStandardMaterial color={colors[1]} /></mesh>
      <mesh position={[0.45, 0, 0]} rotation={[0, 0, 0.3]}><coneGeometry args={[0.4, 0.9, 5]} /><meshStandardMaterial color={colors[2]} /></mesh>
      <mesh position={[0, 0.65, 0.1]}><torusGeometry args={[0.3, 0.08, 8, 24]} /><meshStandardMaterial color="#f8fafc" /></mesh>
    </> : kind === "reaction" ? <>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.72, 0.12, 10, 36]} /><meshStandardMaterial color={colors[1]} emissive={colors[1]} emissiveIntensity={0.65} /></mesh>
      <mesh><sphereGeometry args={[0.3, 20, 16]} /><meshStandardMaterial color={colors[2]} metalness={0.5} /></mesh>
    </> : kind === "typing" ? <>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(i % 3 - 1) * 0.42, 0, (Math.floor(i / 3) - 1) * 0.42]} castShadow><boxGeometry args={[0.34, 0.2, 0.34]} /><meshStandardMaterial color={i === 4 ? colors[2] : colors[1]} /></mesh>)}
    </> : kind === "geography" ? <>
      <mesh><sphereGeometry args={[0.7, 32, 24]} /><meshStandardMaterial color={colors[1]} metalness={0.25} roughness={0.55} /></mesh>
      <mesh rotation={[0.4, 0.2, 0]}><torusGeometry args={[0.95, 0.055, 8, 48]} /><meshStandardMaterial color={colors[2]} /></mesh>
    </> : <>
      <mesh castShadow><icosahedronGeometry args={[0.65, 1]} /><meshStandardMaterial color={colors[1]} roughness={0.5} /></mesh>
      <mesh position={[0, -0.65, 0]}><torusGeometry args={[0.7, 0.07, 8, 32]} /><meshStandardMaterial color={colors[2]} /></mesh>
    </>}
  </group>;
}

function Scene({ profile, kind }: Props) {
  const world = useRef<THREE.Group>(null);
  const props = useMemo<PropSeed[]>(() => Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const radius = 4.5 + ((profile.gameId * (i + 3)) % 19) / 10;
    return {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius - 1.5,
      scale: 0.45 + ((profile.gameId + i * 7) % 8) / 12,
      color: profile.palette[i % profile.palette.length],
      shape: (profile.gameId + i * 3) % 4,
    };
  }), [profile]);
  useFrame(({ clock }) => {
    if (world.current) world.current.rotation.y = Math.sin(clock.elapsedTime * 0.08) * 0.025;
  });
  const background = profile.palette[0];
  return <>
    <color attach="background" args={[background]} />
    <fog attach="fog" args={[background, 12, 34]} />
    <ambientLight intensity={0.8} />
    <directionalLight position={[7, 10, 6]} intensity={2.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <pointLight position={[-4, 5, -3]} color={profile.palette[2]} intensity={24} distance={22} />
    <Stars radius={60} depth={25} count={360 + (profile.gameId % 7) * 80} factor={2.5} saturation={0.55} fade speed={0.25} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -2]} receiveShadow>
      <circleGeometry args={[12, 64]} />
      <meshStandardMaterial color={profile.palette[1]} roughness={0.95} />
    </mesh>
    <group ref={world}>
      {props.map((item, index) => <Float key={index} speed={0.35 + (index % 4) * 0.12} floatIntensity={0.12 + (index % 3) * 0.05}>
        <mesh position={[item.x, 0.55 + (index % 4) * 0.35, item.z]} scale={item.scale} castShadow>
          {item.shape === 0 ? <boxGeometry args={[1, 1.4, 1]} /> : item.shape === 1 ? <coneGeometry args={[0.8, 1.7, 6]} /> : item.shape === 2 ? <dodecahedronGeometry args={[0.8, 0]} /> : <torusGeometry args={[0.6, 0.14, 8, 24]} />}
          <meshStandardMaterial color={item.color} metalness={kind === "jet" || kind === "duel" ? 0.55 : 0.2} roughness={0.42} />
        </mesh>
      </Float>)}
      <HeroModel kind={kind} colors={profile.palette} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[2.15, 0.055, 10, 64]} />
        <meshStandardMaterial color={profile.palette[2]} emissive={profile.palette[2]} emissiveIntensity={0.7} />
      </mesh>
    </group>
  </>;
}

export default function GameWorldPreview3D(props: Props) {
  const camera = props.profile.camera === "top-down" ? [0, 8.5, 7] as [number, number, number]
    : props.profile.camera === "first-person" ? [0, 3.2, 7.5] as [number, number, number]
      : props.profile.camera === "side-scroller" ? [7.5, 3.8, 8] as [number, number, number]
        : props.profile.camera === "isometric" ? [6.5, 6.5, 7.5] as [number, number, number]
          : [0, 5.2, 9] as [number, number, number];
  return <section className="relative mb-4 h-[min(48vh,420px)] min-h-[240px] overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-[0_20px_60px_rgba(2,8,23,.45)]" aria-label={`${props.title} 3D world preview`}>
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: camera, fov: 48 }} gl={{ antialias: true, alpha: false }}>
      <Scene {...props} />
    </Canvas>
    <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
      <div className="max-w-[75%] rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-white backdrop-blur-xl">
        <p className="text-[8px] font-black tracking-[.2em] text-cyan-200">CINEMATIC 3D WORLD · #{String(props.profile.gameId).padStart(3, "0")}</p>
        <p className="mt-1 truncate text-xs font-black">{props.profile.world}</p>
        <p className="text-[9px] text-white/60">{props.profile.camera} camera · {props.profile.visualStyle}</p>
      </div>
      <span className="rounded-lg border border-white/15 bg-slate-950/70 px-2 py-1 text-[8px] font-bold tracking-wider text-cyan-100 backdrop-blur">THREE.JS</span>
    </div>
  </section>;
}
