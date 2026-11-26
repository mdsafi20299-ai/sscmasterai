import { useNavigate } from "react-router-dom";
import { Crown, Check, X, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTrial } from "@/contexts/TrialContext";

import { priceBn, toBn, YEARLY_SAVING } from "@/lib/pricing";

const PaywallModal = () => {
  const { showPaywall, closePaywall, daysLeft } = useTrial();
  const navigate = useNavigate();

  const goPremium = () => {
    closePaywall();
    navigate("/subscription");
  };

  return (
    <AnimatePresence>
      {showPaywall && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={closePaywall}
        >
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 22 }}
            className="bg-card w-full max-w-md rounded-3xl overflow-hidden shadow-elevated relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closePaywall}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-muted flex items-center justify-center"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>

            <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-pink-600 p-6 text-center text-white">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-3">
                <Crown className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold">আপনার ফ্রি ট্রায়াল শেষ! 🎯</h2>
              <p className="text-sm opacity-90 mt-1">
                {daysLeft === 0
                  ? "৩ দিনের ফ্রি ট্রায়াল শেষ হয়েছে"
                  : `${daysLeft} দিন বাকি আছে`}
              </p>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-center text-sm text-muted-foreground">
                সব ফিচার ব্যবহার করতে Premium কিনুন
              </p>

              <div className="space-y-2 bg-muted/40 rounded-2xl p-4">
                {[
                  "Unlimited AI প্রশ্নোত্তর",
                  "সব বিষয়ের প্রশ্নব্যাংক",
                  "Mock Test ও Daily Quiz",
                  "PDF রিপোর্ট ডাউনলোড",
                  "Voice + Image স্ক্যান",
                ].map((f) => (
                  <div key={f} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 text-emerald-600" />
                    </div>
                    <span className="text-sm text-foreground">{f}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={goPremium}
                  className="py-3 rounded-2xl border-2 border-primary bg-primary/5 text-foreground font-bold active:scale-[0.98] transition-transform flex flex-col items-center"
                >
                  <span className="text-xs text-muted-foreground">মাসিক</span>
                  <span className="text-lg">{priceBn("monthly")}<span className="text-[10px] font-normal">/মাস</span></span>
                </button>
                <button
                  onClick={goPremium}
                  className="py-3 rounded-2xl gradient-primary text-primary-foreground font-bold shadow-elevated active:scale-[0.98] transition-transform flex flex-col items-center relative"
                >
                  <span className="absolute -top-2 right-2 bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">SAVE {toBn(YEARLY_SAVING)}</span>
                  <span className="text-xs opacity-90">বার্ষিক</span>
                  <span className="text-lg flex items-center gap-1"><Sparkles className="w-3 h-3" />{priceBn("yearly")}<span className="text-[10px] font-normal">/বছর</span></span>
                </button>
              </div>

              <button
                onClick={closePaywall}
                className="w-full py-2.5 text-xs text-muted-foreground"
              >
                পরে দেখব
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PaywallModal;
