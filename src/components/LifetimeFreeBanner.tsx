import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { isLifetimeFree } from "@/lib/perks";

const SEEN_KEY = "ssc_lifetime_first_shown";

/**
 * Dark-pink / white bubble message for lifetime-free accounts.
 * First ever login → 10 seconds. Every later app open → 3 seconds.
 */
const LifetimeFreeBanner = () => {
  const { user } = useAuth();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const email = user?.email;
    if (!isLifetimeFree(email)) return;
    if (sessionStorage.getItem("ssc_lifetime_session") === "1") return;
    sessionStorage.setItem("ssc_lifetime_session", "1");

    const first = localStorage.getItem(SEEN_KEY) !== "1";
    localStorage.setItem(SEEN_KEY, "1");
    setShow(true);
    const t = setTimeout(() => setShow(false), first ? 10000 : 3000);
    return () => clearTimeout(t);
  }, [user?.email]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] w-[92%] max-w-sm"
        >
          <div className="relative rounded-[26px] px-5 py-4 shadow-2xl bg-gradient-to-br from-[#9d0b4d] via-[#c2185b] to-[#7a0938] border border-white/25">
            <div className="absolute -top-2 left-8 w-4 h-4 rotate-45 bg-[#c2185b] border-l border-t border-white/25" />
            <p className="text-white font-extrabold text-[15px] leading-snug">
              🎉 Safi Shekh আপনাকে Life Time Free করে দিয়েছে
            </p>
            <p className="text-white/85 text-[11px] mt-1">
              সব প্রিমিয়াম ফিচার আজীবন আনলক — কোনো পেমেন্ট লাগবে না।
            </p>
            <div className="mt-3 flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 flex-1 rounded-full bg-white/35 overflow-hidden">
                  <motion.span
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 1.2, delay: i * 0.25, repeat: Infinity }}
                    className="block h-full bg-white"
                  />
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LifetimeFreeBanner;
