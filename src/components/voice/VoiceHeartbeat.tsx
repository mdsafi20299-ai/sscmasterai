import { useEffect, useRef } from "react";
import { voiceOnsetStrength } from "@/lib/cloudOrbMotion";
import { ecgSample, heartContraction, HEART_RHYTHM, type HeartbeatState } from "@/lib/heartbeatWave";

export type { HeartbeatState } from "@/lib/heartbeatWave";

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

const palette = (dark: boolean) => dark
  ? { line: [34, 211, 238], glow: [59, 130, 246], accent: [168, 85, 247], core: [255, 255, 255] }
  : { line: [37, 99, 235], glow: [8, 145, 178], accent: [124, 58, 237], core: [255, 255, 255] };

const rgba = (rgb: number[], alpha: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

const SAMPLES = 220;

/** Heart outline centred on 0,0 and about 2 units wide. */
const traceHeart = (context: CanvasRenderingContext2D, cx: number, cy: number, size: number) => {
  context.beginPath();
  context.moveTo(cx, cy + size * 0.9);
  context.bezierCurveTo(cx - size * 1.45, cy - size * 0.05, cx - size * 0.72, cy - size * 1.12, cx, cy - size * 0.38);
  context.bezierCurveTo(cx + size * 0.72, cy - size * 1.12, cx + size * 1.45, cy - size * 0.05, cx, cy + size * 0.9);
  context.closePath();
};

/**
 * Living heartbeat under the voice orb, drawn like a heart monitor: a heart that contracts twice per
 * beat (lub-dub) and a PQRST trace sweeping out of it with a bright leading point and a fading tail.
 * The rhythm follows the assistant state; real microphone and voice levels add energy and blinks.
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
    let beat = 0;
    let smoothLevel = 0;
    let slowLevel = 0;
    let flash = 0;
    let halo = 0;
    let energy = HEART_RHYTHM[live.current.state].energy;
    let bpm = HEART_RHYTHM[live.current.state].bpm;
    let sampleDebt = 0;
    const history = new Float32Array(SAMPLES);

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
      const target = HEART_RHYTHM[current];
      const audio = current === "speaking" ? Math.max(output, input * 0.4) : current === "listening" ? input : Math.max(input, output) * 0.5;
      smoothLevel += (audio - smoothLevel) * Math.min(1, dt * 14);
      slowLevel += (smoothLevel - slowLevel) * Math.min(1, dt * 3);
      // Each syllable (a sharp rise in the real level) blinks the heart and the trace.
      const onset = voiceOnsetStrength(smoothLevel, slowLevel);
      if (!reduced && onset > 0.05 && flash < 0.35) flash = Math.max(flash, onset);
      flash = Math.max(0, flash - dt * 3.2);
      energy += (target.energy + smoothLevel * 0.45 - energy) * Math.min(1, dt * 2.5);
      bpm += (target.bpm + smoothLevel * 20 - bpm) * Math.min(1, dt * 1.5);

      // Advance the trace at a steady paper speed so every beat keeps its true shape.
      sampleDebt += dt * 96;
      while (sampleDebt >= 1) {
        sampleDebt -= 1;
        const step = (bpm / 60) / 96;
        phase += step;
        if (phase >= 1) { phase -= 1; beat += 1; if (!reduced) halo = 1; }
        history.copyWithin(0, 1);
        history[SAMPLES - 1] = (reduced ? 0.65 : 1) * ecgSample(phase, beat) * (0.6 + energy * 0.55)
          + Math.sin(now / 150 + phase * 9) * smoothLevel * 0.2 + flash * 0.22;
      }
      halo = Math.max(0, halo - dt * 1.9);
      const squeeze = heartContraction(phase) * (reduced ? 0.5 : 1);

      context.clearRect(0, 0, width, height);
      const cy = height / 2;
      const heartSize = height * 0.2;
      const heartX = height * 0.52;
      const traceStart = heartX + heartSize * 1.9;
      const traceEnd = width - 6 * dpr;

      // Faint monitor grid behind the trace.
      context.lineWidth = dpr * 0.5;
      context.strokeStyle = rgba(colors.glow, dark ? 0.1 : 0.08);
      context.beginPath();
      const cell = height / 6;
      for (let x = traceStart; x <= traceEnd; x += cell) { context.moveTo(x, height * 0.08); context.lineTo(x, height * 0.92); }
      for (let y = cell; y < height; y += cell) { context.moveTo(traceStart, y); context.lineTo(traceEnd, y); }
      context.stroke();

      // PQRST trace: old samples fade away to the left, the newest point leads on the right.
      const fade = context.createLinearGradient(traceStart, 0, traceEnd, 0);
      fade.addColorStop(0, rgba(colors.accent, 0));
      fade.addColorStop(0.35, rgba(colors.glow, 0.55));
      fade.addColorStop(1, rgba(colors.line, 1));
      const yAt = (index: number) => cy - history[index] * height * 0.36;
      const xAt = (index: number) => traceStart + (index / (SAMPLES - 1)) * (traceEnd - traceStart);
      context.lineJoin = "round";
      context.lineCap = "round";
      context.strokeStyle = fade;
      context.shadowColor = rgba(colors.line, dark ? 0.85 : 0.4);
      for (const pass of [{ width: 3.4, blur: dark ? 12 : 5, alpha: 0.35 }, { width: 1.5, blur: dark ? 4 : 1, alpha: 1 }]) {
        context.globalAlpha = pass.alpha;
        context.lineWidth = pass.width * dpr;
        context.shadowBlur = pass.blur * dpr;
        context.beginPath();
        for (let i = 0; i < SAMPLES; i += 1) { if (i === 0) context.moveTo(xAt(i), yAt(i)); else context.lineTo(xAt(i), yAt(i)); }
        context.stroke();
      }
      context.globalAlpha = 1;
      const headY = yAt(SAMPLES - 1);
      const head = context.createRadialGradient(traceEnd, headY, 0, traceEnd, headY, (5 + flash * 5) * dpr);
      head.addColorStop(0, rgba(colors.core, 1));
      head.addColorStop(0.4, rgba(colors.line, 0.85));
      head.addColorStop(1, rgba(colors.line, 0));
      context.shadowBlur = 0;
      context.fillStyle = head;
      context.beginPath();
      context.arc(traceEnd, headY, (5 + flash * 5) * dpr, 0, Math.PI * 2);
      context.fill();

      // Soft halo breathing out of the heart on every beat.
      if (halo > 0) {
        const reach = heartSize * (1.5 + (1 - halo) * 1.9);
        const ring = context.createRadialGradient(heartX, cy, heartSize * 0.7, heartX, cy, reach);
        ring.addColorStop(0, rgba(colors.line, 0));
        ring.addColorStop(0.6, rgba(colors.line, 0.3 * halo * (0.6 + energy)));
        ring.addColorStop(1, rgba(colors.accent, 0));
        context.fillStyle = ring;
        context.beginPath();
        context.arc(heartX, cy, reach, 0, Math.PI * 2);
        context.fill();
      }

      // The heart itself: swells on the strong first contraction, less on the second.
      const size = heartSize * (1 + squeeze * 0.2 + smoothLevel * 0.12 + flash * 0.1);
      const fill = context.createRadialGradient(heartX - size * 0.35, cy - size * 0.45, size * 0.1, heartX, cy, size * 1.5);
      fill.addColorStop(0, rgba(colors.core, 0.95));
      fill.addColorStop(0.3, rgba(colors.line, 1));
      fill.addColorStop(1, rgba(colors.accent, 0.95));
      context.shadowColor = rgba(colors.line, dark ? 0.9 : 0.45);
      context.shadowBlur = (6 + squeeze * 12 + flash * 10) * dpr;
      context.fillStyle = fill;
      traceHeart(context, heartX, cy - size * 0.02, size);
      context.fill();
      context.shadowBlur = 0;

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
