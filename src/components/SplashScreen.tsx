import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import appLogo from "@/assets/ssc-master-ai-logo.svg";

const SplashScreen = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 5000;
    const id = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(p);
      if (p >= 100) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0a1428]"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative p-[6px] rounded-[36px]"
      >
        <div className="absolute inset-0 rounded-[36px] rainbow-ring animate-spin-slow" style={{ animation: "spin 4s linear infinite" }} />
        <div className="absolute inset-0 rounded-[36px] rainbow-ring blur-xl opacity-60" />
        <img
          src={appLogo}
          alt="SSC Master AI"
          className="relative w-40 h-40 rounded-[32px] shadow-2xl"
        />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 text-white/80 text-sm font-medium tracking-wide"
      >
        পড়ো • বুঝো • সফল হও
      </motion.p>

      {/* Progress bar */}
      <div className="mt-8 w-56">
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{
              width: `${progress}%`,
              background:
                "linear-gradient(90deg,#ff0000,#ff8a00,#ffe600,#00d26a,#00b8ff,#4b3bff,#c026d3,#ff0080)",
            }}
          />
        </div>
        <p className="mt-2 text-center text-[11px] font-semibold text-white/70 tabular-nums">
          {Math.floor(progress)}%
        </p>
      </div>
    </motion.div>
  );
};

export default SplashScreen;
