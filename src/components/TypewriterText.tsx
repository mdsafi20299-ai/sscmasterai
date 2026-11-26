import { useEffect, useState } from "react";

type Props = { text: string; typeMs?: number; holdMs?: number; className?: string };

const TypewriterText = ({ text, typeMs = 70, holdMs = 900, className = "" }: Props) => {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"typing" | "holding" | "erasing">("typing");

  useEffect(() => {
    let id: number;
    if (phase === "typing") {
      if (i < text.length) id = window.setTimeout(() => setI(i + 1), typeMs);
      else id = window.setTimeout(() => setPhase("erasing"), holdMs);
    } else if (phase === "erasing") {
      if (i > 0) id = window.setTimeout(() => setI(i - 1), typeMs / 2);
      else id = window.setTimeout(() => setPhase("typing"), 400);
    }
    return () => clearTimeout(id);
  }, [i, phase, text, typeMs, holdMs]);

  return (
    <span className={className}>
      {text.slice(0, i)}
      <span className="opacity-60">▍</span>
    </span>
  );
};

export default TypewriterText;
