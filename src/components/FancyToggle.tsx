import { motion } from "framer-motion";

type Props = { value: boolean; onChange: (v: boolean) => void; className?: string; disabled?: boolean };

const FancyToggle = ({ value, onChange, className = "", disabled = false }: Props) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!value)}
      aria-pressed={value}
      className={`relative w-14 h-7 rounded-full overflow-hidden shrink-0 shadow-inner border border-white/10 active:scale-95 transition-transform disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      style={{
        background: value
          ? "linear-gradient(135deg,#2a1157 0%,#6d28d9 45%,#c026d3 100%)"
          : "linear-gradient(135deg,#ffd3b6 0%,#e2b0ff 45%,#a2d8ff 100%)",
      }}
    >
      {/* Decorations */}
      {value ? (
        <>
          <span className="absolute top-1 left-2 text-[7px] text-white/90">✦</span>
          <span className="absolute bottom-1 left-4 text-[6px] text-white/70">✦</span>
          <span className="absolute top-2 left-6 text-[5px] text-white/60">✦</span>
          <span className="absolute bottom-0.5 left-1.5 w-3 h-2 rounded-full bg-white/25 blur-[1px]" />
        </>
      ) : (
        <>
          <span className="absolute bottom-0.5 right-1.5 w-3.5 h-2 rounded-full bg-white/70 blur-[1px]" />
          <span className="absolute top-1 right-3 w-2 h-1.5 rounded-full bg-white/80 blur-[0.5px]" />
        </>
      )}
      {/* Knob */}
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-lg"
        style={{ left: value ? "calc(100% - 26px)" : "2px" }}
      />
    </button>
  );
};

export default FancyToggle;
