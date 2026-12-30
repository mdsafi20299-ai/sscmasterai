import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GameItem } from "@/data/funGamesCatalog";
import type { GameWorldProfile } from "@/data/gameWorldProfiles";

type Props = { game: GameItem; profile: GameWorldProfile };

function PhysicsCore({ color, seed }: { color: string; seed: number }) {
  const body = useRef<THREE.Mesh>(null);
  const velocity = useMemo(() => new THREE.Vector3(0, 1.9 + (seed % 4) * 0.22, 0), [seed]);
  useFrame((_, delta) => {
    if (!body.current) return;
    const dt = Math.min(delta, 0.04);
    velocity.y -= 5.8 * dt;
    body.current.position.y += velocity.y * dt;
    if (body.current.position.y < 0.72) {
      body.current.position.y = 0.72;
      velocity.y = Math.abs(velocity.y) * 0.72;
      if (velocity.y < 0.55) velocity.y = 1.5 + (seed % 3) * 0.2;
    }
    body.current.position.x = Math.sin(performance.now() * 0.00045 + seed) * 1.1;
    body.current.rotation.x += dt * 0.7;
    body.current.rotation.y += dt * (0.9 + (seed % 5) * 0.12);
  });
  return <mesh ref={body} position={[0, 1.2, 0]} castShadow>
    <icosahedronGeometry args={[0.48 + (seed % 4) * 0.07, 1]} />
    <meshStandardMaterial color={color} metalness={0.62} roughness={0.22} emissive={color} emissiveIntensity={0.22} />
  </mesh>;
}

function HeroModel({ game, profile }: Props) {
  const hero = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!hero.current) return;
    hero.current.position.y = 0.08 + Math.sin(clock.elapsedTime * 2.1 + game.id) * 0.06;
    hero.current.rotation.y = Math.sin(clock.elapsedTime * 0.65 + game.id) * 0.18;
  });
  const [base, accent, highlight] = profile.palette;
  const bodyGeometry = game.id % 4 === 0 ? <boxGeometry args={[0.66, 0.82, 0.42]} /> : game.id % 4 === 1 ? <capsuleGeometry args={[0.34, 0.55, 4, 8]} /> : game.id % 4 === 2 ? <octahedronGeometry args={[0.52, 0]} /> : <dodecahedronGeometry args={[0.5, 0]} />;
  return <group ref={hero} position={[-1.45, 0.05, 0.5]}>
    <mesh position={[0, 0.94, 0]} castShadow>{bodyGeometry}<meshStandardMaterial color={base} metalness={0.28} roughness={0.48} /></mesh>
    <mesh position={[0, 1.62, 0]} castShadow>
      {game.id % 3 === 0 ? <sphereGeometry args={[0.34, 20, 16]} /> : game.id % 3 === 1 ? <dodecahedronGeometry args={[0.34, 1]} /> : <boxGeometry args={[0.54, 0.54, 0.48]} />}
      <meshStandardMaterial color={highlight} metalness={0.18} roughness={0.42} />
    </mesh>
    <mesh position={[0, 1.66, 0.3]}><boxGeometry args={[0.24, 0.055, 0.035]} /><meshStandardMaterial color="#07111f" /></mesh>
    <mesh position={[0, 0.4, 0]}><torusGeometry args={[0.42, 0.055, 8, 28]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} /></mesh>
    <mesh position={[0.45, 1.15, 0]} rotation={[0, 0, Math.PI / 5]}><boxGeometry args={[0.12, 0.72, 0.12]} /><meshStandardMaterial color={accent} metalness={0.5} /></mesh>
  </group>;
}

function SignatureObjects({ game, profile }: Props) {
  const [base, accent, highlight] = profile.palette;
  const points = useMemo(() => Array.from({ length: 9 }, (_, i) => ({
    x: Math.cos((i / 9) * Math.PI * 2) * (2.4 + (game.id % 3) * 0.22),
    z: Math.sin((i / 9) * Math.PI * 2) * 1.55 - 0.35,
    y: 0.55 + (i % 3) * 0.42,
  })), [game.id]);
  return <group>
    {points.map((point, i) => <group key={i} position={[point.x, point.y, point.z]} rotation={[0, i * 0.55, 0]}>
      {game.kind === "word" || game.kind === "typing" ? <mesh castShadow><boxGeometry args={[0.46, 0.46, 0.16]} /><meshStandardMaterial color={i % 2 ? accent : highlight} metalness={0.2} /></mesh>
        : game.kind === "math" || game.kind === "puzzle" ? <mesh castShadow><dodecahedronGeometry args={[0.34 + (i % 2) * 0.1, 0]} /><meshStandardMaterial color={i % 2 ? highlight : accent} metalness={0.55} roughness={0.25} /></mesh>
        : game.kind === "memory" || game.kind === "quiz" ? <mesh castShadow><octahedronGeometry args={[0.34, 0]} /><meshStandardMaterial color={i % 2 ? accent : highlight} emissive={accent} emissiveIntensity={0.18} /></mesh>
        : game.kind === "geography" ? <mesh castShadow><sphereGeometry args={[0.32, 18, 12]} /><meshStandardMaterial color={i % 2 ? "#38bdf8" : "#22c55e"} roughness={0.8} /></mesh>
        : game.kind === "creative" ? <mesh castShadow><boxGeometry args={[0.48, 0.48, 0.48]} /><meshStandardMaterial color={i % 2 ? accent : highlight} metalness={0.2} /></mesh>
        : game.kind === "reaction" ? <mesh castShadow><torusGeometry args={[0.32, 0.08, 8, 24]} /><meshStandardMaterial color={i % 2 ? accent : highlight} emissive={accent} emissiveIntensity={0.5} /></mesh>
        : game.kind === "movement" ? <mesh castShadow><sphereGeometry args={[0.26, 16, 12]} /><meshStandardMaterial color={i % 2 ? accent : highlight} /></mesh>
        : game.kind === "jet" ? <mesh castShadow rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.24, 0.8, 5]} /><meshStandardMaterial color={accent} metalness={0.6} /></mesh>
        : <mesh castShadow><coneGeometry args={[0.32, 0.72, 6]} /><meshStandardMaterial color={i % 2 ? accent : highlight} roughness={0.38} /></mesh>}
    </group>)}
    <mesh position={[0.25, 0.08, -0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <torusGeometry args={[2.55, 0.055, 8, 64]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
    </mesh>
    <mesh position={[0.25, 0.04, -0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <cylinderGeometry args={[2.5, 2.5, 0.12, 48]} />
      <meshStandardMaterial color={base} roughness={0.82} />
    </mesh>
  </group>;
}

function Scene({ game, profile }: Props) {
  const [base, accent, highlight] = profile.palette;
  const camera = useMemo(() => {
    switch (profile.camera) {
      case "top-down": return [0, 9, 7] as [number, number, number];
      case "side-scroller": return [0, 3.2, 9] as [number, number, number];
      case "first-person": return [0, 2.8, 8] as [number, number, number];
      case "isometric": return [7, 7, 8] as [number, number, number];
      default: return [0, 4.5, 9] as [number, number, number];
    }
  }, [profile.camera]);
  const stars = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    x: Math.sin(i * 17.1 + game.id) * 7,
    y: 1.6 + (i % 5) * 0.55,
    z: -3 - (i % 7) * 0.9,
  })), [game.id]);
  return <>
    <color attach="background" args={[base]} />
    <fog attach="fog" args={[base, 10, 24]} />
    <ambientLight intensity={0.8} />
    <directionalLight position={[5, 9, 6]} intensity={2.1} castShadow />
    <pointLight position={[-4, 4, -2]} color={accent} intensity={18} distance={18} />
    <pointLight position={[4, 3, 2]} color={highlight} intensity={8} distance={12} />
    {stars.map((p, i) => <mesh key={i} position={[p.x, p.y, p.z]}><sphereGeometry args={[0.035 + (i % 3) * 0.015, 8, 8]} /><meshBasicMaterial color={i % 2 ? highlight : accent} /></mesh>)}
    <mesh position={[0, -0.18, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 24]} /><meshStandardMaterial color="#07111f" roughness={0.96} /></mesh>
    <SignatureObjects game={game} profile={profile} />
    <HeroModel game={game} profile={profile} />
    <PhysicsCore color={highlight} seed={game.id} />
  </>;
}

export default function GameWorldPreview3D(props: Props) {
  const [base, accent] = props.profile.palette;
  const cameraPosition = useMemo(() => {
    switch (props.profile.camera) {
      case "top-down": return [0, 9, 7] as [number, number, number];
      case "side-scroller": return [0, 3.2, 9] as [number, number, number];
      case "first-person": return [0, 2.8, 8] as [number, number, number];
      case "isometric": return [7, 7, 8] as [number, number, number];
      default: return [0, 4.5, 9] as [number, number, number];
    }
  }, [props.profile.camera]);
  return <section className="mb-4 overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950 text-white shadow-xl">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
      <div><p className="text-[9px] font-black tracking-[.2em] text-cyan-200">THREE.JS · PROCEDURAL GAME WORLD</p><h3 className="text-xs font-extrabold">{props.profile.world}</h3></div>
      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[9px] font-bold text-white/70">{props.profile.camera} · {props.profile.visualStyle}</span>
    </div>
    <div className="h-[min(38vh,340px)] min-h-[230px] w-full">
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: cameraPosition, fov: 48 }} gl={{ antialias: true, alpha: false }}>
        <Scene game={props.game} profile={props.profile} />
      </Canvas>
    </div>
    <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[10px] text-white/65">
      <span>{props.profile.hero}</span><span className="text-right">Physics simulation · {props.profile.levelCount} stages</span>
    </div>
  </section>;
}
