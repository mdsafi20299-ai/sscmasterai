import { useEffect, useState } from "react";
import { Clock3, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatCreditStatus } from "@/lib/chatCredits";

const formatCountdown = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, "0")).join(":");
};

const ChatCreditBox = ({ status, loading, onUpgrade }: {
  status: ChatCreditStatus | null;
  loading: boolean;
  onUpgrade: () => void;
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!status || status.premium || !status.reset_at) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status?.premium, status?.reset_at, status]);

  const limit = status?.limit ?? 0;
  const remaining = status?.remaining ?? 0;
  const used = status?.used ?? 0;
  const messagesUsed = status?.messages_used ?? 0;
  const messageLimit = status?.message_limit ?? 0;
  const messagesRemaining = status?.messages_remaining ?? 0;
  const percentage = limit > 0 ? Math.min(100, Math.max(0, (used / limit) * 100)) : 0;
  const resetSeconds = status?.reset_at
    ? Math.max(0, Math.floor((new Date(status.reset_at).getTime() - now) / 1000))
    : 0;

  return (
    <section id="ai-credit-balance" aria-label="SSC Master AI credits" className="mb-3 scroll-mt-20 rounded-lg border border-primary/20 bg-primary/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            {status?.premium ? <Crown className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-black text-foreground">SSC MASTER AI CREDITS</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {loading && !status ? "ক্রেডিট দেখা হচ্ছে…" : status?.plan_label ?? "অ্যাকাউন্ট ক্রেডিট"}
            </p>
          </div>
        </div>
        {status?.premium && <span className="shrink-0 rounded-sm bg-primary/10 px-2 py-1 text-[9px] font-bold text-primary">UNLIMITED</span>}
      </div>

      {status?.premium ? (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <div>
            <p className="text-xs font-bold text-foreground">PREMIUM ACTIVE</p>
            <p className="text-[10px] text-muted-foreground">{status.plan_label}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onUpgrade} className="h-8 rounded-md px-2 text-[10px]">
            Plan
          </Button>
        </div>
      ) : status ? (
        <>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-[9px] font-bold text-muted-foreground">DAILY FREE AI CREDITS</p>
              <p className="mt-0.5 text-xl font-black leading-none text-foreground">
                {remaining} <span className="text-sm font-semibold text-muted-foreground">/ {limit} credits</span>
              </p>
            </div>
            <div className="text-right text-[10px] text-muted-foreground">
              <p>{messagesRemaining} / {messageLimit} মেসেজ বাকি</p>
              <p>প্রতি মেসেজে {status?.credits_per_message ?? 10} ক্রেডিট</p>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="দৈনিক ক্রেডিট ব্যবহার"
            aria-valuemin={0}
            aria-valuemax={limit}
            aria-valuenow={used}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="rainbow-credit-progress h-full rounded-full transition-[width] duration-300" style={{ width: `${percentage}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-1 text-[9px] text-muted-foreground">
              <Clock3 className="h-3 w-3" />
              রিসেট: {status.reset_at ? `${formatCountdown(resetSeconds)} (BDT)` : "—"}
            </p>
            <p className="text-[9px] text-muted-foreground">আজ ব্যবহৃত: {messagesUsed} / {messageLimit}</p>
            <Button type="button" variant="outline" size="sm" onClick={onUpgrade} className="h-7 rounded-md px-2 text-[10px]">
              Premium
            </Button>
          </div>
        </>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            {loading ? "ক্রেডিট দেখা হচ্ছে…" : "ক্রেডিট দেখতে অ্যাকাউন্টে লগইন করো।"}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onUpgrade} className="h-8 rounded-md px-2 text-[10px]">
            Plans
          </Button>
        </div>
      )}
    </section>
  );
};

export default ChatCreditBox;