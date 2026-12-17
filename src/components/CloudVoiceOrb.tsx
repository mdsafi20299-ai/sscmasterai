import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Color, Mesh, PlaneGeometry, ShaderMaterial, Texture, TextureLoader } from "three";
import { getVoicePersonaCard, type VoicePersonaId } from "@/data/voicePersonas";
import { cloudOrbMotion, orbStretch, voiceOnsetStrength, type CloudOrbState } from "@/lib/cloudOrbMotion";

const fragmentShader = `
uniform sampler2D artwork;
uniform float time;
uniform float amplitude;
uniform float smokeDensity;
uniform float voiceBlink;
uniform float swirl;
uniform float pulse;
uniform vec3 highlight;
varying vec2 uvPosition;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float cloud(vec2 p) {
  float n=0., w=0.5;
  for(int i=0;i<4;i++){n+=noise(p)*w;p=p*2.03+vec2(5.2,1.7);w*=0.5;}
  return n;
}
void main() {
  vec2 c=(uvPosition-0.5)/(1.0+pulse);
  float a=swirl*(1.0-length(c)*1.6);
  c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;
  vec2 p=c+0.5;
  float r=length(p-0.5)*2.0;
  if(r>1.0) discard;
  // Two cloud layers flow in different directions so the inside never looks still.
  vec2 current=vec2(time*0.65,-time*0.32);
  float flow=cloud(p*4.0+current);
  float detail=cloud(p*7.0+vec2(-time*0.6,time*0.2)+flow);
  float counter=cloud(p*3.0+vec2(-time*0.28,time*0.45)+detail*0.6);
  // Three translucent internal mist layers move at different speeds and directions.
  float mistSlow=cloud(p*2.1+vec2(time*0.16,-time*0.13));
  float mistMid=cloud(p*4.6+vec2(-time*0.31,time*0.24)+mistSlow*0.72);
  float mistFine=cloud(p*8.2+vec2(time*0.39,-time*0.34)+mistMid*0.45);
  float mistDensity=smoothstep(0.34,0.68,mistSlow*0.48+mistMid*0.36+mistFine*0.16);
  float mistHollow=smoothstep(0.5,0.82,detail)*0.35;
  float mist=clamp(mistDensity*(0.82-mistHollow)+(1.0-mistMid)*0.1,0.0,1.0);
  float envelope=1.0-smoothstep(0.7,1.0,r);
  vec2 drift=vec2(flow-0.5+counter*0.35-0.17,detail-0.5-counter*0.3+0.15)*(0.26+amplitude*0.14)*envelope;
  vec4 reference=texture2D(artwork,clamp((p-0.5)*0.88+0.5+drift,0.01,0.99));
  // Mist stays inside the orb: no added horizontal smoke band or dark edge.
  vec3 color=reference.rgb;
  // A bank of soft white cloud that visibly travels across the sphere and keeps reshaping.
  float bank=cloud(p*2.6+vec2(time*0.42,time*0.17)+vec2(mistSlow,flow)*0.55);
  float puffs=smoothstep(0.46,0.74,bank)*(0.55+0.45*mistFine);
  color=mix(color,highlight,puffs*(0.34+smokeDensity*0.4)*envelope);
  float blink=voiceBlink*(0.24+mist*0.76)*envelope;
  float smokeGlow=clamp(mist*smokeDensity*0.72*envelope+blink*0.8,0.0,1.0);
  color=mix(color,highlight,smokeGlow);
  // Soft internal light waves; brighter with the real voice level.
  float wave=smoothstep(0.55,1.0,sin((p.y+flow*0.35)*9.0-time*2.2)*0.5+0.5)*(0.05+amplitude*0.22);
  float shimmer=smoothstep(0.62,0.9,counter)*(0.07+amplitude*0.2);
  color=mix(color,highlight,(wave+shimmer)*envelope);
  color=mix(color,highlight,amplitude*0.18*envelope);
  color*=1.0+amplitude*0.25+blink*0.18;
  gl_FragColor=vec4(color,reference.a*(1.0-smoothstep(0.985,1.0,r)));
}`;

function CloudSurface({ texture, state, inputLevel, outputLevel, reduced }: {
  texture: Texture; state: CloudOrbState; inputLevel: number; outputLevel: number; reduced: boolean;
}) {
  const viewport = useThree((value) => value.viewport);
  const fastLevel = useRef(0);
  const slowLevel = useRef(0);
  const blinkLevel = useRef(0);
  const material = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const token = css.getPropertyValue("--orb-cloud-highlight").trim();
    return new ShaderMaterial({
      transparent: true,
      uniforms: { artwork: { value: texture }, time: { value: 0 }, amplitude: { value: 0 }, smokeDensity: { value: 0.2 }, voiceBlink: { value: 0 }, swirl: { value: 0 }, pulse: { value: 0 }, highlight: { value: new Color(`hsl(${token.replace(/\s+/g, ", ")})`) } },
      vertexShader: "varying vec2 uvPosition; void main(){ uvPosition=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader,
    });
  }, [texture]);
  const surface = useMemo(() => new Mesh(new PlaneGeometry(2, 2), material), [material]);
  useEffect(() => () => surface.geometry.dispose(), [surface]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    const motion = cloudOrbMotion(state, inputLevel, outputLevel);
    fastLevel.current += (motion.amplitude - fastLevel.current) * Math.min(1, delta * 24);
    slowLevel.current += (fastLevel.current - slowLevel.current) * Math.min(1, delta * 3.5);
    const onset = voiceOnsetStrength(fastLevel.current, slowLevel.current);
    if (!reduced && onset > 0.05) blinkLevel.current = Math.max(blinkLevel.current, onset);
    blinkLevel.current = Math.max(0, blinkLevel.current - delta * 3.6);
    // The owner asked for clouds that never stand still: with "reduce motion" on they still drift, only slower and without pulses.
    material.uniforms.time.value += Math.min(delta, 0.05) * motion.speed * (reduced ? 0.55 : 1);
    material.uniforms.amplitude.value = reduced ? 0 : motion.amplitude;
    material.uniforms.smokeDensity.value = motion.smokeDensity;
    material.uniforms.voiceBlink.value = reduced ? 0 : blinkLevel.current;
    const elapsed = material.uniforms.time.value;
    material.uniforms.swirl.value += ((reduced ? 0 : motion.swirl * Math.sin(elapsed * 1.7)) - material.uniforms.swirl.value) * 0.08;
    material.uniforms.pulse.value += ((reduced ? 0 : motion.pulse) - material.uniforms.pulse.value) * 0.2;
    surface.position.y = reduced ? 0 : Math.sin(elapsed * 6) * motion.float * viewport.height;
    surface.scale.setScalar(Math.min(viewport.width, viewport.height) / 2);
  });
  // Preview source tags contain hyphens, which R3F treats as nested Three properties.
  // createElement avoids injecting DOM-only attributes into a Three object.
  return createElement("primitive", { object: surface });
}

export default function CloudVoiceOrb({ personaId, state = "idle", inputLevel = 0, outputLevel = 0, className = "", still = false }: {
  personaId: VoicePersonaId; state?: CloudOrbState; inputLevel?: number; outputLevel?: number; className?: string;
  /** Show the clean artwork without any animation (menu thumbnails). */
  still?: boolean;
}) {
  const persona = getVoicePersonaCard(personaId);
  if (still) {
    return <span className={`cloud-voice-orb cloud-voice-orb--still ${className}`} role="img" aria-label={`${persona?.name ?? "AI"} orb`}>
      <img src={persona?.imageUrl} alt="" loading="lazy" decoding="async" className="cloud-voice-orb-fallback" />
    </span>;
  }
  return <AnimatedCloudVoiceOrb personaId={personaId} state={state} inputLevel={inputLevel} outputLevel={outputLevel} className={className} />;
}

function AnimatedCloudVoiceOrb({ personaId, state, inputLevel, outputLevel, className }: {
  personaId: VoicePersonaId; state: CloudOrbState; inputLevel: number; outputLevel: number; className: string;
}) {
  const persona = getVoicePersonaCard(personaId);
  const [texture, setTexture] = useState<Texture | null>(null);
  const [visible, setVisible] = useState(true);
  const container = useRef<HTMLSpanElement>(null);
  const reduced = Boolean(useReducedMotion());
  const dragStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const [stretch, setStretch] = useState({ angle: 0, scale: 1, shift: 0 });
  const endDrag = () => { dragStart.current = null; setStretch({ angle: 0, scale: 1, shift: 0 }); };
  useEffect(() => {
    if (!persona) return;
    let disposed = false;
    setTexture(null);
    const loaded = new TextureLoader().load(persona.imageUrl, (value) => {
      if (disposed) value.dispose();
      else setTexture(value);
    }, undefined, () => setTexture(null));
    return () => { disposed = true; loaded.dispose(); };
  }, [persona?.imageUrl]);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    let intersecting = true;
    const update = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry?.isIntersecting ?? false; update(); });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  const deg = (stretch.angle * 180) / Math.PI;
  const transform = stretch.scale === 1 ? undefined
    : `translate(${Math.cos(stretch.angle) * stretch.shift}px, ${Math.sin(stretch.angle) * stretch.shift}px) rotate(${deg}deg) scale(${stretch.scale}, ${2 - stretch.scale * 0.85 - 0.15}) rotate(${-deg}deg)`;
  return <span ref={container} className={`cloud-voice-orb ${className}`} role="img" aria-label={`${persona?.name ?? "AI"} animated cloud orb`}
    data-stretched={stretch.scale > 1 ? "true" : "false"}
    style={{ transform, transition: dragStart.current ? "none" : "transform 420ms cubic-bezier(.34,1.56,.64,1)", touchAction: "none" }}
    onPointerDown={(event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }}
    onPointerMove={(event) => {
      const start = dragStart.current;
      if (!start || start.id !== event.pointerId) return;
      setStretch(orbStretch(event.clientX - start.x, event.clientY - start.y, event.currentTarget.clientWidth || 200));
    }}
    onPointerUp={endDrag}
    onPointerCancel={endDrag}>
    <img src={persona?.imageUrl} alt="" className="cloud-voice-orb-fallback" />
    {/* Drifting cloud for phones where 3D graphics are unavailable; the canvas covers it when it runs. */}
    <span className="cloud-voice-orb-drift" aria-hidden="true" />
    {texture && <Canvas orthographic camera={{ position: [0, 0, 2], zoom: 1 }} dpr={[1, 1.5]} frameloop={visible ? "always" : "demand"} gl={{ alpha: true, antialias: true }} resize={{ debounce: 100 }}>
      <CloudSurface texture={texture} state={state} inputLevel={inputLevel} outputLevel={outputLevel} reduced={reduced} />
    </Canvas>}
  </span>;
}