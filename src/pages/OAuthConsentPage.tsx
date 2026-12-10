import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

type AuthorizationDetails = { client?: { name?: string; uri?: string; redirect_uri?: string } | null; redirect_uri?: string; scope?: string; redirect_url?: string; redirect_to?: string };
type OAuthResult = { data: AuthorizationDetails | null; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

const SCOPE_LABELS: Record<string, string> = { openid: "তোমার অ্যাকাউন্ট পরিচয়", email: "তোমার ইমেইল ঠিকানা", profile: "তোমার নাম ও Profile ছবি" };

export default function OAuthConsentPage() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const { user, isGuest, setIsGuest } = useAuth();
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!authorizationId) { setError("সংযোগের অনুরোধটি অসম্পূর্ণ (authorization_id নেই)।"); return; }
    if (!user) return;
    void oauth().getAuthorizationDetails(authorizationId).then(({ data, error: detailsError }) => {
      if (!active) return;
      if (detailsError) { setError("এই সংযোগের অনুরোধ খোলা যায়নি বা মেয়াদ শেষ হয়েছে। Assistant থেকে আবার Connect করো।"); return; }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) { window.location.href = immediate; return; }
      setDetails(data);
    }).catch(() => { if (active) setError("সংযোগের তথ্য আনা যায়নি। আবার চেষ্টা করো।"); });
    return () => { active = false; };
  }, [authorizationId, user]);

  const decide = async (approve: boolean) => {
    setBusy(true);
    try {
      const { data, error: decisionError } = approve ? await oauth().approveAuthorization(authorizationId) : await oauth().denyAuthorization(authorizationId);
      const target = data?.redirect_url ?? data?.redirect_to;
      if (decisionError || !target) { setError(approve ? "অনুমতি দেওয়া যায়নি। আবার চেষ্টা করো।" : "বাতিল করা যায়নি। আবার চেষ্টা করো।"); setBusy(false); return; }
      window.location.href = target;
    } catch {
      setError("সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করো।");
      setBusy(false);
    }
  };

  const clientName = details?.client?.name ?? "একটি AI assistant";
  const scopes = (details?.scope ?? "openid email profile").split(/\s+/).filter(Boolean);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-5 px-5 py-10">
      {!user && isGuest ? (
        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 text-center">
          <h1 className="text-lg font-bold text-foreground">আগে লগইন করো</h1>
          <p className="text-sm text-muted-foreground">Assistant-কে যুক্ত করতে নিজের অ্যাকাউন্টে লগইন করতে হবে।</p>
          <Button type="button" onClick={() => setIsGuest(false)}>লগইন করো</Button>
        </section>
      ) : error ? (
        <section role="alert" className="rounded-3xl border border-border bg-card p-6 text-center text-sm text-destructive">{error}</section>
      ) : !details ? (
        <div role="status" className="flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <section className="space-y-5 rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center gap-3"><ShieldCheck className="h-8 w-8 shrink-0 text-primary" /><h1 className="text-lg font-bold text-foreground">{clientName}-কে SSC Master AI-এর সাথে যুক্ত করবে?</h1></div>
          <p className="text-sm text-muted-foreground">লগইন: <span className="font-semibold text-foreground">{user?.email}</span></p>
          {(details.client?.uri || details.client?.redirect_uri || details.redirect_uri) && <p className="break-all text-xs text-muted-foreground">ঠিকানা: {details.client?.uri ?? details.client?.redirect_uri ?? details.redirect_uri}</p>}
          <p className="text-sm text-foreground">এটি {clientName}-কে তোমার হয়ে শুধু পড়তে দেবে: তোমার ক্লাসের বই, নিজের পরীক্ষার ফলাফল আর AI Collection। অন্য কারো তথ্য দেখা যাবে না।</p>
          <ul className="space-y-1 text-xs text-muted-foreground">{scopes.map((scope) => <li key={scope}>• {SCOPE_LABELS[scope] ?? `অতিরিক্ত অনুমতি: ${scope}`}</li>)}</ul>
          <p className="text-[11px] text-muted-foreground">অ্যাপের নিজস্ব নিরাপত্তা নিয়ম এতে বাদ পড়ে না।</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => void decide(false)}>বাতিল</Button>
            <Button type="button" disabled={busy} onClick={() => void decide(true)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "অনুমতি দাও"}</Button>
          </div>
        </section>
      )}
    </main>
  );
}
