import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type FlightInput = { bank: number; pitch: number; throttle: number };
type FlightSchool3DProps = { onScore?: (points: number) => void };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function Aircraft({ input }: { input: FlightInput }) {
  const aircraft = useRef<THREE.Group>(null);
  const velocity = useRef({ x: 0, y: 0 });
  useFrame((_, delta) => {
    if (!aircraft.current) return;
    const dt = Math.min(delta, 0.04);
    const targetX = input.bank * 2.8;
    const targetY = input.pitch * 1.8;
    velocity.current.x = THREE.MathUtils.damp(velocity.current.x, targetX, 2.4, dt);
    velocity.current.y = THREE.MathUtils.damp(velocity.current.y, targetY, 2.1, dt);
    aircraft.current.position.x = velocity.current.x;
    aircraft.current.position.y = velocity.current.y;
    aircraft.current.rotation.z = THREE.MathUtils.damp(aircraft.current.rotation.z, -input.bank * 0.52, 3.2, dt);
    aircraft.current.rotation.x = THREE.MathUtils.damp(aircraft.current.rotation.x, input.pitch * 0.2, 2.5, dt);
    aircraft.current.rotation.y = THREE.MathUtils.damp(aircraft.current.rotation.y, input.bank * 0.16, 2.2, dt);
  });

  return <group ref={aircraft} position={[0, 0, 2]}>
    <mesh castShadow><capsuleGeometry args={[0.24, 2.35, 6, 12]} /><meshStandardMaterial color="#dbeafe" metalness={0.78} roughness={0.24} /></mesh>
    <mesh position={[0, 0.2, 0.12]} castShadow><sphereGeometry args={[0.23, 20, 14]} /><meshPhysicalMaterial color="#38bdf8" metalness={0.55} roughness={0.12} clearcoat={1} /></mesh>
    <mesh position={[0, 0, -0.18]} rotation={[0, 0, Math.PI / 2]} castShadow><boxGeometry args={[3.1, 0.13, 0.72]} /><meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} /></mesh>
    <mesh position={[0, 0.08, -1.18]} castShadow><boxGeometry args={[1.05, 0.1, 0.48]} /><meshStandardMaterial color="#94a3b8" metalness={0.68} /></mesh>
    <mesh position={[0, 0.28, -1.05]} castShadow><boxGeometry args={[0.12, 0.72, 0.36]} /><meshStandardMaterial color="#38bdf8" metalness={0.55} /></mesh>
    {[-0.72, 0.72].map((x) => <group key={x} position={[x, -0.1, -0.68]}>
      <mesh castShadow><cylinderGeometry args={[0.16, 0.2, 0.55, 16]} /><meshStandardMaterial color="#334155" metalness={0.8} /></mesh>
      <mesh position={[0, -0.32, 0]}><torusGeometry args={[0.13, 0.035, 8, 18]} /><meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={1.4} /></mesh>
    </group>)}
    <mesh position={[0, -0.02, 1.23]}><coneGeometry args={[0.12, 0.32, 16]} /><meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={1.1} /></mesh>
  </group>;
}

function FlightWorld({ input, onCheckpoint }: { input: FlightInput; onCheckpoint: () => void }) {
  const route = useRef<THREE.Group>(null);
  const gateRefs = useRef<THREE.Group[]>([]);
  const passed = useRef(new Set<number>());
  const gateLayout = useMemo(() => Array.from({ length: 8 }, (_, index) => ({
    x: Math.sin(index * 1.7) * 2.1,
    y: Math.cos(index * 1.15) * 1.15,
    z: -12 - index * 9,
  })), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.04);
    if (route.current) route.current.position.z = (clock.elapsedTime * (2.2 + input.throttle * 4.2)) % 9;
    gateRefs.current.forEach((gate, index) => {
      if (!gate || passed.current.has(index)) return;
      const z = gate.position.z + (route.current?.position.z ?? 0);
      if (z > 2.1) {
        passed.current.add(index);
        const aircraftX = input.bank * 2.8;
        const aircraftY = input.pitch * 1.8;
        if (Math.abs(aircraftX - gate.position.x) < 1.55 && Math.abs(aircraftY - gate.position.y) < 1.25) onCheckpoint();
      }
    });
  });

  return <>
    <color attach="background" args={["#071426"]} />
    <fog attach="fog" args={["#071426", 24, 105]} />
    <ambientLight intensity={0.7} />
    <hemisphereLight args={["#b9e7ff", "#1e3a5f", 1.1]} />
    <directionalLight position={[8, 16, 10]} intensity={2.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <pointLight position={[0, 5, -16]} color="#22d3ee" intensity={18} distance={42} />
    <mesh position={[0, -5, -36]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[150, 150]} /><meshStandardMaterial color="#123b4b" roughness={1} />
    </mesh>
    <group ref={route}>
      {Array.from({ length: 18 }, (_, index) => <mesh key={index} position={[Math.sin(index * 0.8) * 10, -2.8 + (index % 4) * 0.18, -index * 8]} scale={[1.3 + (index % 3), 0.7 + (index % 2), 1.2]} receiveShadow>
        <coneGeometry args={[2.8, 4.2, 7]} /><meshStandardMaterial color={index % 2 ? "#174b56" : "#1d5961"} roughness={1} />
      </mesh>)}
      {Array.from({ length: 14 }, (_, index) => <group key={index} position={[(index % 2 ? 1 : -1) * (7 + (index % 4)), 3 + (index % 3) * 1.8, -index * 10]}>
        <mesh><sphereGeometry args={[1.1 + (index % 3) * 0.35, 12, 10]} /><meshStandardMaterial color="#d8e8f2" transparent opacity={0.28} roughness={1} /></mesh>
      </group>)}
      {gateLayout.map((gate, index) => <group key={index} ref={(node) => { if (node) gateRefs.current[index] = node; }} position={[gate.x, gate.y, gate.z]}>
        <mesh><torusGeometry args={[1.35, 0.09, 12, 48]} /><meshStandardMaterial color="#67e8f9" emissive="#0891b2" emissiveIntensity={1.5} metalness={0.45} roughness={0.25} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.12, 0.025, 8, 32]} /><meshStandardMaterial color="#f8fafc" emissive="#bae6fd" emissiveIntensity={0.7} /></mesh>
      </group>)}
    </group>
    <Aircraft input={input} />
  </>;
}

export default function FlightSchool3D({ onScore }: FlightSchool3DProps) {
  const [input, setInput] = useState<FlightInput>({ bank: 0, pitch: 0, throttle: 0.55 });
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState("সামনের আলোকিত রিংগুলোর ভেতর দিয়ে বিমান চালাও।");
  const checkpoint = useCallback(() => {
    setPassed((value) => value + 1);
    setScore((value) => value + 25);
    setMessage("চেকপয়েন্ট সম্পন্ন! +২৫ পয়েন্ট");
    onScore?.(25);
  }, [onScore]);
  const reset = useCallback(() => {
    setInput({ bank: 0, pitch: 0, throttle: 0.55 });
    setScore(0);
    setPassed(0);
    setPaused(false);
    setMessage("নতুন ফ্লাইট শুরু হয়েছে। রিংগুলো অনুসরণ করো।");
  }, []);
  const steer = useCallback((axis: "bank" | "pitch", value: number) => {
    setInput((current) => ({ ...current, [axis]: clamp(value, -1, 1) }));
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
      if (paused) return;
      if (key === "arrowleft" || key === "a") steer("bank", -0.75);
      if (key === "arrowright" || key === "d") steer("bank", 0.75);
      if (key === "arrowup" || key === "w") steer("pitch", 0.7);
      if (key === "arrowdown" || key === "s") steer("pitch", -0.7);
      if (key === " ") setInput((current) => ({ ...current, throttle: clamp(current.throttle + 0.08, 0.25, 1) }));
    };
    const releaseKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "a", "arrowright", "d"].includes(key)) steer("bank", 0);
      if (["arrowup", "w", "arrowdown", "s"].includes(key)) steer("pitch", 0);
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("keyup", releaseKey);
    return () => { window.removeEventListener("keydown", handleKey); window.removeEventListener("keyup", releaseKey); };
  }, [paused, steer]);

  const setThrottle = (value: number) => setInput((current) => ({ ...current, throttle: clamp(value, 0.25, 1) }));

  return <section className="overflow-hidden rounded-2xl border border-cyan-200/20 bg-slate-950 text-white shadow-[0_24px_70px_rgba(2,8,23,.55)]">
    <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-slate-900/80 p-3 text-center">
      <div><p className="text-[9px] tracking-widest text-cyan-200">FLIGHT SCORE</p><b className="text-xl">{score}</b></div>
      <div><p className="text-[9px] tracking-widest text-cyan-200">CHECKPOINTS</p><b className="text-xl">{passed}/8</b></div>
      <div><p className="text-[9px] tracking-widest text-cyan-200">THROTTLE</p><b className="text-xl">{Math.round(input.throttle * 100)}%</b></div>
    </div>
    <div className="relative h-[min(54vh,500px)] min-h-[300px] w-full">
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 4.8, 11], fov: 48 }} gl={{ antialias: true, alpha: false }}>
        {!paused && <FlightWorld input={input} onCheckpoint={checkpoint} />}
        {paused && <color attach="background" args={["#071426"]} />}
      </Canvas>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-cyan-200/25 bg-slate-950/70 px-3 py-1 text-[10px] font-black tracking-widest text-cyan-100 backdrop-blur">FLIGHT SCHOOL · REALTIME 3D</div>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-[10px] text-cyan-100 backdrop-blur">ALT {Math.round(1200 + input.pitch * 280)} m · SPD {Math.round(280 + input.throttle * 220)} km/h</div>
      {paused && <div className="absolute inset-0 grid place-items-center bg-slate-950/65 text-lg font-black">PAUSED</div>}
    </div>
    <div className="space-y-3 p-3 sm:p-4">
      <p aria-live="polite" className="text-center text-xs text-cyan-100">{message}</p>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onPointerDown={() => steer("bank", -0.8)} onPointerUp={() => steer("bank", 0)} onPointerLeave={() => steer("bank", 0)} className="min-h-12 rounded-xl border border-cyan-200/20 bg-cyan-400/10 text-lg font-black hover:bg-cyan-400/20" aria-label="Bank left">↶</button>
        <button type="button" onPointerDown={() => steer("pitch", 0.75)} onPointerUp={() => steer("pitch", 0)} onPointerLeave={() => steer("pitch", 0)} className="min-h-12 rounded-xl border border-cyan-200/20 bg-cyan-400/10 text-lg font-black hover:bg-cyan-400/20" aria-label="Climb">↑</button>
        <button type="button" onPointerDown={() => steer("bank", 0.8)} onPointerUp={() => steer("bank", 0)} onPointerLeave={() => steer("bank", 0)} className="min-h-12 rounded-xl border border-cyan-200/20 bg-cyan-400/10 text-lg font-black hover:bg-cyan-400/20" aria-label="Bank right">↷</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onPointerDown={() => steer("pitch", -0.7)} onPointerUp={() => steer("pitch", 0)} onPointerLeave={() => steer("pitch", 0)} className="min-h-11 rounded-xl border border-white/10 bg-white/5 text-xs font-bold">Descend</button>
        <label className="flex min-h-11 flex-col justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 text-[9px] font-bold text-cyan-100">THROTTLE<input aria-label="Throttle" type="range" min="25" max="100" value={Math.round(input.throttle * 100)} onChange={(event) => setThrottle(Number(event.target.value) / 100)} className="w-full accent-cyan-400" /></label>
        <button type="button" onClick={() => setPaused((value) => !value)} className="min-h-11 rounded-xl border border-white/10 bg-white/5 text-xs font-bold">{paused ? "Resume" : "Pause"}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="rounded-lg bg-white/5 px-2 py-1 text-[10px] text-white/65">Keyboard: WASD / Arrow keys</span>
        <span className="rounded-lg bg-white/5 px-2 py-1 text-[10px] text-white/65">Touch: hold direction buttons</span>
        <button type="button" onClick={reset} className="ml-auto rounded-lg border border-cyan-200/20 px-3 py-1 text-[10px] font-bold text-cyan-100 hover:bg-cyan-400/10">Reset flight</button>
      </div>
    </div>
  </section>;
}
