import { useEffect, useState } from "react";
import { Check, Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { withCoinPrices, type CreditPackage } from "@/lib/creditPackages";
import { canReviewCoinPriceChange, parseCoinPriceChangeResult, priceChangeNeedsIndependentReview } from "@/lib/adminSecurityRules";

type PriceChangeRequest = {
  id: string;
  credits: number;
  old_coins: number;
  proposed_coins: number;
  requested_by: string;
  status: string;
  requested_at: string;
};

/** Super Admin editor for shared coin prices; the server independently checks every change. */
const AdminCreditPriceEditor = () => {
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [requests, setRequests] = useState<PriceChangeRequest[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [priceResult, requestResult, userResult] = await Promise.all([
      supabase.from("credit_coin_package_prices").select("credits,coins"),
      supabase.from("credit_coin_price_change_requests")
        .select("id,credits,old_coins,proposed_coins,requested_by,status,requested_at")
        .eq("status", "pending")
        .order("requested_at", { ascending: true }),
      supabase.auth.getUser(),
    ]);
    if (priceResult.error) toast.error("Credit package-এর দাম আনা যায়নি");
    else {
      const next = withCoinPrices(priceResult.data);
      setPackages(next);
      setDrafts(Object.fromEntries(next.map((item) => [item.credits, String(item.coins)])));
    }
    if (requestResult.error) toast.error("দাম কমানোর অনুমোদনের তালিকা আনা যায়নি");
    else setRequests((requestResult.data ?? []) as PriceChangeRequest[]);
    setCurrentUserId(userResult.data.user?.id ?? null);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const save = async (credits: number) => {
    const coins = Number(drafts[credits]);
    if (!Number.isInteger(coins) || coins < 1 || coins > 100000) {
      toast.error("১ থেকে ১,০০,০০০ এর মধ্যে পূর্ণ সংখ্যা দাও");
      return;
    }
    setSaving(credits);
    const { data, error } = await supabase.rpc("admin_set_credit_coin_price", { _credits: credits, _coins: coins });
    setSaving(null);
    if (error) { toast.error("দাম সংরক্ষণ হয়নি"); return; }
    const result = parseCoinPriceChangeResult(data);
    if (!result) { toast.error("দামের ফল নিশ্চিত হয়নি; তালিকা আবার যাচাই করো"); await load(); return; }
    if (result.status === "pending_approval") toast.info("দাম কমানোর অনুরোধটি অন্য Super Admin-এর অনুমোদনের অপেক্ষায় আছে");
    else if (result.status === "updated" || result.status === "unchanged") {
      toast.success(`${credits} Credits · ${coins} Coins-এর দাম ${result.status === "updated" ? "সংরক্ষিত" : "আগেই একই ছিল"}`);
    } else toast.error("দামের অনুরোধটি কার্যকর হয়নি");
    await load();
  };

  const review = async (requestId: string, decision: "approve" | "reject") => {
    setReviewing(requestId);
    const { data, error } = await supabase.rpc("admin_review_credit_coin_price_change", {
      _request_id: requestId,
      _decision: decision,
    });
    setReviewing(null);
    if (error) {
      const selfReview = error.message.includes("requester_cannot_review_own_price_change");
      toast.error(selfReview ? "নিজের অনুরোধ নিজে অনুমোদন করা যাবে না" : "অনুরোধের সিদ্ধান্ত সংরক্ষণ হয়নি");
      return;
    }
    const result = parseCoinPriceChangeResult(data);
    if (!result) { toast.error("অনুমোদনের ফল নিশ্চিত হয়নি"); await load(); return; }
    if (result.status === "stale") toast.error("পুরোনো দাম বদলে গেছে; নতুন অনুরোধ করতে হবে");
    else if (result.status === "approved") toast.success("দাম কমানোর অনুরোধ অনুমোদিত হয়েছে");
    else if (result.status === "rejected") toast.success("দাম কমানোর অনুরোধ প্রত্যাখ্যান করা হয়েছে");
    else toast.info("এই অনুরোধটি ইতিমধ্যে নিষ্পত্তি হয়েছে");
    await load();
  };

  return (
    <section aria-label="Credit package coin prices" className="space-y-3 border-y border-border py-4">
      <div>
        <h2 className="text-sm font-bold text-foreground">Credit package-এর Coin দাম</h2>
        <p className="text-xs text-muted-foreground">টাকার দাম (৳20/25/30/35) নির্দিষ্ট। দাম কমালে অন্য Super Admin-এর অনুমোদন লাগে; অনুমোদিত দাম সবার জন্য একই।</p>
      </div>
      {loading ? <Loader2 className="h-4 w-4 animate-spin text-primary" aria-label="লোড হচ্ছে" /> : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((item) => {
              const proposed = Number(drafts[item.credits]);
              const needsReview = priceChangeNeedsIndependentReview(item.coins, proposed);
              return (
                <div key={item.credits} className="space-y-1.5 rounded-md border border-border bg-card p-2">
                  <div className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-xs font-bold text-foreground">{item.credits} Credits</span>
                    <Input type="number" min={1} max={100000} inputMode="numeric" value={drafts[item.credits] ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [item.credits]: event.target.value }))} aria-label={`${item.credits} credits coin price`} className="h-9 min-w-0" />
                    <Button type="button" size="icon" variant="outline" aria-label={`${item.credits} credits দাম সংরক্ষণ করো`} disabled={saving !== null || drafts[item.credits] === String(item.coins)} onClick={() => void save(item.credits)} className="h-9 w-9 shrink-0">
                      {saving === item.credits ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    </Button>
                  </div>
                  {needsReview && <p className="text-[10px] leading-relaxed text-muted-foreground">দাম কমানোর অনুরোধ অন্য Super Admin অনুমোদন করবেন।</p>}
                </div>
              );
            })}
          </div>

          {requests.length > 0 && (
            <section aria-label="দাম কমানোর অপেক্ষমাণ অনুরোধ" className="space-y-2 border-t border-border pt-3">
              <h3 className="text-xs font-bold text-foreground">দাম কমানোর অনুমোদন অপেক্ষায়</h3>
              {requests.map((request) => {
                const canReview = canReviewCoinPriceChange(request.requested_by, currentUserId);
                return (
                  <article key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card p-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{request.credits} Credits · {request.old_coins} → {request.proposed_coins} Coins</p>
                      <p className="text-[10px] text-muted-foreground">{canReview ? "অন্য Admin-এর অনুরোধ" : "আপনার অনুরোধ—নিজে অনুমোদন করা যাবে না"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button type="button" size="sm" variant="outline" disabled={!canReview || reviewing !== null} onClick={() => void review(request.id, "reject")} className="h-8 gap-1 px-2 text-xs">
                        {reviewing === request.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />} প্রত্যাখ্যান
                      </Button>
                      <Button type="button" size="sm" disabled={!canReview || reviewing !== null} onClick={() => void review(request.id, "approve")} className="h-8 gap-1 px-2 text-xs">
                        {reviewing === request.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} অনুমোদন
                      </Button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </section>
  );
};

export default AdminCreditPriceEditor;
