import { createElement, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Group, Color, Mesh } from "three";
import { nextMouthOpening } from "@/lib/assistantFace";
import type { AssistantExpression } from "@/lib/assistantFace";

type AnimatedBubbleOrbProps = {
  className?: string;
  alt?: string;
  active?: boolean;
  blinking?: boolean;
  rgbGlow?: boolean;
  expression?: AssistantExpression;
  /** Live speech level (0–1) from the voice being played; drives the talking mouth. */
  mouthLevelRef?: { current: number };
};

function Face({ expression, blinking, mouthLevelRef }: { expression: AssistantExpression; blinking: boolean; mouthLevelRef?: { current: number } }) {
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const opening = useRef(0);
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
    if (mouth.current && mouthLevelRef) {
      opening.current = nextMouthOpening(opening.current, mouthLevelRef.current);
      // Word-boundary pulses decay so the mouth closes between words.
      mouthLevelRef.current *= 0.86;
      mouth.current.scale.set(0.55 + opening.current * 0.15, 0.35 + opening.current * 1.05, 1);
    }
  });
  const angry = expression === "angry";
  const round = expression === "surprised" || expression === "listening";
  // createElement keeps preview source-tag attributes off Three objects (see src/lib/AGENTS.md).
  const h = createElement;
  const mouthArc = expression === "speaking" || round || mouthLevelRef ? Math.PI * 2 : Math.PI;
  return h("group", { ref: head },
    h("mesh", null, h("sphereGeometry", { args: [0.95, 40, 32] }), h("meshStandardMaterial", { color: colors.face, roughness: 0.28, metalness: 0.12 })),
    h("group", { ref: eyes }, ...[-1, 1].map((side) => h("group", { key: side, position: [side * 0.32, 0.13, 0.86], rotation: [0, side * 0.1, angry ? side * 0.32 : expression === "sad" ? -side * 0.2 : 0] },
      h("mesh", { scale: [0.13, round ? 0.22 : angry ? 0.13 : 0.2, 0.07] }, h("sphereGeometry", { args: [1, 20, 16] }), h("meshStandardMaterial", { color: colors.eye })),
      h("mesh", { position: [-0.035, 0.065, 0.065], scale: [0.035, 0.045, 0.02] }, h("sphereGeometry", { args: [1, 12, 12] }), h("meshBasicMaterial", { color: colors.highlight })),
    ))),
    h("mesh", { ref: mouth, position: [0, -0.28, 0.91], rotation: [0, 0, expression === "sad" || angry ? 0 : Math.PI], scale: expression === "speaking" || round ? [0.55, 0.7, 1] : [1, 0.7, 1] },
      h("torusGeometry", { key: mouthArc, args: [0.17, 0.027, 8, 24, mouthArc] }), h("meshStandardMaterial", { color: colors.eye })),
  );
}

const AnimatedBubbleOrb = ({
  className = "h-16 w-16",
  alt = "",
  active = false,
  blinking = true,
  rgbGlow = false,
  expression = "cute",
  mouthLevelRef,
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
        {createElement("ambientLight", { intensity: 1.7 })}{createElement("directionalLight", { position: [-2, 3, 4], intensity: 2.5 })}
        <Face expression={expression} blinking={blinking} mouthLevelRef={mouthLevelRef} />
      </Canvas>
    </span>
  </span>
);

export default AnimatedBubbleOrb;