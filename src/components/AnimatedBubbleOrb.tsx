import { BrainCircuit, Sparkles } from "lucide-react";

type AnimatedBubbleOrbProps = {
  className?: string;
  alt?: string;
  active?: boolean;
  blinking?: boolean;
  rgbGlow?: boolean;
};

const AnimatedBubbleOrb = ({
  className = "h-16 w-16",
  alt = "",
  active = false,
  blinking: _blinking = true,
  rgbGlow = false,
}: AnimatedBubbleOrbProps) => (
  <span
    role={alt ? "img" : undefined}
    aria-label={alt || undefined}
    aria-hidden={alt ? undefined : true}
    className={`bubble-ai-orb-shell relative inline-grid shrink-0 place-items-center ${active ? "bubble-ai-reacting" : ""} ${rgbGlow ? "bubble-ai-rgb-active" : ""} ${className}`}
  >
    <span className="bubble-ai-rgb-ring" aria-hidden="true" />
    <span className="bubble-ai-float relative z-[1] grid h-full w-full place-items-center" aria-hidden="true">
      <span className="absolute inset-[7%] rounded-full border border-primary/30 bg-card shadow-card" />
      <span className="relative grid h-[76%] w-[76%] place-items-center rounded-full gradient-primary shadow-elevated">
        <BrainCircuit className="h-[55%] w-[55%] text-primary-foreground drop-shadow" strokeWidth={1.8} />
      </span>
      <span className={`absolute right-[8%] top-[8%] grid h-[28%] w-[28%] place-items-center rounded-full border border-border bg-card shadow-card ${_blinking ? "animate-pulse" : ""}`}>
        <Sparkles className="h-[62%] w-[62%] text-primary" />
      </span>
    </span>
  </span>
);

export default AnimatedBubbleOrb;