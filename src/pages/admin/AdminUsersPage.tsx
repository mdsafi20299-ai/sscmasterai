import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, Mail, Phone, Search, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AdminUserProfile = Database["public"]["Functions"]["admin_search_user_profiles"]["Returns"][number];
const PAGE_SIZE = 50;

const displayDate = (value: string | null) => value
  ? new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium" }).format(new Date(value))
  : "—";

const AdminUsersPage = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<AdminUserProfile[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.rpc("admin_search_user_profiles", {
      _query: query.trim(),
      _limit: PAGE_SIZE,
      _offset: page * PAGE_SIZE,
    });
    if (loadError) {
      setError("ব্যবহারকারীর তালিকা আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
      setUsers([]);
      setTotalCount(0);
    } else {
      setError("");
      setUsers(data ?? []);
      setTotalCount(data?.[0]?.total_count ?? 0);
    }
    setLoading(false);
  }, [page, query]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-7 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Button>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold text-primary-foreground/75">SUPER ADMIN</p>
            <h1 className="text-lg font-black text-primary-foreground">ব্যবহারকারী ও প্রোফাইল</h1>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh user list" onClick={() => void loadUsers()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Users className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-1 text-[11px] text-primary-foreground/75">নাম, email, phone, batch বা User ID দিয়ে খুঁজো</p>
      </header>

      <div className="space-y-3 px-4 pb-6 pt-4">
        <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="ব্যবহারকারী খুঁজো" className="border-0 px-0 shadow-none focus-visible:ring-0" />
        </label>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">{totalCount.toLocaleString("bn-BD")} জন</span>
          <span className="text-muted-foreground">নতুন অ্যাকাউন্ট আগে</span>
        </div>

        {loading && <p className="py-8 text-center text-sm text-muted-foreground">তালিকা আনা হচ্ছে…</p>}
        {!loading && error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
        {!loading && !error && users.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">কোনো ব্যবহারকারী পাওয়া যায়নি।</p>}

        {!loading && !error && users.map((user) => (
          <article key={user.id} className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-words text-sm font-bold text-foreground">{user.full_name || "নাম যোগ করা হয়নি"}</h2>
                <p className="mt-0.5 flex min-w-0 items-start gap-1.5 break-all text-xs text-muted-foreground"><Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />{user.email}</p>
                <p className="mt-1 break-all font-mono text-[9px] text-muted-foreground">{user.id}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(`/admin/users/${user.id}`)} className="h-8 shrink-0 rounded-md px-2 text-[10px]">
                Details <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-2.5 text-[11px]">
              <p className="text-muted-foreground">SSC Batch <span className="block break-words font-semibold text-foreground">{user.ssc_batch || "—"}</span></p>
              <p className="flex items-start gap-1.5 text-muted-foreground"><Phone className="mt-0.5 h-3 w-3 shrink-0" /><span>Phone<span className="block break-all font-semibold text-foreground">{user.phone || "—"}</span></span></p>
              <p className="flex items-start gap-1.5 text-muted-foreground"><CalendarDays className="mt-0.5 h-3 w-3 shrink-0" /><span>যোগ দিয়েছে<span className="block font-semibold text-foreground">{displayDate(user.created_at)}</span></span></p>
              <p className="flex items-start gap-1.5 text-muted-foreground"><Clock3 className="mt-0.5 h-3 w-3 shrink-0" /><span>শেষ লগইন<span className="block font-semibold text-foreground">{displayDate(user.last_sign_in_at)}</span></span></p>
              <p className="text-muted-foreground">Premium <span className="block font-semibold text-foreground">{user.premium_status === "active" ? "চালু" : "বন্ধ"}</span></p>
              <p className="text-muted-foreground">Coins <span className="block font-semibold text-foreground">{user.coin_balance.toLocaleString("bn-BD")}</span></p>
              <p className="text-muted-foreground">Account <span className="block font-semibold text-foreground">{user.is_suspended ? "সাময়িক বন্ধ" : "চালু"}</span></p>
            </div>
          </article>
        ))}

        {totalCount > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <Button type="button" variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))}>
              <ChevronLeft className="h-4 w-4" /> আগের
            </Button>
            <span className="text-xs text-muted-foreground">পৃষ্ঠা {page + 1} / {pageCount}</span>
            <Button type="button" variant="outline" size="sm" disabled={page + 1 >= pageCount || loading} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}>
              পরের <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminUsersPage;