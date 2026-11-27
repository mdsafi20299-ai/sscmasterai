import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { claimDailyLogin, fetchCoinWallet, LEVELS, levelFor, rankScore, type CoinTx } from "@/lib/coins";

const TABS = ["Daily", "Weekly", "Monthly", "All", "🪙 Coin Rank"];
const EARN: Array<[string, string]> = [["Daily Login", "10"], ["Study ১ ঘন্টা", "50"], ["Admin transfer", "পরিমাণ অনুযায়ী"]];

const RankingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [coins, setCoins] = useState(0);
  const [history, setHistory] = useState<CoinTx[]>([]);
  const [transactionCount, setTransactionCount] = useState(0);
  const [tab, setTab] = useState(0);
  useEffect(() => {
    if (!user) {
      setCoins(0);
      setHistory([]);
      setTransactionCount(0);
      return;
    }
    let active = true;
    const refresh = async () => {
      const wallet = await fetchCoinWallet();
      if (!active || !wallet) return;
      setCoins(wallet.balance);
      setHistory(wallet.history);
      setTransactionCount(wallet.transactionCount);
    };
    const initialize = async () => {
      await claimDailyLogin();
      await refresh();
    };
    void initialize();
    const f = () => { void refresh(); };
    window.addEventListener("ssc-coins", f);
    return () => { active = false; window.removeEventListener("ssc-coins", f); };
  }, [user?.id]);
  const lvl = levelFor(coins);
  const name = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "তুমি";
  const exam = Number(localStorage.getItem("ssc_exam_score_total") || 0);
  const score = rankScore(exam, transactionCount * 5, 0, coins);

  return (
    <AppLayout>
      <div className="header-dark px-4 pt-5 pb-5 rounded-b-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 flex items-center justify-center"><ArrowLeft className="w-4 h-4 text-primary-foreground" /></button>
          <h1 className="text-sm font-black text-primary-foreground">🏆 Student Ranking + 🪙 Coin</h1>
        </div>
        <div className="mt-4 rounded-2xl p-4 bg-gradient-to-br from-amber-300 to-yellow-500 text-amber-900">
          <p className="text-xs font-bold">🪙 SSC COIN</p>
          <p className="text-3xl font-black">{coins.toLocaleString()}</p>
          <p className="text-xs font-bold">💪 Power {lvl.mult}x · {lvl.name}</p>
        </div>
      </div>
      <div className="px-4 py-4 space-y-4">
        <div className="flex gap-1.5 overflow-x-auto">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${tab === i ? "gradient-primary text-primary-foreground" : "bg-card border border-border text-foreground"}`}>{t}</button>
          ))}
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground">তোমার র‍্যাংক তথ্য</p>
          <p className="text-base font-black text-foreground">👤 {name}</p>
          <p className="text-xs text-foreground mt-1">🎯 Score: {score} · 🪙 {coins.toLocaleString()} · ⭐ {lvl.mult}x</p>
          <p className="text-[10px] text-muted-foreground mt-2">সব শিক্ষার্থীর লাইভ লিডারবোর্ড শীঘ্রই আসছে।</p>
        </div>
        <div>
          <h2 className="text-sm font-black text-foreground mb-2">⚡ Power Levels</h2>
          <div className="grid grid-cols-2 gap-2">
            {LEVELS.map((l) => (
              <div key={l.name} className={`rounded-xl p-2 border text-xs ${l === lvl ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
                <p className="font-bold text-foreground">{l.name}</p>
                <p className="text-muted-foreground">{l.min.toLocaleString()}+ · {l.mult}x</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-black text-foreground mb-2">🎯 Coin Earn করো</h2>
          <div className="bg-card rounded-2xl border border-border divide-y divide-border">
            {EARN.map(([action, amount]) => <div key={action} className="flex justify-between px-3 py-2 text-xs"><span className="text-foreground">{action}</span><span className="font-bold text-primary">🪙 {amount === "পরিমাণ অনুযায়ী" ? amount : `+${amount}`}</span></div>)}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-black text-foreground mb-2">📜 Coin History</h2>
          <div className="bg-card rounded-2xl border border-border divide-y divide-border">
            {history.length === 0 && <p className="text-xs text-muted-foreground p-3">এখনো কিছু নেই।</p>}
            {history.map((transaction) => <div key={transaction.id} className="flex justify-between gap-3 px-3 py-2 text-xs"><span className="min-w-0 break-words text-foreground">{transaction.reason}</span><span className="shrink-0 font-bold text-primary">+{transaction.amount} 🪙</span></div>)}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
export default RankingPage;
