import { useEffect, useRef } from "react";

type Props = { text: string; className?: string };

const ParticleText = ({ text, className = "" }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(260, Math.floor(rect.width));
    const H = Math.max(72, Math.floor(rect.height));
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Render text to off-screen to sample pixels
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d")!;
    octx.fillStyle = "#fff";
    octx.font = `900 ${Math.floor(H * 0.45)}px Inter, Noto Sans Bengali, ui-sans-serif, system-ui, -apple-system`;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillText(text, W / 2, H / 2);
    const data = octx.getImageData(0, 0, W, H).data;

    // Sample target points
    type P = { tx: number; ty: number; x: number; y: number; vx: number; vy: number };
    const targets: { tx: number; ty: number }[] = [];
    const step = 3;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if (data[(y * W + x) * 4 + 3] > 128) targets.push({ tx: x, ty: y });
      }
    }

    const particles: P[] = targets.map((t) => ({
      ...t,
      x: t.tx,
      y: t.ty,
      vx: 0,
      vy: 0,
    }));

    let phase: "form" | "hold" | "scatter" = "hold";
    let phaseStart = performance.now();

    const COLORS = ["#ff5e7e", "#ffb84d", "#ffe14d", "#5fffb4", "#5fd0ff", "#7a6bff", "#d56bff"];

    let raf = 0;
    const tick = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      const elapsed = t - phaseStart;

      if (phase === "hold") {
        ctx.save();
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = `900 ${Math.floor(H * 0.45)}px Inter, Noto Sans Bengali, ui-sans-serif, system-ui, -apple-system`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, W / 2, H / 2);
        ctx.restore();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let ax = 0, ay = 0;
        if (phase === "form" || phase === "hold") {
          ax = (p.tx - p.x) * 0.06;
          ay = (p.ty - p.y) * 0.06;
        } else {
          // scatter upward
          ay = -0.25;
          ax = (Math.random() - 0.5) * 0.4;
        }
        p.vx = (p.vx + ax) * 0.82;
        p.vy = (p.vy + ay) * 0.82;
        p.x += p.vx;
        p.y += p.vy;

        ctx.fillStyle = COLORS[i % COLORS.length];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (phase === "form" && elapsed > 1700) { phase = "hold"; phaseStart = t; }
      else if (phase === "hold" && elapsed > 1300) {
        phase = "scatter"; phaseStart = t;
        // reset velocities so scatter starts clean
        for (const p of particles) { p.vx = (Math.random() - 0.5) * 1.6; p.vy = -2 - Math.random() * 2.4; }
      }
      else if (phase === "scatter" && elapsed > 1400) {
        phase = "form"; phaseStart = t;
        // respawn from bottom
        for (const p of particles) {
          p.x = Math.random() * W;
          p.y = H + Math.random() * 40;
          p.vx = 0; p.vy = 0;
        }
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);

  return <canvas ref={canvasRef} className={className} />;
};

export default ParticleText;
