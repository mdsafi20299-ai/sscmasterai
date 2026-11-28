import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Search, ChevronRight } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { ADMIN_CATEGORIES, adminCategoryOptionPath } from "@/data/adminCategories";

const AdminCategoryPage = () => {
  const { key } = useParams();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const cat = ADMIN_CATEGORIES.find((c) => c.key === key);

  const items = useMemo(() => {
    if (!cat) return [];
    const t = q.trim().toLowerCase();
    return cat.items.filter((i) => !t || i.toLowerCase().includes(t));
  }, [cat, q]);

  if (!cat) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-sm text-muted-foreground">Category পাওয়া যায়নি।</div>
      </AdminLayout>
    );
  }

  const openOption = (item: string) => {
    const i = cat.items.indexOf(item);
    navigate(adminCategoryOptionPath(cat.key, i));
  };

  return (
    <AdminLayout>
      <div className="header-dark px-5 pt-6 pb-7 rounded-b-3xl">
        <button onClick={() => navigate("/admin")} className="flex items-center gap-1 text-primary-foreground/85 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center text-2xl">{cat.emoji}</div>
          <div>
            <h1 className="text-lg font-black text-primary-foreground leading-tight">{cat.title}</h1>
            <p className="text-[11px] text-primary-foreground/75">{cat.subtitle} • {cat.items.length} options</p>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-4 pb-6 space-y-3">
        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search options..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground" />
        </div>

        <div className="space-y-2">
          {items.map((it, i) => (
            <motion.div key={it} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.015 }}>
              <Button type="button" variant="outline" onClick={() => openOption(it)}
                className="h-auto w-full justify-start gap-3 rounded-xl border-border bg-card px-3.5 py-3 text-left whitespace-normal shadow-card">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${cat.gradient} text-sm`}>{cat.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold leading-tight text-foreground">{it}</span>
                  <span className="block text-[9.5px] text-muted-foreground">{cat.subtitle}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Button>
            </motion.div>
          ))}
        </div>

        {items.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">কিছু পাওয়া যায়নি।</p>}
      </div>
    </AdminLayout>
  );
};

export default AdminCategoryPage;
