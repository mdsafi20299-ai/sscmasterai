import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Loader2, GraduationCap } from "lucide-react";
import { useAdmin } from "@/contexts/AdminContext";
import { useAuth } from "@/contexts/AuthContext";

const AdminVerifyPage = () => {
  const { verifyUsername, setMainAppMode } = useAdmin();
  const { signOut } = useAuth();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadingScreen, setLoadingScreen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!loadingScreen) return;
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min(100, Math.round(((Date.now() - start) / 5000) * 100));
      setProgress(p);
      if (p >= 100) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [loadingScreen]);

  const submit = async () => {
    if (!username.trim() || busy) return;
    setBusy(true);
    setError("");
    const ok = await verifyUsername(username);
    if (!ok) {
      setError("Admin Verification Failed");
      setBusy(false);
      return;
    }
    setLoadingScreen(true);
  };

  if (loadingScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gradient-hero px-8">
        <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 2 }}
          className="w-24 h-24 rounded-3xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center shadow-2xl">
          <GraduationCap className="w-12 h-12 text-primary-foreground" />
        </motion.div>
        <h1 className="mt-5 text-xl font-black text-primary-foreground tracking-wide">SSC MASTER AI</h1>
        <p className="text-[11px] font-bold text-primary-foreground/80 tracking-[0.3em] mt-1">ADMIN ACCESS</p>

        <div className="w-full max-w-xs mt-7">
          <div className="h-2 rounded-full bg-primary-foreground/20 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-100"
              style={{ width: `${progress}%`, background: "linear-gradient(90deg,#ff004d,#ff8a00,#ffe600,#22e06a,#00c2ff,#6a5cff,#ff44d1)" }} />
          </div>
          <p className="text-center text-2xl font-black text-primary-foreground mt-3">{progress}%</p>
          <p className="text-center text-[11px] text-primary-foreground/80 mt-1">
            {progress >= 100 ? "✓ ADMIN ACCESS GRANTED" : "Preparing Admin Center..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm rainbow-border rounded-3xl p-6 bg-card">
        <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7 text-primary-foreground" />
        </div>
        <h1 className="text-center text-lg font-black text-foreground mt-4">🔐 ADMIN VERIFICATION</h1>
        <p className="text-center text-[11px] text-muted-foreground mt-1">Identity Verification</p>

        <label className="block text-[11px] font-bold text-foreground mt-5 mb-1.5">Enter Admin Username</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Admin username"
          className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:ring-2 focus:ring-primary/30" />

        {error && <p className="text-[11px] text-destructive font-semibold mt-2">{error}</p>}

        <button onClick={submit} disabled={busy || !username.trim()}
          className="w-full mt-4 py-3 rounded-xl gradient-primary text-primary-foreground text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} SUPER ADMIN
        </button>

        <button onClick={() => { setMainAppMode(true); window.location.assign("/"); }}
          className="w-full mt-2 py-2.5 rounded-xl border border-border text-[12px] font-bold text-foreground">
          SSC Master AI (Student App) এ যাও
        </button>

        <button onClick={signOut} className="w-full mt-3 text-[11px] text-muted-foreground">
          Log out
        </button>
      </motion.div>
    </div>
  );
};

export default AdminVerifyPage;
