import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Loader2, RefreshCw, ShieldAlert, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type UpdateRequest = Database["public"]["Functions"]["admin_list_ai_update_requests"]["Returns"][number];

const AdminAiUpdateRequestsPage = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<UpdateRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: resultError } = await supabase.rpc("admin_list_ai_update_requests", { _limit: 100, _offset: 0 });
    if (resultError) {
      setRequests([]);
      setError("Update request queue আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
    } else {
      setRequests(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (request: UpdateRequest, decision: "approve" | "reject") => {
    setBusyId(request.id);
    setError("");
    const { error: reviewError } = await supabase.rpc("admin_review_ai_update_request", {
      _request_id: request.id,
      _decision: decision,
      _review_note: notes[request.id]?.trim() || null,
    });
    if (reviewError) setError("অনুরোধের সিদ্ধান্ত সংরক্ষণ হয়নি। আবার চেষ্টা করো।");
    else await load();
    setBusyId(null);
  };

  return (
    <AdminLayout>
      <header className="header-dark flex items-center justify-between gap-3 px-4 pb-5 pt-5">
        <div className="flex min-w-0 items-center gap-3">
          <Button type="button" variant="ghost" size="icon" aria-label="Admin home" onClick={() => navigate("/admin")} className="h-9 w-9 shrink-0 text-primary-foreground"><ArrowLeft className="h-5 w-5" /></Button>
          <div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">SUPER ADMIN REVIEW</p><h1 className="truncate text-lg font-bold text-primary-foreground">AI Update Requests</h1></div>
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label="Refresh requests" onClick={() => void load()} className="h-9 w-9 text-primary-foreground"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></Button>
      </header>
      <main className="space-y-4 px-4 py-4 pb-24">
        <p className="border-b border-border pb-3 text-xs leading-relaxed text-muted-foreground">অনুমোদন request-টি review-তে পাঠায়; এটি নিজে থেকে app code পরিবর্তন বা deploy করে না।</p>
        {loading && <p role="status" className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Request আনা হচ্ছে…</p>}
        {error && <p role="alert" className="border-b border-border py-3 text-xs text-destructive">{error}</p>}
        {!loading && requests.length === 0 && !error && <p className="py-8 text-center text-xs text-muted-foreground">Review-এর জন্য কোনো application request নেই।</p>}
        {requests.map((request) => (
          <article key={request.id} className="space-y-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[10px] font-semibold text-muted-foreground">{new Date(request.created_at).toLocaleString("bn-BD")}</p><h2 className="mt-1 break-words text-sm font-bold text-foreground">{request.update_name}</h2><p className="text-[10px] text-muted-foreground">{request.target_feature} · {request.status}</p></div>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><ShieldAlert className="h-4 w-4" /></span>
            </div>
            <div className="space-y-2 border-l-2 border-primary/30 pl-3 text-xs leading-relaxed">
              <p><span className="font-semibold text-foreground">Current:</span> {request.current_configuration || "Not provided"}</p>
              <p className="whitespace-pre-wrap break-words"><span className="font-semibold text-foreground">Requested:</span> {request.requested_changes}</p>
              <p className="whitespace-pre-wrap break-words"><span className="font-semibold text-foreground">Details:</span> {request.description}</p>
              <p><span className="font-semibold text-foreground">Expected:</span> {request.expected_result}</p>
              {request.additional_instructions && <p><span className="font-semibold text-foreground">Additional:</span> {request.additional_instructions}</p>}
            </div>
            {request.review_note && <p className="text-[11px] leading-relaxed text-muted-foreground">Review note: {request.review_note}</p>}
            {request.status === "submitted" ? (
              <>
                <Textarea value={notes[request.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))} maxLength={1000} rows={2} placeholder="Review note (optional)" aria-label={`Review note for ${request.update_name}`} />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => void review(request, "approve")} disabled={busyId === request.id} className="h-9 gap-2 text-xs">{busyId === request.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Approve for implementation</Button>
                  <Button type="button" variant="outline" onClick={() => void review(request, "reject")} disabled={busyId === request.id} className="h-9 gap-2 text-xs"><X className="h-4 w-4" />Reject</Button>
                </div>
              </>
            ) : request.status === "approved" ? (
              <p className="text-[11px] font-medium text-primary">Approved for implementation · release/deployment still required.</p>
            ) : null}
          </article>
        ))}
      </main>
    </AdminLayout>
  );
};

export default AdminAiUpdateRequestsPage;