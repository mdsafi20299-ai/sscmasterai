import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AuditEntry = Database["public"]["Functions"]["admin_list_audit_logs"]["Returns"][number];
const displayTime = (value: string) => new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

const AdminAuditPage = () => {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: resultError } = await supabase.rpc("admin_list_audit_logs", { _limit: 50, _offset: 0 });
    if (resultError) {
      setEntries([]);
      setError("Admin audit history আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
    } else {
      setEntries(data ?? []);
      setError("");
    }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground"><ArrowLeft className="h-4 w-4" /> Dashboard</Button>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-semibold text-primary-foreground/75">SECURITY</p><h1 className="text-lg font-black text-primary-foreground">Admin Audit History</h1></div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh audit history" onClick={() => void load()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></Button>
        </div>
      </header>
      <main className="space-y-3 px-4 pb-8 pt-4">
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">তথ্য আনা হচ্ছে…</p>}
        {!loading && error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
        {!loading && !error && entries.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">এখনও কোনো Admin action log নেই।</p>}
        {!loading && entries.map((entry) => (
          <article key={entry.id} className="border-b border-border py-3">
            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><ShieldCheck className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="break-all text-xs font-bold text-foreground">{entry.action}</h2>
                  <time className="text-[10px] text-muted-foreground">{displayTime(entry.created_at)}</time>
                </div>
                <p className="mt-1 break-all text-[10px] text-muted-foreground">{entry.resource_type}{entry.resource_id ? ` · ${entry.resource_id}` : ""}</p>
                <p className="mt-1 text-xs text-foreground">{entry.reason || "—"}</p>
                <p className="mt-1 break-all font-mono text-[9px] text-muted-foreground">Admin: {entry.actor_user_id}{entry.target_user_id ? ` · User: ${entry.target_user_id}` : ""}</p>
              </div>
            </div>
          </article>
        ))}
      </main>
    </AdminLayout>
  );
};

export default AdminAuditPage;