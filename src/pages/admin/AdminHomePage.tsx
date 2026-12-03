import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Bell, ChevronRight, Menu, Users, CreditCard, Coins, Gift, ArrowUpRight, Clapperboard, BookOpen, ClipboardList } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { ADMIN_CATEGORIES, adminStatRoute } from "@/data/adminCategories";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Stats = Record<string, number>;

const AdminHomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const displayName = typeof user?.user_metadata?.full_name === "string"
    ? user.user_metadata.full_name
    : user?.email?.split("@")[0] ?? "Admin";

  useEffect(() => {
    let active = true;
    supabase.rpc("admin_stats").then(({ data, error }) => {
      if (!active || error || !data) return;
      setStats(data as unknown as Stats);
    });
    return () => { active = false; };
  }, []);

  const quickStats = useMemo(() => {
    const n = (k: string) => (stats && typeof stats[k] === "number" ? stats[k] : null);
    const fmt = (v: number | null) => (v === null ? "—" : String(v));
    const revenue = n("revenue");
    return [
      { label: "Users", value: fmt(n("users")), path: adminStatRoute("users") },
      { label: "Students", value: fmt(n("students")), path: adminStatRoute("students") },
      { label: "Premium", value: fmt(n("premium_users")), path: adminStatRoute("premium_users") },
      { label: "Revenue", value: revenue === null ? "—" : `৳${revenue}`, path: adminStatRoute("revenue") },
      { label: "Model Tests", value: fmt(n("model_tests")), path: adminStatRoute("model_tests") },
      { label: "Content", value: fmt(n("content")), path: adminStatRoute("content") },
      { label: "New (7d)", value: fmt(n("new_users_7d")), path: adminStatRoute("new_users_7d") },
      { label: "Admins", value: fmt(n("admins")), path: adminStatRoute("admins") },
    ];
  }, [stats]);

  const cats = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return ADMIN_CATEGORIES;
    return ADMIN_CATEGORIES.filter(
      (c) => c.title.toLowerCase().includes(t) || c.items.some((i) => i.toLowerCase().includes(t))
    );
  }, [q]);

  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <AdminLayout>
      <div className="header-dark px-5 pt-6 pb-6 rounded-b-3xl">
        <div className="flex items-center justify-between">
          <Menu className="w-5 h-5 text-primary-foreground/90" />
          <div className="flex-1 ml-3">
            <p className="text-sm font-black text-primary-foreground leading-tight">SSC MASTER AI</p>
            <p className="text-[10px] text-primary-foreground/75">ADMIN PANEL</p>
          </div>
          <div className="relative mr-3">
            <Bell className="w-5 h-5 text-primary-foreground/90" />
          </div>
          <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center text-primary-foreground text-xs font-bold">
            {(user?.email ?? "A")[0].toUpperCase()}
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[11px] text-primary-foreground/80">Welcome back,</p>
          <div className="flex items-end justify-between">
            <h1 className="text-lg font-black text-primary-foreground">{displayName}</h1>
            <p className="text-[10px] text-primary-foreground/80">{today}</p>
          </div>
          <span className="inline-block mt-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full bg-primary-foreground/20 text-primary-foreground">
            SUPER ADMIN
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 bg-primary-foreground/15 rounded-xl px-3 py-2.5">
          <Search className="w-4 h-4 text-primary-foreground/80" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search anything..."
            className="flex-1 bg-transparent text-sm outline-none text-primary-foreground placeholder:text-primary-foreground/60" />
        </div>
      </div>

      <div className="px-5 -mt-4 pb-6 space-y-4">
        <div className="grid grid-cols-4 gap-2">
          {quickStats.map((s) => (
            <Button key={s.label} type="button" variant="ghost" onClick={() => navigate(s.path)} aria-label={`${s.label} report: ${s.value}`}
              className="rainbow-border h-full min-h-[76px] w-full flex-col gap-1 rounded-xl bg-card px-1.5 py-2 text-center shadow-card hover:bg-muted/30">
              <p className="text-sm font-black text-foreground">{s.value}</p>
              <span className="flex items-center gap-0.5 text-[9px] leading-tight text-muted-foreground">{s.label}<ArrowUpRight className="h-3 w-3 shrink-0 text-primary" /></span>
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => navigate("/admin/users")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <Users className="h-4 w-4 text-primary" /> ব্যবহারকারী
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/payments")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <CreditCard className="h-4 w-4 text-primary" /> Payment review
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/coins")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <Coins className="h-4 w-4 text-primary" /> Coin পাঠাও
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/rewards")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <Gift className="h-4 w-4 text-primary" /> Rewards & ranking
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/reels")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <Clapperboard className="h-4 w-4 text-primary" /> SSC Reels & Song
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/skills")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <BookOpen className="h-4 w-4 text-primary" /> Skill Catalog
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/update-requests")} className="h-10 justify-start rounded-lg px-3 text-xs">
            <ClipboardList className="h-4 w-4 text-primary" /> AI Update Requests
          </Button>
        </div>

        <div>
          <h2 className="text-sm font-black text-foreground">Admin Control Center</h2>
          <p className="text-[10px] text-muted-foreground">Manage, Monitor & Grow SSC Master AI</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {cats.map((c, i) => (
            <motion.div key={c.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
              <Button type="button" variant="outline" onClick={() => navigate(`/admin/c/${c.key}`)}
                className="rainbow-border h-full min-h-32 w-full flex-col items-start rounded-xl bg-card p-3 text-left shadow-card">
                <span className={`flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-br ${c.gradient} text-xl`}>{c.emoji}</span>
                <span className="mt-2 block text-[12px] font-bold leading-tight text-foreground">{c.title}</span>
                <span className="block text-[9.5px] leading-tight text-muted-foreground">{c.subtitle}</span>
                <span className="mt-1.5 flex w-full items-center justify-between">
                  <span className="text-[9px] text-muted-foreground">{c.items.length} options</span>
                  <ChevronRight className="h-3.5 w-3.5 text-primary" />
                </span>
              </Button>
            </motion.div>
          ))}
        </div>

        {cats.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-8">কিছু পাওয়া যায়নি।</p>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminHomePage;
