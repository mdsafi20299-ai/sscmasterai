import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import MyCertificatesSection from "@/components/certificates/MyCertificatesSection";
import { fetchStudentRanking, type RankingPeriod, type RankingResult } from "@/lib/studentRanking";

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
            {result && (
              <section className="neo-soft flex items-center justify-between rounded-3xl p-5" aria-label="আমার rank">
                <div><p className="text-xs text-muted-foreground">আমার rank</p><p className="mt-1 text-3xl font-black text-foreground">{result.myRank === null ? "—" : `#${result.myRank.toLocaleString("bn-BD")}`}</p></div>
                <div className="text-right"><p className="text-xl font-bold text-primary">{result.myXp.toLocaleString("bn-BD")}</p><p className="text-xs text-muted-foreground">XP</p></div>
              </section>
            )}

            <MyCertificatesSection />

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
