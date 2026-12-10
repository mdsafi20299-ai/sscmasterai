import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardList, Coins, Loader2, Trophy, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import MyCertificatesSection from "@/components/certificates/MyCertificatesSection";
import { fetchStudentRanking, type RankingPeriod, type RankingResult } from "@/lib/studentRanking";
import { fetchMasterCoinSummary } from "@/lib/masterCoins";
import { listExamAttempts, withSerials, type ExamAttempt } from "@/lib/examAttempts";
import { supabase } from "@/integrations/supabase/client";

const formatExamDate = (ms: number) => new Date(ms).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
const formatExamTime = (ms: number) => new Date(ms).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" });
const formatDuration = (sec: number) => `${Math.floor(sec / 60).toLocaleString("bn-BD")} মি ${(sec % 60).toLocaleString("bn-BD")} সে`;

const PERIODS: Array<{ key: RankingPeriod; label: string }> = [
  { key: "week", label: "সাপ্তাহিক" }, { key: "month", label: "মাসিক" }, { key: "all", label: "সর্বকাল" },
];
const PAGE_SIZE = 25;

const RankingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [period, setPeriod] = useState<RankingPeriod>("all");
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<RankingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) { setResult(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError("");
    void fetchStudentRanking({ period, category: "overall", scope: "national", division: null, district: null, batch: null, offset })
      .then((data) => { if (active) setResult(data); })
      .catch(() => { if (active) { setResult(null); setError("Ranking আনা যায়নি। আবার চেষ্টা করো।"); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [offset, period, user]);

  const [coins, setCoins] = useState<number | null>(null);
  const [profile, setProfile] = useState<{ name: string; avatar: string | null } | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[] | null>(null);
  const [attemptsError, setAttemptsError] = useState(false);
  useEffect(() => {
    if (!user) { setCoins(null); setProfile(null); setAttempts(null); return; }
    let active = true;
    void fetchMasterCoinSummary().then((summary) => { if (active) setCoins(summary.balance); }).catch(() => { if (active) setCoins(null); });
    void supabase.from("profiles").select("full_name,avatar_url").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (!active) return;
      setProfile({
        name: data?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "শিক্ষার্থী",
        avatar: data?.avatar_url || user.user_metadata?.avatar_url || null,
      });
    });
    setAttemptsError(false);
    void listExamAttempts().then((list) => { if (active) setAttempts(list); }).catch(() => { if (active) { setAttempts([]); setAttemptsError(true); } });
    return () => { active = false; };
  }, [user]);

  const total = result?.totalCount ?? 0;

  return (
    <AppLayout>
      <div className="min-h-[100dvh] bg-background px-4 pb-24 pt-5">
        <header className="flex items-center gap-3">
          <Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="neo-soft h-10 w-10 rounded-full"><ArrowLeft className="h-4 w-4" /></Button>
          <h1 className="flex-1 text-center text-base font-bold text-foreground">Student Ranking</h1>
          <span className="neo-soft grid h-10 w-10 place-items-center rounded-full text-primary"><Trophy className="h-4 w-4" /></span>
        </header>

        {!user ? (
          <div className="neo-soft mt-6 space-y-3 rounded-3xl p-6 text-center">
            <p className="text-sm text-muted-foreground">Ranking দেখতে sign in করো।</p>
            <Button type="button" onClick={() => navigate("/auth")} className="rounded-full">Sign in</Button>
          </div>
        ) : (
          <main className="mt-6 space-y-5">
            <section className="neo-soft rounded-3xl p-5" aria-label="আমার nameplate">
              <div className="flex items-center gap-3">
                {profile?.avatar
                  ? <img src={profile.avatar} alt="আমার Profile ছবি" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-primary/40" />
                  : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-muted text-foreground ring-2 ring-primary/40"><UserRound className="h-6 w-6" /></span>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-foreground">{profile?.name ?? "…"}</p>
                  <p className="text-xs text-muted-foreground">আমার rank: <span className="font-bold text-foreground">{!result || result.myRank === null ? "—" : `#${result.myRank.toLocaleString("bn-BD")}`}</span></p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="neo-soft-inset rounded-2xl p-3 text-center"><p className="text-lg font-black text-primary">{(result?.myXp ?? 0).toLocaleString("bn-BD")}</p><p className="text-[10px] text-muted-foreground">Point (XP)</p></div>
                <div className="neo-soft-inset rounded-2xl p-3 text-center"><p className="flex items-center justify-center gap-1 text-lg font-black text-foreground"><Coins className="h-4 w-4 text-primary" />{coins === null ? "—" : coins.toLocaleString("bn-BD")}</p><p className="text-[10px] text-muted-foreground">Master Coin</p></div>
              </div>
            </section>

            <MyCertificatesSection />

            <section className="space-y-2" aria-label="আমার পরীক্ষার তালিকা">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><ClipboardList className="h-4 w-4 text-primary" />আমার পরীক্ষাগুলো</h2>
              {attempts === null && <div role="status" className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-primary" /></div>}
              {attemptsError && <p role="alert" className="text-xs text-destructive">পরীক্ষার তালিকা আনা যায়নি।</p>}
              {attempts && attempts.length === 0 && !attemptsError && (
                <div className="neo-soft rounded-2xl p-4 text-center text-xs text-muted-foreground">
                  এখনো কোনো পরীক্ষা জমা নেই। <button type="button" onClick={() => navigate("/exam?mode=daily")} className="font-semibold text-primary underline">আজকের পরীক্ষা দাও</button>
                </div>
              )}
              {attempts && withSerials(attempts).slice(0, 30).map((attempt) => (
                <article key={attempt.id} className="neo-soft flex items-center gap-3 rounded-2xl px-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-soft-inset text-xs font-bold text-primary">{attempt.serial.toLocaleString("bn-BD")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{attempt.subject}{attempt.chapter ? ` · ${attempt.chapter}` : ""}</p>
                    <p className="text-[11px] text-muted-foreground">{formatExamDate(attempt.takenAt)} · {formatExamTime(attempt.takenAt)} · {formatDuration(attempt.durationSec)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-foreground">{attempt.correct.toLocaleString("bn-BD")}/{attempt.total.toLocaleString("bn-BD")}</p>
                    <p className="text-[10px] text-muted-foreground">{attempt.percent.toLocaleString("bn-BD")}%</p>
                  </div>
                </article>
              ))}
            </section>

            <div className="neo-soft-inset grid grid-cols-3 gap-1 rounded-full p-1" role="group" aria-label="সময়">
              {PERIODS.map((item) => (
                <button key={item.key} type="button" aria-pressed={period === item.key} onClick={() => { setPeriod(item.key); setOffset(0); }}
                  className={`rounded-full py-2 text-xs font-semibold transition ${period === item.key ? "neo-soft text-primary" : "text-muted-foreground"}`}>{item.label}</button>
              ))}
            </div>

            {loading && <div role="status" className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
            {error && <p role="alert" className="text-center text-xs text-destructive">{error}</p>}
            {!loading && !error && result && (
              <section className="space-y-3" aria-label="Leaderboard">
                {result.entries.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">এখনো কোনো ranking নেই।</p>}
                {result.entries.map((entry) => (
                  <article key={`${entry.rank}-${entry.name}`} className={`neo-soft flex min-w-0 items-center gap-3 rounded-2xl px-3 py-3 ${entry.is_me ? "ring-1 ring-primary/40" : ""}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${entry.rank <= 3 ? "text-primary" : "text-muted-foreground"} neo-soft-inset`}>{entry.rank.toLocaleString("bn-BD")}</span>
                    {entry.avatar_url ? <img src={entry.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-foreground">{entry.name.slice(0, 1).toUpperCase()}</span>}
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{entry.name}{entry.is_me ? " · তুমি" : ""}</p>
                    <p className="shrink-0 text-sm font-bold text-foreground">{entry.xp.toLocaleString("bn-BD")} <span className="text-[10px] font-normal text-muted-foreground">XP</span></p>
                  </article>
                ))}
                {total > PAGE_SIZE && (
                  <div className="flex items-center justify-between pt-2">
                    <Button type="button" size="icon" variant="ghost" aria-label="আগের পৃষ্ঠা" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} className="neo-soft rounded-full"><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="text-xs text-muted-foreground">{Math.floor(offset / PAGE_SIZE) + 1}</span>
                    <Button type="button" size="icon" variant="ghost" aria-label="পরের পৃষ্ঠা" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)} className="neo-soft rounded-full"><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                )}
              </section>
            )}
          </main>
        )}
      </div>
    </AppLayout>
  );
};

export default RankingPage;
