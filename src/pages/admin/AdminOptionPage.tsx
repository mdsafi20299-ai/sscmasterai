import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Activity, RefreshCw, Save, Sparkles, ToggleLeft, ToggleRight } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { ADMIN_CATEGORIES } from "@/data/adminCategories";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Stats = Record<string, number>;

const SETTINGS_KEY = "ssc_admin_option_settings";

const readSettings = (): Record<string, boolean> => {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch { return {}; }
};

const AdminOptionPage = () => {
  const { key, idx } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const cat = ADMIN_CATEGORIES.find((c) => c.key === key);
  const item = cat?.items[Number(idx)];
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<Record<string, boolean>>(readSettings);
  const [note, setNote] = useState("");

  const load = () => {
    setLoading(true);
    supabase.rpc("admin_stats").then(({ data, error }) => {
      if (!error && data) setStats(data as unknown as Stats);
      setLoading(false);
    });
  };
  useEffect(load, []);

  const optionId = `${key}:${idx}`;
  const enabled = settings[optionId] !== false;

  const toggle = () => {
    const next = { ...settings, [optionId]: !enabled };
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    toast({ title: !enabled ? "✅ চালু করা হলো" : "⏸️ বন্ধ করা হলো", description: item });
  };

  const panels = useMemo(() => {
    const n = (k: string) => (stats ? stats[k] ?? 0 : 0);
    return [
      { label: "Total Users", value: n("users") },
      { label: "Students", value: n("students") },
      { label: "Premium", value: n("premium_users") },
      { label: "Revenue", value: `৳${n("revenue")}` },
      { label: "Content", value: n("content") },
      { label: "Model Tests", value: n("model_tests") },
      { label: "Active 30d", value: n("active_users_30d") },
      { label: "Admins", value: n("admins") },
    ];
  }, [stats]);

  if (!cat || !item) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-sm text-muted-foreground">অপশন পাওয়া যায়নি।</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="header-dark px-5 pt-6 pb-7 rounded-b-3xl">
        <button onClick={() => navigate(`/admin/c/${cat.key}`)} className="flex items-center gap-1 text-primary-foreground/85 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> {cat.title}
        </button>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-2xl shadow-lg`}>{cat.emoji}</div>
          <div className="flex-1">
            <h1 className="text-base font-black text-primary-foreground leading-tight">{item}</h1>
            <p className="text-[10px] text-primary-foreground/70">{cat.subtitle} • Admin Control Screen</p>
          </div>
          <button onClick={toggle} aria-label="toggle">
            {enabled
              ? <ToggleRight className="w-9 h-9 text-primary-foreground" />
              : <ToggleLeft className="w-9 h-9 text-primary-foreground/50" />}
          </button>
        </div>
      </div>

      <div className="px-5 -mt-4 pb-8 space-y-4">
        <div className="rainbow-border rounded-2xl bg-card p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[12px] font-black text-foreground flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-primary" /> Live Dashboard
            </p>
            <button onClick={load} className="text-[10px] flex items-center gap-1 text-primary font-bold">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {panels.map((p) => (
              <div key={p.label} className="rounded-xl bg-muted/60 p-2 text-center">
                <p className="text-[13px] font-black text-foreground">{loading ? "…" : p.value}</p>
                <p className="text-[8.5px] text-muted-foreground leading-tight">{p.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rainbow-border rounded-2xl bg-card p-3 space-y-2">
          <p className="text-[12px] font-black text-foreground">Status</p>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${enabled ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
              {enabled ? "● Active" : "○ Disabled"}
            </span>
            <span className="text-[10px] text-muted-foreground">এই অপশনটি {enabled ? "চালু" : "বন্ধ"} আছে</span>
          </div>
        </div>

        <div className="rainbow-border rounded-2xl bg-card p-3 space-y-2">
          <p className="text-[12px] font-black text-foreground">Admin Note</p>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
            placeholder="এই সেকশনের জন্য নোট লেখো..."
            className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs outline-none text-foreground resize-none" />
          <button
            onClick={() => {
              const all = JSON.parse(localStorage.getItem("ssc_admin_notes") || "{}");
              all[optionId] = note;
              localStorage.setItem("ssc_admin_notes", JSON.stringify(all));
              toast({ title: "💾 নোট সেভ হয়েছে" });
            }}
            className="w-full rounded-xl gradient-primary text-primary-foreground text-xs font-bold py-2.5 flex items-center justify-center gap-1.5">
            <Save className="w-4 h-4" /> Save
          </button>
        </div>

        <motion.button whileTap={{ scale: 0.98 }}
          onClick={() => navigate(`/admin/chat?q=${encodeURIComponent(`${cat.title} → ${item}: এই সেকশনে আমি কী কী আপডেট করতে পারি এবং কীভাবে? ধাপে ধাপে বলো।`)}`)}
          className="w-full rounded-2xl border border-border bg-muted/50 px-3.5 py-3 flex items-center gap-2 text-left">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-[11.5px] font-bold text-foreground">দরকার হলে Admin AI-কে জিজ্ঞেস করো</span>
        </motion.button>
      </div>
    </AdminLayout>
  );
};

export default AdminOptionPage;
