import type { ChatCreditStatus } from "@/lib/chatCredits";

const ChatCreditBox = ({ status, loading, isAuthenticated, compact = false }: {
  status: ChatCreditStatus | null;
  loading: boolean;
  isAuthenticated: boolean;
  compact?: boolean;
}) => {
  const limit = status?.limit;
  const remaining = status?.remaining;
  const hasFreeBalance = Boolean(
    status && !status.premium && typeof limit === "number" && limit > 0 && typeof remaining === "number",
  );
  const progress = status?.premium
    ? 100
    : hasFreeBalance && typeof limit === "number" && typeof remaining === "number"
      ? Math.min(100, Math.max(0, (remaining / limit) * 100))
      : 0;
  const balanceLabel = status?.premium
    ? "Unlimited"
    : hasFreeBalance && typeof remaining === "number"
      ? `${Math.max(0, remaining)} left`
      : loading
        ? "Loading…"
        : isAuthenticated
          ? "Unavailable"
          : "Sign in";
  const resetLabel = status?.premium
    ? status.plan_label
    : status || loading
      ? "Daily credits reset at midnight UTC"
      : isAuthenticated
        ? "Daily credits reset at midnight UTC"
        : "Sign in to view daily credits";

  return (
    <section
      id="ai-credit-balance"
      aria-label="SSC Master AI credits"
      aria-busy={loading}
      data-compact={compact ? "true" : "false"}
      className="scroll-mt-20 rounded-[30px] border border-border/70 bg-card p-4 shadow-neomorphic"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-foreground">Credits</h2>
        <p aria-live="polite" className="shrink-0 text-lg font-medium text-foreground">
          {balanceLabel}
        </p>
      </div>

      <div
        role={hasFreeBalance ? "progressbar" : status?.premium ? "img" : undefined}
        aria-label={hasFreeBalance ? "Remaining daily credits" : status?.premium ? "Unlimited Premium credits" : undefined}
        aria-valuemin={hasFreeBalance ? 0 : undefined}
        aria-valuemax={hasFreeBalance && typeof limit === "number" ? limit : undefined}
        aria-valuenow={hasFreeBalance && typeof remaining === "number" ? Math.max(0, remaining) : undefined}
        className="mt-3 h-3.5 overflow-hidden rounded-full bg-muted"
      >
        {(hasFreeBalance || status?.premium) && (
          <div className="rainbow-credit-progress h-full rounded-full transition-[width] duration-300" style={{ width: `${progress}%` }} />
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground" />
        <p className="min-w-0 text-xs leading-snug text-muted-foreground">{resetLabel}</p>
      </div>
    </section>
  );
};

export default ChatCreditBox;