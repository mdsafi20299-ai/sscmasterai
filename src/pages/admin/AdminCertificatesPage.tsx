import { ArrowLeft, Loader2, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { StudentCertificate } from "@/lib/certificateApi";
import { canSetCertificateStatus } from "@/lib/adminSecurityRules";

/** Super Admin view of issued certificates and exam attempts; data access is enforced server-side. */
export default function AdminCertificatesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const certs = useQuery({
    queryKey: ["admin-certificates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_certificates").select("*").order("issued_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as StudentCertificate[];
    },
  });
  const attempts = useQuery({
    queryKey: ["admin-certificate-attempts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("certificate_attempts").select("status, passed").limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "valid" | "revoked" }) => {
      const { error } = await supabase.rpc("admin_set_certificate_status", { _certificate_id: id, _status: status });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("সার্টিফিকেটের অবস্থা বদলানো হয়েছে"); void queryClient.invalidateQueries({ queryKey: ["admin-certificates"] }); },
    onError: () => toast.error("বদলানো যায়নি। Super Admin অনুমতি যাচাই করো।"),
  });
  const filtered = (certs.data ?? []).filter((c) => !q || `${c.certificate_code} ${c.full_name} ${c.subject}`.toLowerCase().includes(q.toLowerCase()));
  const stats = attempts.data ?? [];

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground"><ArrowLeft className="h-4 w-4" /> Dashboard</Button>
        <p className="text-[10px] font-semibold text-primary-foreground/75">CERTIFICATES</p>
        <h1 className="text-lg font-black text-primary-foreground">Certificate Management</h1>
      </header>
      <main className="space-y-4 px-4 pb-8 pt-4">
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {[["মোট পরীক্ষা", stats.length], ["পাস", stats.filter((a) => a.passed).length], ["ফেল", stats.filter((a) => a.passed === false).length]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl border border-border bg-card p-3"><p className="text-muted-foreground">{k}</p><p className="text-lg font-black text-foreground">{v}</p></div>
          ))}
        </div>
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="সার্টিফিকেট খুঁজো" placeholder="ID, নাম বা বিষয়…" className="pl-9" value={q} onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} /></div>
        {certs.isLoading && <div role="status" className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
        {certs.isError && <p role="alert" className="text-center text-xs text-destructive">তালিকা আনা যায়নি।</p>}
        {filtered.map((c) => (
          <article key={c.id} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="truncate text-sm font-bold text-foreground">{c.full_name}</p><p className="truncate text-xs text-muted-foreground">{c.subject} · {c.grade} ({c.marks}/{c.total_marks})</p><p className="font-mono text-[10px] text-muted-foreground">{c.certificate_code}</p></div>
              <Button size="sm" variant={c.status === "valid" ? "destructive" : "outline"} disabled={setStatus.isPending || !canSetCertificateStatus(user?.id, c.user_id, c.status === "valid" ? "revoked" : "valid")}
                title={c.status === "revoked" && c.user_id === user?.id ? "নিজের certificate অন্য Super Admin restore করবেন" : undefined}
                onClick={() => setStatus.mutate({ id: c.id, status: c.status === "valid" ? "revoked" : "valid" })}>{c.status === "valid" ? "Disable" : "Restore"}</Button>
            </div>
            {c.status === "revoked" && c.user_id === user?.id && <p className="mt-2 text-[11px] text-muted-foreground">নিজের বাতিল certificate অন্য Super Admin restore করবেন।</p>}
          </article>
        ))}
        {!certs.isLoading && filtered.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">কোনো সার্টিফিকেট নেই।</p>}
      </main>
    </AdminLayout>
  );
}
