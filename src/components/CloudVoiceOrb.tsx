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
uniform float rise;
uniform vec3 highlight;
varying vec2 uvPosition;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float cloud(vec2 p) {
  float n=0., w=0.5;
  for(int i=0;i<5;i++){n+=noise(p)*w;p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(5.2,1.7);w*=0.5;}
  return n;
}
void main() {
  vec2 c=(uvPosition-0.5)/(1.0+pulse);
  float r=length(c)*2.0;
  if(r>1.0) discard;
  // The chosen character's own colours: deep sky from the top of its artwork, pale haze from the middle.
  vec3 deep=texture2D(artwork,vec2(0.42,0.86)).rgb;
  vec3 pale=texture2D(artwork,vec2(0.5,0.6)).rgb;
  // The whole cloud layer rocks slowly, like the reference recording, and leans a little more with the voice.
  float tilt=0.3*sin(time*0.62)+0.14*sin(time*1.37+1.7)+swirl*0.55;
  vec2 q=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*c;
  vec2 wind=vec2(time*0.26,time*0.07);
  // Warping the cloud coordinates with another cloud field makes them billow instead of slide.
  vec2 warp=vec2(cloud(q*2.3+wind+vec2(0.,3.1)),cloud(q*2.3-wind.yx+vec2(5.7,1.3)))-0.5;
  float ridge=cloud(vec2(q.x*1.7+time*0.34,time*0.15))-0.5;
  float horizon=-0.03+0.07*sin(q.x*3.1+time*0.9)+ridge*0.36+rise;
  float body=cloud(q*3.4+warp*1.5+wind*2.0);
  float edge=q.y-horizon-(body-0.5)*0.32;
  // A thick white bank fills the lower part with a soft, moving top.
  float bank=1.0-smoothstep(-0.1,0.17,edge);
  // Thin wisps of smoke peel off the bank and climb.
  float strands=cloud(vec2(q.x*5.0+warp.x*2.4+time*0.3,q.y*2.2-time*0.55+warp.y*2.0));
  float wisps=smoothstep(0.5,0.84,strands)*(1.0-smoothstep(0.0,0.44,edge))*(0.4+smokeDensity*0.9);
  float cover=clamp(bank+wisps*(1.0-bank),0.0,1.0);
  float haze=smoothstep(0.55,0.9,cloud(q*1.8+vec2(-time*0.16,time*0.05)+warp))*0.2*(0.5+smokeDensity);
  vec3 sky=mix(pale,deep,smoothstep(-0.3,0.45,c.y));
  sky=mix(sky,highlight,haze);
  float shade=cloud(q*4.6+warp*2.2-wind*3.0);
  vec3 mist=mix(mix(pale,highlight,0.6),highlight,smoothstep(0.25,0.75,shade));
  mist=mix(mist,highlight,(1.0-smoothstep(-0.5,0.0,edge))*0.55);
  vec3 color=mix(sky,mist,cover);
  // Each spoken sound lights the smoke for a moment.
  color=mix(color,highlight,voiceBlink*0.24*(0.35+cover*0.65));
  color*=1.0+amplitude*0.1;
  gl_FragColor=vec4(color,1.0-smoothstep(0.985,1.0,r));
}`;

function CloudSurface({ texture, state, inputLevel, outputLevel, smokeSpeed, reduced }: {
  texture: Texture; state: CloudOrbState; inputLevel: number; outputLevel: number; smokeSpeed: number; reduced: boolean;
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
      uniforms: { artwork: { value: texture }, time: { value: 0 }, amplitude: { value: 0 }, smokeDensity: { value: 0.2 }, voiceBlink: { value: 0 }, swirl: { value: 0 }, pulse: { value: 0 }, rise: { value: 0 }, highlight: { value: new Color(`hsl(${token.replace(/\s+/g, ", ")})`) } },
      vertexShader: "varying vec2 uvPosition; void main(){ uvPosition=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader,
    });
  }, [texture]);
  const surface = useMemo(() => new Mesh(new PlaneGeometry(2, 2), material), [material]);
  useEffect(() => () => surface.geometry.dispose(), [surface]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    const motion = cloudOrbMotion(state, inputLevel, outputLevel, smokeSpeed);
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
    material.uniforms.rise.value += ((reduced ? 0 : motion.rise) - material.uniforms.rise.value) * Math.min(1, delta * 6);
    surface.position.y = reduced ? 0 : Math.sin(elapsed * 6) * motion.float * viewport.height;
    surface.scale.setScalar(Math.min(viewport.width, viewport.height) / 2);
  });
  // Preview source tags contain hyphens, which R3F treats as nested Three properties.
  // createElement avoids injecting DOM-only attributes into a Three object.
  return createElement("primitive", { object: surface });
}

export default function CloudVoiceOrb({ personaId, state = "idle", inputLevel = 0, outputLevel = 0, smokeSpeed = 1, className = "", still = false }: {
  personaId: VoicePersonaId; state?: CloudOrbState; inputLevel?: number; outputLevel?: number; smokeSpeed?: number; className?: string;
  /** Show the clean artwork without any animation (menu thumbnails). */
  still?: boolean;
}) {
  const persona = getVoicePersonaCard(personaId);
  if (still) {
    return <span className={`cloud-voice-orb cloud-voice-orb--still ${className}`} role="img" aria-label={`${persona?.name ?? "AI"} orb`}>
      <img src={persona?.imageUrl} alt="" loading="lazy" decoding="async" className="cloud-voice-orb-fallback" />
    </span>;
  }
  return <AnimatedCloudVoiceOrb personaId={personaId} state={state} inputLevel={inputLevel} outputLevel={outputLevel} smokeSpeed={smokeSpeed} className={className} />;
}

function AnimatedCloudVoiceOrb({ personaId, state, inputLevel, outputLevel, smokeSpeed, className }: {
  personaId: VoicePersonaId; state: CloudOrbState; inputLevel: number; outputLevel: number; smokeSpeed: number; className: string;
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
      <CloudSurface texture={texture} state={state} inputLevel={inputLevel} outputLevel={outputLevel} smokeSpeed={smokeSpeed} reduced={reduced} />
    </Canvas>}
  </span>;
}