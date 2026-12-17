import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls as DreiOrbitControls } from "@react-three/drei";
import type { Group } from "three";
import { T, threeSafe } from "@/components/three/T";

// Keep the same preview-safe Three wrapper as the existing Lab scenes.
const OrbitControls = threeSafe<any>(DreiOrbitControls);

export default function PrimaryMathScene({ kind, count, numerator, denominator, paused, speed, color, neutral }: {
  kind: "counting" | "fractions"; count: number; numerator: number; denominator: number;
  paused: boolean; speed: number; color: string; neutral: string;
}) {
  const model = useRef<Group>(null);
  useFrame((_state, delta) => {
    if (!paused && model.current) model.current.rotation.y += Math.min(delta, 0.05) * speed * 0.25;
  });
  return <>
    <T.ambientLight intensity={0.9} />
    <T.directionalLight position={[3, 5, 6]} intensity={2} />
    <T.group ref={model}>
      {kind === "counting" ? Array.from({ length: count }, (_, index) =>
        <T.mesh key={index} position={[(index % 5 - 2) * 0.65, index < 5 ? 0.45 : -0.45, 0]}>
          <T.sphereGeometry args={[0.24, 24, 18]} /><T.meshStandardMaterial color={color} roughness={0.35} />
        </T.mesh>) : Array.from({ length: denominator }, (_, index) =>
        <T.mesh key={index} position={[(index - (denominator - 1) / 2) * (3 / denominator), 0, 0]}>
          <T.boxGeometry args={[3 / denominator - 0.04, 1.2, 0.5]} />
          <T.meshStandardMaterial color={index < numerator ? color : neutral} roughness={0.45} />
        </T.mesh>)}
    </T.group>
    <OrbitControls enablePan enableZoom enableDamping minDistance={3} maxDistance={9} />
  </>;
}