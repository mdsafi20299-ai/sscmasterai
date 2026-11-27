import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronDown, LogOut, ShieldCheck, Smartphone } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { ADMIN_PROFILE_SECTIONS } from "@/data/adminCategories";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";

const AdminProfilePage = () => {
  const { user, signOut } = useAuth();
  const { setMainAppMode, resetVerification } = useAdmin();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>("information");
  const displayName = typeof user?.user_metadata?.full_name === "string"
    ? user.user_metadata.full_name
    : user?.email?.split("@")[0] ?? "Admin";

  return (
    <AdminLayout>
      <div className="header-dark px-5 pt-7 pb-8 rounded-b-3xl text-center">
        <div className="w-20 h-20 rounded-2xl bg-primary-foreground/20 flex items-center justify-center mx-auto text-2xl font-black text-primary-foreground">
          {(user?.email ?? "A")[0].toUpperCase()}
        </div>
        <h1 className="text-lg font-black text-primary-foreground mt-3">{displayName}</h1>
        <p className="text-[11px] text-primary-foreground/85">{user?.email}</p>
        <span className="inline-flex items-center gap-1 mt-2 text-[9px] font-bold px-2.5 py-1 rounded-full bg-primary-foreground/20 text-primary-foreground">
          <ShieldCheck className="w-3 h-3" /> SUPER ADMIN ACCESS
        </span>
      </div>

      <div className="px-5 -mt-4 pb-6 space-y-2.5">
        {ADMIN_PROFILE_SECTIONS.map((s, i) => (
          <motion.div key={s.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
            className="rainbow-border rounded-2xl bg-card overflow-hidden">
            <button onClick={() => setOpen(open === s.key ? null : s.key)}
              className="w-full flex items-center gap-3 px-4 py-3 text-left">
              <span className="flex-1">
                <span className="block text-[12.5px] font-bold text-foreground">{s.title}</span>
                <span className="block text-[10px] text-muted-foreground">{s.desc}</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open === s.key ? "rotate-180" : ""}`} />
            </button>
            {open === s.key && (
              <div className="px-4 pb-3 grid grid-cols-2 gap-1.5">
                {s.items.map((it) => (
                  <button key={it}
                    onClick={() => navigate(`/admin/chat?q=${encodeURIComponent(`Admin Profile → ${s.title} → ${it}: এটা কীভাবে ম্যানেজ করব?`)}`)}
                    className="text-left text-[11px] text-foreground px-2.5 py-2 rounded-xl bg-muted/60 hover:bg-muted">
                    {it}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        ))}

        <button onClick={() => { setMainAppMode(true); navigate("/"); }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-secondary text-secondary-foreground text-sm font-bold">
          <Smartphone className="w-4 h-4" /> Student App খোলো
        </button>

        <button onClick={() => { resetVerification(); signOut(); }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-destructive/10 text-destructive text-sm font-bold">
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>
    </AdminLayout>
  );
};

export default AdminProfilePage;
