import { useEffect, useRef } from "react";
import { voiceOnsetStrength } from "@/lib/cloudOrbMotion";

export type HeartbeatState = "idle" | "listening" | "thinking" | "speaking" | "paused" | "blocked" | "error";

type Props = {
  state: HeartbeatState;
  inputLevel: number;
  outputLevel: number;
  /** Optional live level refs read every frame, for callers that meter audio without re-rendering. */
  inputLevelRef?: { current: number };
  outputLevelRef?: { current: number };
  className?: string;
};

const clamp = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

/** Beats per minute and base energy for each assistant state. */
const RHYTHM: Record<HeartbeatState, { bpm: number; energy: number }> = {
  idle: { bpm: 54, energy: 0.35 },
  paused: { bpm: 46, energy: 0.25 },
  blocked: { bpm: 46, energy: 0.22 },
  error: { bpm: 46, energy: 0.22 },
  listening: { bpm: 66, energy: 0.5 },
  thinking: { bpm: 74, energy: 0.55 },
  speaking: { bpm: 84, energy: 0.7 },
};

/** ECG-like shape for one beat, phase 0..1 → -1..1. */
const beatShape = (phase: number) => {
  const bump = (center: number, width: number, height: number) => height * Math.exp(-(((phase - center) / width) ** 2));
  return bump(0.12, 0.035, 0.18) - bump(0.2, 0.012, 0.25) + bump(0.23, 0.014, 1) - bump(0.27, 0.016, 0.42) + bump(0.45, 0.06, 0.28);
};

const palette = (dark: boolean) => dark
  ? { line: [34, 211, 238], glow: [59, 130, 246], accent: [168, 85, 247], core: [255, 255, 255] }
  : { line: [37, 99, 235], glow: [8, 145, 178], accent: [124, 58, 237], core: [255, 255, 255] };

const rgba = (rgb: number[], alpha: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

/**
 * Living heartbeat under the voice orb: a breathing core, expanding rings on each beat,
 * a flowing ECG wave and a few light particles. Reacts to real microphone and voice levels.
 */
const VoiceHeartbeat = ({ state, inputLevel, outputLevel, inputLevelRef, outputLevelRef, className }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ state, input: 0, output: 0, inputRef: inputLevelRef, outputRef: outputLevelRef });
  live.current.state = state;
  live.current.input = clamp(inputLevel);
  live.current.output = clamp(outputLevel);
  live.current.inputRef = inputLevelRef;
  live.current.outputRef = outputLevelRef;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let frame = 0;
    let last = performance.now();
    let phase = 0;
    let smoothLevel = 0;
    let slowLevel = 0;
    let flash = 0;
    let energy = RHYTHM[live.current.state].energy;
    let bpm = RHYTHM[live.current.state].bpm;
    let lastBeat = -1;
    const rings: { age: number; strength: number }[] = [];
    const particles = Array.from({ length: 14 }, (_, index) => ({ angle: (index / 14) * Math.PI * 2, radius: 0.55 + (index % 4) * 0.12, speed: 0.12 + (index % 5) * 0.04, size: 0.8 + (index % 3) * 0.5 }));
    const history = new Float32Array(160);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      const dark = document.documentElement.classList.contains("dark");
      const colors = palette(dark);
      const { state: current, inputRef, outputRef } = live.current;
      const input = Math.max(live.current.input, clamp(inputRef?.current ?? 0));
      const output = Math.max(live.current.output, clamp(outputRef?.current ?? 0));
      const target = RHYTHM[current];
      const audio = current === "speaking" ? Math.max(output, input * 0.4) : current === "listening" ? input : Math.max(input, output) * 0.5;
      smoothLevel += (audio - smoothLevel) * Math.min(1, dt * 14);
      slowLevel += (smoothLevel - slowLevel) * Math.min(1, dt * 3);
      // Each syllable (a sharp rise in the real level) blinks the core and sends a ring.
      const onset = voiceOnsetStrength(smoothLevel, slowLevel);
      if (!reduced && onset > 0.05 && flash < 0.35) { flash = Math.max(flash, onset); rings.push({ age: 0, strength: 0.5 + smoothLevel }); }
      flash = Math.max(0, flash - dt * 3.2);
      energy += (target.energy + smoothLevel * 0.45 - energy) * Math.min(1, dt * 2.5);
      bpm += (target.bpm + smoothLevel * 20 - bpm) * Math.min(1, dt * 1.5);
      phase = (phase + dt * (bpm / 60)) % 1;
      const beatIndex = Math.floor(now / (60000 / bpm));
      if (!reduced && beatIndex !== lastBeat && phase > 0.2 && phase < 0.3) { lastBeat = beatIndex; rings.push({ age: 0, strength: energy }); }

      history.copyWithin(0, 1);
      // The owner asked for a line that is never still: "reduce motion" keeps a calmer beat without rings or flashes.
      history[history.length - 1] = (reduced ? 0.6 : 1) * (beatShape(phase) * (0.55 + energy * 0.6) + Math.sin(now / 180) * smoothLevel * 0.45) + flash * 0.35;

      context.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const unit = Math.min(width / 6, height / 2);
      const pulse = Math.max(Math.max(0, beatShape(phase)) * (reduced ? 0.6 : 1), flash * 0.9);

      // Flowing ECG wave across the full width.
      const gradient = context.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, rgba(colors.accent, 0));
      gradient.addColorStop(0.3, rgba(colors.glow, 0.7));
      gradient.addColorStop(0.5, rgba(colors.line, 1));
      gradient.addColorStop(0.7, rgba(colors.glow, 0.7));
      gradient.addColorStop(1, rgba(colors.accent, 0));
      context.lineWidth = 1.6 * dpr;
      context.lineJoin = "round";
      context.strokeStyle = gradient;
      context.shadowColor = rgba(colors.line, dark ? 0.8 : 0.35);
      context.shadowBlur = (dark ? 8 : 3) * dpr;
      context.beginPath();
      for (let i = 0; i < history.length; i += 1) {
        const x = (i / (history.length - 1)) * width;
        const fromCenter = Math.abs(x - cx) / (width / 2);
        const y = cy - history[i] * (height * 0.38) * (1 - fromCenter * 0.35);
        if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.stroke();
      context.shadowBlur = 0;

      // Expanding rings on each beat.
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        ring.age += dt;
        const life = ring.age / 1.4;
        if (life >= 1) { rings.splice(i, 1); continue; }
        context.beginPath();
        context.strokeStyle = rgba(i % 2 ? colors.accent : colors.line, (1 - life) * 0.55 * ring.strength);
        context.lineWidth = (1.5 - life) * dpr;
        context.arc(cx, cy, unit * (0.35 + life * 1.3), 0, Math.PI * 2);
        context.stroke();
      }

      // Light particles orbiting the core.
      for (const particle of particles) {
        if (!reduced) particle.angle += dt * particle.speed * (0.6 + energy);
        const r = unit * (particle.radius + pulse * 0.08);
        context.beginPath();
        context.fillStyle = rgba(particle.size > 1.4 ? colors.accent : colors.line, 0.35 + energy * 0.35);
        context.arc(cx + Math.cos(particle.angle) * r, cy + Math.sin(particle.angle) * r * 0.55, particle.size * dpr, 0, Math.PI * 2);
        context.fill();
      }

      // Breathing glowing core.
      const coreRadius = unit * (0.22 + pulse * 0.1 + smoothLevel * 0.16);
      const glow = context.createRadialGradient(cx, cy, 0, cx, cy, coreRadius * 2.6);
      glow.addColorStop(0, rgba(colors.core, dark ? 0.95 : 0.9));
      glow.addColorStop(0.3, rgba(colors.line, Math.min(1, 0.6 + pulse * 0.3 + smoothLevel * 0.4)));
      glow.addColorStop(0.65, rgba(colors.glow, 0.35));
      glow.addColorStop(1, rgba(colors.accent, 0));
      context.fillStyle = glow;
      context.beginPath();
      context.arc(cx, cy, coreRadius * 2.6, 0, Math.PI * 2);
      context.fill();

      frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState === "visible") { last = performance.now(); frame = requestAnimationFrame(draw); }
    };
    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);

  return <canvas ref={canvasRef} data-testid="voice-heartbeat" data-state={state} aria-hidden="true" className={className} />;
};

export default VoiceHeartbeat;
