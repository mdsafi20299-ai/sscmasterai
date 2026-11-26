import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTrial } from "@/contexts/TrialContext";
import { supabase } from "@/integrations/supabase/client";
import { PRICING } from "@/lib/pricing";

type Row = { label: string; value: string };

/** Read-only diagnostics for premium / trial state. No secrets are shown. */
const PremiumDebugPage = () => {
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();
  const { isPremium, premiumExpiresAt, trialActive, daysLeft, hasAccess, refreshPremium } = useTrial();
  const [sub, setSub] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [lastValidated, setLastValidated] = useState<string>("—");
  const [busy, setBusy] = useState(false);

  const log = (m: string) =>
    setLogs((l) => [`${new Date().toLocaleTimeString()} — ${m}`, ...l].slice(0, 40));

  const load = async () => {
    setBusy(true);
    log("Validation started");
    try {
      await refreshPremium();
      if (user) {
        const { data, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .order("expires_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) log(`DB error: ${error.message}`);
        setSub(data ?? null);
        log(data ? `Subscription found (${data.plan_type}/${data.status})` : "No subscription row");
      } else {
        log(isGuest ? "Guest mode — no server subscription" : "No signed-in user");
      }
      setLastValidated(new Date().toLocaleString());
      log("Validation finished");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const rows: Row[] = [
    { label: "Premium Status", value: isPremium ? "✅ Active" : "❌ Inactive" },
    { label: "Trial Status", value: trialActive ? `🎁 Active (${daysLeft} days left)` : "⌛ Expired" },
    { label: "Has Access", value: hasAccess ? "Yes" : "No (paywall)" },
    { label: "Subscription Plan", value: sub?.plan_type ? `${sub.plan_type} — ৳${sub.amount}` : "—" },
    { label: "Expiration Date", value: premiumExpiresAt ? new Date(premiumExpiresAt).toLocaleString() : "—" },
    { label: "Purchase Source", value: sub?.payment_method ?? (isGuest ? "guest" : "—") },
    { label: "Transaction ID", value: sub?.transaction_id ?? "—" },
    { label: "Last Validation Time", value: lastValidated },
    { label: "Restore Purchase", value: sub ? "Restored from server" : "Nothing to restore" },
    { label: "Configured Pricing", value: `৳${PRICING.monthly.price}/mo · ৳${PRICING.yearly.price}/yr` },
  ];

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <header className="gradient-primary px-4 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} aria-label="back">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-primary-foreground flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" /> Premium Audit
        </h1>
      </header>

      <div className="p-4 space-y-4">
        <button
          onClick={load}
          disabled={busy}
          className="w-full py-3 rounded-2xl gradient-primary text-primary-foreground font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /> Refresh
        </button>

        <div className="rounded-2xl border border-border bg-card divide-y divide-border">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="font-semibold text-right break-all">{r.value}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-bold mb-2">Debug Logs</p>
          <div className="max-h-64 overflow-y-auto space-y-1">
            {logs.length === 0 && <p className="text-xs text-muted-foreground">No logs yet.</p>}
            {logs.map((l, i) => (
              <p key={i} className="text-[11px] font-mono text-muted-foreground break-all">{l}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumDebugPage;
