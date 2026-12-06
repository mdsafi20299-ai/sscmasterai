import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { MessageSquareText, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchMasterCoinSummary } from "@/lib/masterCoins";
import { availableChatCredits, parseChatCreditStatus } from "@/lib/chatCredits";
import coinFace from "@/assets/master-coin-face.webp.asset.json";

const formatCount = (value: number) => Math.round(value).toLocaleString("en-US");

/** Animates a displayed number toward `target`, starting from the previously shown value. */
const useCountUp = (target: number | null, duration = 800) => {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (target === null) return;
    const start = from.current;
    if (start === target) { setShown(target); return; }
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (target - start) * eased;
      setShown(next);
      from.current = next;
      if (t < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
};

const PARTICLES = [
  { left: "12%", top: "70%", delay: "0s", px: "-6px" },
  { left: "82%", top: "62%", delay: "0.9s", px: "6px" },
  { left: "48%", top: "88%", delay: "1.6s", px: "2px" },
  { left: "26%", top: "18%", delay: "2.1s", px: "-4px" },
];

const MasterCoinVisual = ({ collecting }: { collecting: boolean }) => (
  <div className={`master-coin ${collecting ? "master-coin-collect" : ""}`} aria-hidden="true">
    <div className="master-coin-float">
      <span className="master-coin-ring" />
      <div className="master-coin-body">
        <img src={coinFace.url} alt="" className="master-coin-face" draggable={false} />
        <img src={coinFace.url} alt="" className="master-coin-face master-coin-face-back" draggable={false} />
      </div>
      <span className="master-coin-shine" />
    </div>
    {PARTICLES.map((p) => (
      <span key={p.left} className="master-coin-particle" style={{ left: p.left, top: p.top, animationDelay: p.delay, ["--px" as string]: p.px }} />
    ))}
  </div>
);

const ProfileBalanceCards = ({ userId }: { userId: string | undefined }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const coins = useQuery({
    queryKey: ["profile-balance", "coins", userId],
    enabled: !!userId,
    queryFn: async () => (await fetchMasterCoinSummary()).balance,
    refetchOnWindowFocus: true,
  });

  const credits = useQuery({
    queryKey: ["profile-balance", "credits", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("chat", { body: { action: "credit-status" } });
      const status = parseChatCreditStatus(data);
      if (error || !status) throw new Error("credit_status_unavailable");
      return availableChatCredits(status);
    },
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const refresh = () => { void queryClient.invalidateQueries({ queryKey: ["profile-balance"] }); };
    window.addEventListener("ssc-coins", refresh);
    window.addEventListener("ssc-credits", refresh);
    return () => {
      window.removeEventListener("ssc-coins", refresh);
      window.removeEventListener("ssc-credits", refresh);
    };
  }, [queryClient]);

  const coinBalance = coins.data ?? null;
  const creditBalance = credits.data;
  const shownCoins = useCountUp(coinBalance);
  const shownCredits = useCountUp(typeof creditBalance === "number" ? creditBalance : null);

  // Coin collection effect when the real balance goes up after it was first loaded.
  const lastCoins = useRef<number | null>(null);
  const [gain, setGain] = useState<{ amount: number; key: number } | null>(null);
  useEffect(() => {
    if (coinBalance === null) return;
    const previous = lastCoins.current;
    lastCoins.current = coinBalance;
    if (previous !== null && coinBalance > previous) {
      setGain({ amount: coinBalance - previous, key: Date.now() });
      const timer = window.setTimeout(() => setGain(null), 1400);
      return () => window.clearTimeout(timer);
    }
  }, [coinBalance]);

  if (!userId) return null;

  return (
    <div className="mt-3 grid gap-3 px-3 lg:grid-cols-2">
      <button
        type="button"
        onClick={() => navigate("/coins")}
        aria-label={`Master Coin balance ${coinBalance ?? ""}`}
        className="balance-card balance-card-coin text-left transition-transform active:scale-[0.99]"
      >
        <span className="balance-card-sheen" aria-hidden="true" />
        <MasterCoinVisual collecting={!!gain} />
        <span className="relative min-w-0 flex-1">
          <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-coin-gold">Master Coin</span>
          <span className="block truncate text-2xl font-black tabular-nums leading-tight text-foreground sm:text-3xl">
            {coins.isError ? "—" : coinBalance === null ? "…" : formatCount(shownCoins)}
          </span>
          <span className="block text-[10px] text-muted-foreground">{coins.isError ? "Balance আনা যায়নি" : "Your Learning Rewards"}</span>
        </span>
        {gain && <span key={gain.key} className="balance-gain-chip">+{formatCount(gain.amount)}</span>}
      </button>

      <button
        type="button"
        onClick={() => navigate("/subscription?tab=ai-credits")}
        aria-label={`AI Chat credits ${creditBalance ?? "unlimited"}`}
        className="balance-card balance-card-credit text-left transition-transform active:scale-[0.99]"
      >
        <span className="balance-card-sheen" aria-hidden="true" />
        <span className="credit-icon" aria-hidden="true">
          <span className="credit-icon-pulse" />
          <MessageSquareText className="h-7 w-7 text-primary-foreground" />
          <Sparkles className="absolute right-2 top-2 h-3.5 w-3.5 text-primary-foreground" />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-coin-cyan">AI Chat Credits</span>
          <span className="block truncate text-2xl font-black tabular-nums leading-tight text-foreground sm:text-3xl">
            {credits.isError ? "—" : credits.isPending ? "…" : creditBalance === null ? "Unlimited" : <>{formatCount(shownCredits)} <span className="text-sm font-bold text-muted-foreground">Credits</span></>}
          </span>
          <span className="block text-[10px] text-muted-foreground">{credits.isError ? "Credit তথ্য আনা যায়নি" : "Available AI Chat Balance"}</span>
        </span>
      </button>
    </div>
  );
};

export default ProfileBalanceCards;
