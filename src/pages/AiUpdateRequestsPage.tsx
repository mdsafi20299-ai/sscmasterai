import { useEffect, useState } from "react";
import { ArrowLeft, ClipboardList, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type RequestRow = Database["public"]["Tables"]["ai_update_requests"]["Row"];

const statusLabel = (status: string) => {
  if (status === "applied") return "Applied to your account";
  if (status === "approved") return "Super Admin approved · app release still required";
  if (status === "rejected") return "Not approved";
  return "Waiting for review";
};

const AiUpdateRequestsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.id) {
      setRequests([]);
      setLoading(false);
      return;
    }
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from("ai_update_requests")
          .select("id,user_id,scope,update_name,target_feature,current_configuration,requested_changes,description,expected_result,additional_instructions,personal_setting_key,personal_setting_value,status,review_note,approved_by,approved_at,applied_at,created_at,updated_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100);
        if (!active) return;
        if (queryError) setError("Update request history আনা যায়নি।");
        else setRequests(data ?? []);
      } catch {
        if (active) setError("Update request history আনা যায়নি।");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <AppLayout>
      <header className="header-dark flex items-center gap-3 px-4 pb-5 pt-5">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft className="h-5 w-5" /></Button>
        <span className="grid h-10 w-10 place-items-center rounded-lg border border-primary-foreground/20 bg-primary-foreground/10"><ClipboardList className="h-5 w-5 text-primary-foreground" /></span>
        <div><p className="text-[10px] font-semibold text-primary-foreground/70">CHAT SETTINGS</p><h1 className="text-lg font-bold text-primary-foreground">Update Requests</h1></div>
      </header>
      <main className="mx-auto w-full max-w-2xl space-y-3 px-4 py-5 pb-24">
        {!user && <p className="border-b border-border py-5 text-center text-sm text-muted-foreground">নিজের request দেখতে sign in করো।</p>}
        {loading && <p role="status" className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Request history লোড হচ্ছে…</p>}
        {error && <p role="alert" className="border-b border-border py-4 text-xs text-destructive">{error}</p>}
        {!loading && user && requests.length === 0 && <p className="border-b border-border py-8 text-center text-sm text-muted-foreground">এখনো কোনো update request নেই।</p>}
        {requests.map((request) => (
          <article key={request.id} className="space-y-2 border-b border-border py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h2 className="break-words text-sm font-bold text-foreground">{request.update_name}</h2><p className="mt-1 text-[10px] text-muted-foreground">{request.target_feature} · {request.scope === "personal" ? "My account" : "Application-wide"}</p></div>
              <span className="shrink-0 text-[10px] font-semibold text-primary">{statusLabel(request.status)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">{request.requested_changes}</p>
            {request.review_note && <p className="border-l-2 border-primary/40 pl-2 text-[11px] leading-relaxed text-muted-foreground">{request.review_note}</p>}
            <p className="text-[9px] text-muted-foreground">{new Date(request.created_at).toLocaleString("bn-BD")}</p>
          </article>
        ))}
      </main>
    </AppLayout>
  );
};

export default AiUpdateRequestsPage;