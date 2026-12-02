import bubbleAiOrb from "@/assets/bubble-ai-orb.png";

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
  blinking = true,
  rgbGlow = false,
}: AnimatedBubbleOrbProps) => (
  <span className={`bubble-ai-orb-shell relative inline-block shrink-0 ${active ? "bubble-ai-reacting" : ""} ${rgbGlow ? "bubble-ai-rgb-active" : ""} ${className}`}>
    <span className="bubble-ai-rgb-ring" aria-hidden="true" />
    <span className="relative block h-full w-full">
      <img
        src={bubbleAiOrb}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        loading="lazy"
        width={1024}
        height={1024}
        className="bubble-ai-float relative z-[1] h-full w-full object-contain"
      />
      <span className="bubble-ai-eye-mask bubble-ai-left" aria-hidden="true" />
      <span className="bubble-ai-eye-mask bubble-ai-right" aria-hidden="true" />
      <span className={`bubble-ai-eye bubble-ai-left ${blinking ? "bubble-ai-eye-blink" : ""}`} aria-hidden="true"><i /></span>
      <span className={`bubble-ai-eye bubble-ai-right ${blinking ? "bubble-ai-eye-blink bubble-ai-eye-delay" : ""}`} aria-hidden="true"><i /></span>
    </span>
  </span>
);

export default AnimatedBubbleOrb;