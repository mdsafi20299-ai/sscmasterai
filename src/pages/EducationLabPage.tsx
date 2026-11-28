import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls, Stars } from "@react-three/drei";
import type { Group } from "three";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";

const tokenColor = (name: string) => {
  if (typeof document === "undefined") return "currentColor";
  const [hue, saturation, lightness] = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/);
  return hue && saturation && lightness ? `hsl(${hue}, ${saturation}, ${lightness})` : "currentColor";
};

const ringPoints = (radius: number): [number, number, number][] =>
  Array.from({ length: 81 }, (_, index) => {
    const angle = (index / 80) * Math.PI * 2;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  });

const Moon = ({ speed, paused, color }: { speed: number; paused: boolean; color: string }) => {
  const orbit = useRef<Group>(null);
  useFrame((_state, delta) => {
    if (!paused && orbit.current) orbit.current.rotation.y += delta * speed * 2.4;
  });
  return (
    <group ref={orbit}>
      <mesh position={[0.9, 0.02, 0]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    </group>
  );
};

const EarthOrbit = ({ radius, speed, paused, earthColor, moonColor }: { radius: number; speed: number; paused: boolean; earthColor: string; moonColor: string }) => {
  const orbit = useRef<Group>(null);
  useFrame((_state, delta) => {
    if (!paused && orbit.current) orbit.current.rotation.y += delta * speed;
  });
  return (
    <group ref={orbit}>
      <group position={[radius, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.43, 36, 36]} />
          <meshStandardMaterial color={earthColor} roughness={0.65} />
        </mesh>
        <Moon speed={speed} paused={paused} color={moonColor} />
      </group>
    </group>
  );
};

const EducationLabPage = () => {
  const navigate = useNavigate();
  const mobileCamera = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
  const [speed, setSpeed] = useState(0.6);
  const [radius, setRadius] = useState(3.2);
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState<"sun" | "earth" | "moon">("earth");
  const sunColor = useMemo(() => tokenColor("--edu-sun"), []);
  const earthColor = useMemo(() => tokenColor("--edu-earth"), []);
  const moonColor = useMemo(() => tokenColor("--edu-moon"), []);
  const orbitColor = useMemo(() => tokenColor("--edu-orbit"), []);
  const points = useMemo(() => ringPoints(radius), [radius]);
  const focusText = {
    sun: "এই সরল মডেলের কেন্দ্রে সূর্য আছে। সূর্যের মহাকর্ষ পৃথিবীকে কক্ষপথে ধরে রাখে।",
    earth: "পৃথিবী সূর্যকে একবার প্রদক্ষিণ করে। গতি ও কক্ষপথের ব্যাসার্ধ বদলে চলনটি দেখো।",
    moon: "পৃথিবী সূর্যকে প্রদক্ষিণ করার সময় চাঁদ পৃথিবীকে প্রদক্ষিণ করে। আকার ও দূরত্ব এখানে তুলনামূলক, প্রকৃত মাপে নয়।",
  }[focus];

  return (
    <AppLayout wide>
      <header className="header-dark px-5 pt-6 pb-5 flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div><p className="text-[11px] font-semibold text-primary-foreground/70">ইন্টারঅ্যাকটিভ বিজ্ঞান</p><h1 className="text-xl font-bold text-primary-foreground">কক্ষপথের গতি</h1></div>
      </header>

      <main>
        <section className="edu-scene relative h-[55svh] min-h-[360px] max-h-[680px] w-full" aria-label="Interactive three-dimensional Sun, Earth and Moon simulation">
          <Canvas camera={{ position: mobileCamera ? [0, 7, 15] : [0, 5, 10], fov: mobileCamera ? 55 : 45 }} dpr={[1, 2]} fallback={<p className="p-6 text-sm text-foreground">3D graphics are unavailable in this browser.</p>}>
            <Suspense fallback={null}>
              <ambientLight intensity={0.48} />
              <pointLight position={[0, 0, 0]} intensity={3.5} color={sunColor} distance={20} />
              <Stars radius={45} depth={25} count={900} factor={3} fade speed={0.2} />
              <mesh>
                <sphereGeometry args={[0.9, 48, 48]} />
                <meshStandardMaterial color={sunColor} emissive={sunColor} emissiveIntensity={1.4} roughness={0.8} />
              </mesh>
              <Line points={points} color={orbitColor} lineWidth={1} transparent opacity={0.55} />
              <EarthOrbit radius={radius} speed={speed} paused={paused} earthColor={earthColor} moonColor={moonColor} />
              <OrbitControls enablePan={false} minDistance={4} maxDistance={18} enableDamping />
            </Suspense>
          </Canvas>
          <div className="absolute bottom-4 left-4 flex gap-2">
            <Button type="button" size="icon" aria-label={paused ? "Play simulation" : "Pause simulation"} onClick={() => setPaused((value) => !value)} className="h-9 w-9 rounded-full">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
            <Button type="button" variant="secondary" size="icon" aria-label="Reset simulation" onClick={() => { setSpeed(0.6); setRadius(3.2); setPaused(false); }} className="h-9 w-9 rounded-full"><RotateCcw className="h-4 w-4" /></Button>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-lg font-bold text-foreground">সূর্য, পৃথিবী ও চাঁদ</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{focusText}</p>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose a body to inspect">
              {(["sun", "earth", "moon"] as const).map((body) => (
                <Button key={body} type="button" variant={focus === body ? "default" : "outline"} size="sm" onClick={() => setFocus(body)}>{body === "sun" ? "সূর্য" : body === "earth" ? "পৃথিবী" : "চাঁদ"}</Button>
              ))}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="flex items-center justify-between text-sm font-semibold text-foreground"><span>পৃথিবীর কক্ষপথের ব্যাসার্ধ</span><span>{radius.toFixed(1)} units</span></span>
              <input type="range" min={2.2} max={4.5} step={0.1} value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="mt-3 w-full accent-primary" />
            </label>
            <label className="block">
              <span className="flex items-center justify-between text-sm font-semibold text-foreground"><span>কক্ষপথের গতি</span><span>{speed.toFixed(1)}×</span></span>
              <input type="range" min={0.2} max={1.8} step={0.1} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="mt-3 w-full accent-primary" />
            </label>
          </div>
        </section>
      </main>
    </AppLayout>
  );
};

export default EducationLabPage;