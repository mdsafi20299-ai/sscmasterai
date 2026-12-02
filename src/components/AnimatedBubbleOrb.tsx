import logo from "@/assets/app-logo.png";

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
    <span
      className={`bubble-ai-float relative z-[1] flex h-full w-full items-center justify-center overflow-hidden rounded-full ${_blinking && active ? "animate-pulse" : ""}`}
      style={{ background: "radial-gradient(circle at 30% 30%, hsl(217 91% 55%), hsl(240 60% 20%))", border: "2.5px solid rgba(255,255,255,0.7)", boxShadow: rgbGlow ? undefined : "0 8px 24px hsl(var(--primary) / 0.5)" }}
      aria-hidden="true"
    >
      <img src={logo} alt="" className="h-[70%] w-[70%] object-contain drop-shadow" />
    </span>
  </span>
);

export default AnimatedBubbleOrb;