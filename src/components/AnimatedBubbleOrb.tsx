import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Group, Color } from "three";
import type { AssistantExpression } from "@/lib/assistantFace";

type AnimatedBubbleOrbProps = {
  className?: string;
  alt?: string;
  active?: boolean;
  blinking?: boolean;
  rgbGlow?: boolean;
  expression?: AssistantExpression;
};

function Face({ expression, blinking }: { expression: AssistantExpression; blinking: boolean }) {
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const reduced = useReducedMotion();
  const colors = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => new Color(`hsl(${css.getPropertyValue(name).trim().replace(/\s+/g, ", ")})`);
    return { face: token("--bubble-face"), eye: token("--bubble-eye"), highlight: token("--bubble-eye-highlight") };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (head.current && !reduced) {
      head.current.rotation.y = Math.sin(t * 1.1) * 0.16;
      head.current.rotation.z = Math.sin(t * 0.8) * (expression === "cute" ? 0.09 : 0.025);
      head.current.position.y = Math.sin(t * 1.8) * 0.035;
    }
    if (eyes.current) eyes.current.scale.y = !reduced && blinking && t % 4.5 > 4.28 ? 0.1 : 1;
  });
  const angry = expression === "angry";
  const round = expression === "surprised" || expression === "listening";
  return <group ref={head}>
    <mesh><sphereGeometry args={[0.95, 40, 32]} /><meshStandardMaterial color={colors.face} roughness={0.28} metalness={0.12} /></mesh>
    <group ref={eyes}>
      {[-1, 1].map((side) => <group key={side} position={[side * 0.32, 0.13, 0.86]} rotation={[0, side * 0.1, angry ? side * 0.32 : expression === "sad" ? -side * 0.2 : 0]}>
        <mesh scale={[0.13, round ? 0.22 : angry ? 0.13 : 0.2, 0.07]}><sphereGeometry args={[1, 20, 16]} /><meshStandardMaterial color={colors.eye} /></mesh>
        <mesh position={[-0.035, 0.065, 0.065]} scale={[0.035, 0.045, 0.02]}><sphereGeometry args={[1, 12, 12]} /><meshBasicMaterial color={colors.highlight} /></mesh>
      </group>)}
    </group>
    <mesh position={[0, -0.28, 0.91]} rotation={[0, 0, expression === "sad" || angry ? 0 : Math.PI]} scale={expression === "speaking" || round ? [0.55, 0.7, 1] : [1, 0.7, 1]}>
      <torusGeometry args={[0.17, 0.027, 8, 24, expression === "speaking" || round ? Math.PI * 2 : Math.PI]} /><meshStandardMaterial color={colors.eye} />
    </mesh>
  </group>;
}

const AnimatedBubbleOrb = ({
  className = "h-16 w-16",
  alt = "",
  active = false,
  blinking = true,
  rgbGlow = false,
  expression = "cute",
}: AnimatedBubbleOrbProps) => (
  <span
    role={alt ? "img" : undefined}
    aria-label={alt || undefined}
    aria-hidden={alt ? undefined : true}
    className={`bubble-ai-orb-shell relative inline-grid shrink-0 place-items-center ${active ? "bubble-ai-reacting" : ""} ${rgbGlow ? "bubble-ai-rgb-active" : ""} ${className}`}
  >
    <span className="bubble-ai-rgb-ring" aria-hidden="true" />
    <span className="assistant-face-scene relative z-[1] block h-full w-full overflow-hidden rounded-full" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 3.2], fov: 40 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={1.7} /><directionalLight position={[-2, 3, 4]} intensity={2.5} />
        <Face expression={expression} blinking={blinking} />
      </Canvas>
    </span>
  </span>
);

export default AnimatedBubbleOrb;