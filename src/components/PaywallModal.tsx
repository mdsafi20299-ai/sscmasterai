import { useNavigate } from "react-router-dom";
import { Crown, Check, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTrial } from "@/contexts/TrialContext";
import { Button } from "@/components/ui/button";

const PaywallModal = () => {
  const { showPaywall, closePaywall, daysLeft, freeTrialUsed } = useTrial();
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
              <h2 className="text-xl font-bold">{freeTrialUsed ? "আপনার Free Trial শেষ!" : "একদিনের Free Trial শুরু করো"}</h2>
              <p className="text-sm opacity-90 mt-1">
                {freeTrialUsed ? (daysLeft === 0 ? "একদিনের Free Trial শেষ হয়েছে" : `${daysLeft} দিন বাকি আছে`) : "এক account-এ একবার চালু করা যাবে।"}
              </p>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-center text-sm text-muted-foreground">
                {freeTrialUsed ? "Premium সুবিধা ও পেমেন্টের তথ্য দেখুন" : "Free Trial চালু করতে Premium পৃষ্ঠা খোলো"}
              </p>

              <div className="space-y-2 bg-muted/40 rounded-2xl p-4">
                {[
                  "Unlimited AI প্রশ্নোত্তর",
                  "Admin-প্রকাশিত প্রশ্ন ও অনুশীলন",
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

              <Button type="button" onClick={goPremium} className="w-full">{freeTrialUsed ? "Premium পৃষ্ঠা দেখো" : "Free Trial চালু করো"}</Button>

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
