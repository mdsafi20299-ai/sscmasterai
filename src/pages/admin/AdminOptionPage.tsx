import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Activity, RefreshCw, Sparkles } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { ADMIN_CATEGORIES } from "@/data/adminCategories";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Stats = Record<string, number>;

const AdminOptionPage = () => {
  const { key, idx } = useParams();
  const navigate = useNavigate();
  const cat = ADMIN_CATEGORIES.find((c) => c.key === key);
  const item = cat?.items[Number(idx)];
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_stats");
    if (!error && data && typeof data === "object" && !Array.isArray(data)) {
      setStats(data as unknown as Stats);
    } else {
      setStats(null);
    }
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const n = (name: string) => stats && typeof stats[name] === "number" ? stats[name] : null;
  const revenue = n("revenue");
  const panels = [
    { label: "Total Users", value: n("users") },
    { label: "Students", value: n("students") },
    { label: "Premium", value: n("premium_users") },
    { label: "Revenue", value: revenue === null ? null : `৳${revenue}` },
    { label: "Content", value: n("content") },
    { label: "Model Tests", value: n("model_tests") },
    { label: "Active 30d", value: n("active_users_30d") },
    { label: "Admins", value: n("admins") },
  ];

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
        <Button type="button" variant="ghost" size="sm" onClick={() => navigate(`/admin/c/${cat.key}`)} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground">
          <ArrowLeft className="w-4 h-4" /> {cat.title}
        </Button>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-2xl shadow-lg`}>{cat.emoji}</div>
          <div className="flex-1">
            <h1 className="text-base font-black text-primary-foreground leading-tight">{item}</h1>
            <p className="text-[10px] text-primary-foreground/70">{cat.title} • live status</p>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-4 pb-8 space-y-4">
        <div className="rainbow-border rounded-2xl bg-card p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[12px] font-black text-foreground flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-primary" /> Live Dashboard
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={load} className="h-7 px-1 text-[10px] text-primary">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {panels.map((p) => (
              <div key={p.label} className="rounded-xl bg-muted/60 p-2 text-center">
                <p className="text-[13px] font-black text-foreground">{loading ? "…" : p.value ?? "—"}</p>
                <p className="text-[8.5px] text-muted-foreground leading-tight">{p.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3 space-y-2">
          <p className="text-[12px] font-black text-foreground">Module availability</p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">এই module-এর পরিবর্তন করার backend control এখনো যুক্ত নেই। এখানে কোনো toggle বা note সংরক্ষণ হয় না।</p>
        </div>

        <Button type="button" variant="outline" onClick={() => navigate(`/admin/chat?q=${encodeURIComponent(`${cat.title} → ${item}: এই সেকশনের বর্তমান data ও ভবিষ্যৎ control সম্পর্কে বলো।`)}`)} className="w-full justify-start rounded-lg px-3.5 py-3 text-left">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-[11.5px] font-bold text-foreground">দরকার হলে Admin AI-কে জিজ্ঞেস করো</span>
        </Button>
      </div>
    </AdminLayout>
  );
};

export default AdminOptionPage;
