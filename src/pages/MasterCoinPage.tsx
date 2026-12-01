import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Coins, Gift, History, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { fetchMasterCoinSummary, signedMasterCoinAmount, type MasterCoinSummary } from "@/lib/masterCoins";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import coinArt from "@/assets/ssc-master-coin.png.asset.json";

type CatalogItem = Database["public"]["Tables"]["master_coin_reward_catalog"]["Row"];

const REWARD_TYPE_LABELS: Record<CatalogItem["reward_type"], string> = {
  learning_resource: "শেখার resource",
  premium_content: "Premium learning content",
  template: "বিশেষ template",
  badge: "Achievement badge",
  profile_decoration: "Profile decoration",
  platform_reward: "অনুমোদিত platform reward",
};

const MasterCoinPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [summary, setSummary] = useState<MasterCoinSummary | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) {
      setSummary(null);
      setCatalog([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [nextSummary, catalogResult] = await Promise.all([
        fetchMasterCoinSummary(),
        supabase.from("master_coin_reward_catalog").select("*").eq("enabled", true).order("created_at", { ascending: false }),
      ]);
      setSummary(nextSummary);
      if (catalogResult.error) throw catalogResult.error;
      setCatalog(catalogResult.data ?? []);
    } catch {
      setError("Master Coin তথ্য এখন আনা যাচ্ছে না। আবার চেষ্টা করো।");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { void load(); };
    window.addEventListener("ssc-coins", refresh);
    return () => window.removeEventListener("ssc-coins", refresh);
  }, [load]);

  const redeem = async (item: CatalogItem) => {
    if (!item.coin_cost || !user) return;
    if ((summary?.balance ?? 0) < item.coin_cost) {
      toast({ title: "Coin balance যথেষ্ট নয়" });
      return;
    }
    setRedeeming(item.id);
    const { data, error: redeemError } = await supabase.rpc("redeem_master_coin_reward", { _item_id: item.id, _request_id: crypto.randomUUID() });
    if (redeemError) {
      toast({ title: "Reward নেওয়া যায়নি", description: redeemError.message.includes("insufficient_coin_balance") ? "Coin balance যথেষ্ট নয়।" : "আবার চেষ্টা করো।", variant: "destructive" });
    } else {
      const result = data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {};
      toast({ title: result.duplicate === true ? "এই request আগেই সম্পন্ন হয়েছে" : "Reward request জমা হয়েছে", description: result.duplicate === true ? "Balance আবার কাটা হয়নি।" : "Admin যাচাই করে fulfillment জানাবেন।" });
      window.dispatchEvent(new Event("ssc-coins"));
      await load();
    }
    setRedeeming(null);
  };

  return (
    <AppLayout>
      <header className="header-dark px-5 pb-6 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button><h1 className="text-lg font-bold text-primary-foreground">Master Coin</h1></div>
          <Button type="button" size="icon" variant="ghost" aria-label="Coin তথ্য refresh" onClick={() => void load()} className="text-primary-foreground"><RefreshCw className="h-4 w-4" /></Button>
        </div>
      </header>

      <main className="space-y-5 px-4 pb-24 pt-4">
        {!user && <p className="border-y border-border py-5 text-center text-sm text-muted-foreground">Coin balance ও reward history দেখতে sign in করো।</p>}
        {error && <p role="alert" className="border-y border-destructive/30 py-3 text-xs text-destructive">{error}</p>}
        {user && loading && !summary && <div role="status" className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
        {user && summary && <>
          <section id="coin-balance" className="scroll-mt-20 flex items-center gap-4 border-b border-border pb-5">
            <img src={coinArt.url} alt="SSC Master AI Master Coin" className="h-16 w-16 shrink-0 rounded-full object-cover" />
            <div className="min-w-0"><p className="text-[10px] font-semibold uppercase text-muted-foreground">Available coins</p><p className="text-3xl font-bold text-foreground">{summary.balance.toLocaleString("bn-BD")}</p><p className="text-[10px] text-muted-foreground">শেখা ও platform rewards-এর জন্য ব্যবহারযোগ্য</p></div>
          </section>

          <section className="grid grid-cols-2 gap-3" aria-label="Master Coin totals">
            {[{ label: "মোট অর্জিত", value: summary.earned, icon: ArrowUpRight }, { label: "মোট ব্যবহৃত", value: summary.spent, icon: Coins }, { label: "অপেক্ষমাণ reward", value: summary.pendingRewards, icon: Gift }].map((item) => <div key={item.label} className="border-b border-border py-3"><item.icon className="h-4 w-4 text-primary" /><p className="mt-2 text-lg font-bold text-foreground">{item.value.toLocaleString("bn-BD")}</p><p className="text-[10px] text-muted-foreground">{item.label}</p></div>)}
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2"><Gift className="h-4 w-4 text-primary" /><h2 className="text-sm font-bold text-foreground">Reward marketplace</h2></div>
            {catalog.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো কোনো reward প্রকাশ করা হয়নি।</p>}
            {catalog.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
              <div className="min-w-0"><p className="text-xs font-semibold text-foreground">{item.title}</p><p className="text-[10px] text-muted-foreground">{REWARD_TYPE_LABELS[item.reward_type]} · {item.description}</p></div>
              <Button type="button" size="sm" variant="outline" disabled={!item.coin_cost || summary.balance < item.coin_cost || redeeming === item.id} onClick={() => void redeem(item)} className="shrink-0 gap-2"><Coins className="h-3.5 w-3.5" />{redeeming === item.id ? "জমা হচ্ছে…" : `${item.coin_cost?.toLocaleString("bn-BD")} · Redeem`}</Button>
            </article>)}
            <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground"><ShieldCheck className="h-3 w-3" />প্রতিটি redemption balance যাচাই করে; request Admin fulfillment-এর জন্য pending থাকে।</p>
          </section>

          <section id="coin-history" className="scroll-mt-20 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><History className="h-4 w-4 text-primary" />Transaction history</h2>
            {summary.transactions.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো কোনো transaction নেই।</p>}
            {summary.transactions.map((transaction) => {
              const amount = signedMasterCoinAmount(transaction);
              return <article key={transaction.id} className="flex items-start justify-between gap-3 border-b border-border py-2.5">
                <div className="min-w-0"><p className="break-words text-[11px] font-medium text-foreground">{transaction.reason}</p><time className="mt-1 block text-[9px] text-muted-foreground">{new Date(transaction.created_at).toLocaleString("bn-BD")}</time></div>
                <span className={amount < 0 ? "shrink-0 text-[11px] font-bold text-destructive" : "shrink-0 text-[11px] font-bold text-primary"}>{amount > 0 ? "+" : ""}{amount.toLocaleString("bn-BD")}</span>
              </article>;
            })}
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-foreground">Reward requests</h2>
            {summary.claims.length === 0 && summary.redemptions.length === 0 && <p className="border-y border-border py-3 text-xs text-muted-foreground">কোনো pending reward request নেই।</p>}
            {summary.claims.map((claim) => <p key={claim.id} className="flex justify-between gap-3 border-b border-border py-2 text-[10px] text-muted-foreground"><span>{claim.activity_key} · {claim.coin_amount} Coins</span><span className="font-semibold text-foreground">{claim.status === "pending" ? "যাচাই চলছে" : claim.status === "approved" ? "অনুমোদিত" : "অনুমোদিত হয়নি"}</span></p>)}
            {summary.redemptions.map((item) => <p key={item.id} className="flex justify-between gap-3 border-b border-border py-2 text-[10px] text-muted-foreground"><span>{item.title} · {item.coin_cost} Coins</span><span className="font-semibold text-foreground">{item.status === "pending" ? "যাচাই চলছে" : item.status === "fulfilled" ? "সম্পন্ন" : "ফেরত হয়েছে"}</span></p>)}
          </section>
        </>}
      </main>
    </AppLayout>
  );
};

export default MasterCoinPage;