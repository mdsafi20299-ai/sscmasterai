import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Coins, Loader2, MapPin, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { BANGLADESH_DIVISIONS, DISTRICTS_BY_DIVISION, fetchStudentRanking, type RankingCategory, type RankingPeriod, type RankingResult, type RankingScope } from "@/lib/studentRanking";
import { supabase } from "@/integrations/supabase/client";
import coinArt from "@/assets/ssc-master-coin.png.asset.json";

const PERIODS: Array<{ key: RankingPeriod; label: string }> = [
  { key: "week", label: "সাপ্তাহিক" }, { key: "month", label: "মাসিক" }, { key: "all", label: "সর্বকাল" },
];
const CATEGORIES: Array<{ key: RankingCategory; label: string }> = [
  { key: "overall", label: "সামগ্রিক" }, { key: "learning", label: "শেখা" }, { key: "practice", label: "Practice" }, { key: "project", label: "প্রকল্প" }, { key: "achievement", label: "অর্জন" },
];
const SCOPES: Array<{ key: RankingScope; label: string }> = [
  { key: "national", label: "জাতীয়" }, { key: "division", label: "বিভাগ" }, { key: "district", label: "জেলা" },
];
const BATCHES = ["2027", "2028", "2029"] as const;
const RANK_WINDOWS = [10, 50, 100, 500] as const;
const PAGE_SIZE = 25;

const RankingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [period, setPeriod] = useState<RankingPeriod>("all");
  const [category, setCategory] = useState<RankingCategory>("overall");
  const [scope, setScope] = useState<RankingScope>("national");
  const [division, setDivision] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [batch, setBatch] = useState<string>("");
  const [rankWindow, setRankWindow] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<RankingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rankingPublic, setRankingPublic] = useState(false);
  const [studentId, setStudentId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setRankingPublic(false);
      setStudentId(null);
      return;
    }
    let active = true;
    void supabase.from("profiles").select("ranking_public,public_student_id").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (active) {
        setRankingPublic(data?.ranking_public === true);
        setStudentId(data?.public_student_id ?? null);
      }
    });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setResult(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    void fetchStudentRanking({ period, category, scope, division: scope === "national" ? null : division || null, district: scope === "district" ? district || null : null, batch: batch || null, offset })
      .then((data) => { if (active) setResult(data); })
      .catch(() => { if (active) { setResult(null); setError("Ranking তথ্য আনা যায়নি। ফিল্টার ও সংযোগ যাচাই করে আবার চেষ্টা করো।"); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [batch, category, district, division, offset, period, scope, user]);

  const allDistricts = useMemo(() => [...new Set(Object.values(DISTRICTS_BY_DIVISION).flat())].sort((a, b) => a.localeCompare(b)), []);
  const visibleDistricts = division ? DISTRICTS_BY_DIVISION[division as keyof typeof DISTRICTS_BY_DIVISION] ?? [] : allDistricts;
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1;
  const rankingCap = result ? Math.min(result.totalCount, rankWindow ?? result.totalCount) : 0;
  const visibleEntries = result?.entries.filter((entry) => entry.rank <= rankingCap) ?? [];

  const updateScope = (next: RankingScope) => {
    setScope(next);
    setOffset(0);
    if (next === "national") { setDivision(""); setDistrict(""); }
  };

  return (
    <AppLayout>
      <header className="header-dark px-5 pb-6 pt-5">
        <div className="flex items-center gap-2"><Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button><Trophy className="h-5 w-5 text-primary-foreground" /><h1 className="text-sm font-bold text-primary-foreground">STUDENT RANKING — BANGLADESH</h1></div>
        <p className="mt-3 text-[10px] leading-relaxed text-primary-foreground/75">এটি অংশগ্রহণকারী শিক্ষার্থীদের verified XP ranking—সরকারি জাতীয় ranking নয়। ফোন, email বা ব্যক্তিগত তথ্য প্রকাশ হয় না।</p>
      </header>

      <main className="space-y-5 px-4 pb-24 pt-4">
        {!user && <p className="border-y border-border py-5 text-center text-xs text-muted-foreground">Ranking দেখতে sign in করো।</p>}
        {user && !rankingPublic && <section className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3"><p className="max-w-prose text-[10px] leading-relaxed text-muted-foreground">Leaderboard-এ নাম ও জেলা দেখাতে Profile থেকে অংশগ্রহণ চালু করো। ব্যক্তিগত ফোন বা batch প্রকাশ করা হয় না।</p><Button type="button" variant="outline" onClick={() => navigate("/profile")}>Profile setting</Button></section>}

        {user && <>
          {result && <section className="flex min-w-0 items-center justify-between gap-3 border-b border-border pb-4">
            <div className="min-w-0"><p className="text-[10px] text-muted-foreground">তোমার বর্তমান অবস্থান</p><p className="mt-1 text-xl font-bold text-foreground">{result.myRank === null ? "এখনো rank নেই" : `#${result.myRank.toLocaleString("bn-BD")}`}</p><p className="mt-1 truncate text-[9px] text-muted-foreground">SSC Student ID · {studentId ?? result.myStudentId ?? "প্রোফাইল ID তৈরি হচ্ছে"}</p><p className="mt-1 text-[9px] text-muted-foreground">{result.totalCount.toLocaleString("bn-BD")} জন অংশগ্রহণকারী</p></div>
            <p className="shrink-0 text-right text-xs font-semibold text-primary">{result.myXp.toLocaleString("bn-BD")} XP</p>
          </section>}

          <section className="space-y-3" aria-label="Ranking filters">
            <div><p className="mb-1.5 text-[10px] font-semibold text-muted-foreground">সময়</p><div className="flex flex-wrap gap-1.5">{PERIODS.map((item) => <Button key={item.key} type="button" size="sm" variant={period === item.key ? "default" : "outline"} onClick={() => { setPeriod(item.key); setOffset(0); }}>{item.label}</Button>)}</div></div>
            <div><p className="mb-1.5 text-[10px] font-semibold text-muted-foreground">SSC Batch</p><div className="flex flex-wrap gap-1.5"><Button type="button" size="sm" variant={batch === "" ? "default" : "outline"} aria-pressed={batch === ""} onClick={() => { setBatch(""); setOffset(0); }}>সব Batch</Button>{BATCHES.map((item) => <Button key={item} type="button" size="sm" variant={batch === item ? "default" : "outline"} aria-pressed={batch === item} onClick={() => { setBatch(item); setOffset(0); }}>Batch {item}</Button>)}</div></div>
            <div><p className="mb-1.5 text-[10px] font-semibold text-muted-foreground">Rank-এর ধরন</p><div className="flex flex-wrap gap-1.5">{CATEGORIES.map((item) => <Button key={item.key} type="button" size="sm" variant={category === item.key ? "default" : "outline"} onClick={() => { setCategory(item.key); setOffset(0); }}>{item.label}</Button>)}</div></div>
            <div><p className="mb-1.5 text-[10px] font-semibold text-muted-foreground">এলাকা</p><div className="flex flex-wrap gap-2">
              {SCOPES.map((item) => <Button key={item.key} type="button" size="sm" variant={scope === item.key ? "default" : "outline"} onClick={() => updateScope(item.key)}><MapPin className="mr-1 h-3.5 w-3.5" />{item.label}</Button>)}
              {scope !== "national" && <select aria-label="বিভাগ বেছে নাও" value={division} onChange={(event) => { setDivision(event.target.value); setDistrict(""); setOffset(0); }} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="">বিভাগ বেছে নাও</option>{BANGLADESH_DIVISIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
              {scope === "district" && <select aria-label="জেলা বেছে নাও" value={district} onChange={(event) => { setDistrict(event.target.value); setOffset(0); }} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="">জেলা বেছে নাও</option>{visibleDistricts.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
            </div></div>
          </section>

          {loading && <div role="status" className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
          {error && <p role="alert" className="border-y border-destructive/30 py-3 text-xs text-destructive">{error}</p>}
          {!loading && !error && result && <section className="space-y-2">
            <div className="flex items-center justify-between border-b border-border pb-2"><h2 className="text-xs font-bold text-foreground">{scope === "national" ? "Bangladesh · অংশগ্রহণকারী শিক্ষার্থী" : scope === "division" ? `${division || "বিভাগ"} · অংশগ্রহণকারী শিক্ষার্থী` : `${district || "জেলা"} · অংশগ্রহণকারী শিক্ষার্থী`}</h2><span className="text-[9px] text-muted-foreground">{result.totalCount.toLocaleString("bn-BD")} জন</span></div>
            <div className="flex flex-wrap gap-1.5" aria-label="Ranking list size">{RANK_WINDOWS.map((value) => <Button key={value} type="button" size="sm" variant={rankWindow === value ? "default" : "outline"} aria-pressed={rankWindow === value} onClick={() => { setRankWindow(value); setOffset(0); }}>Top {value}</Button>)}<Button type="button" size="sm" variant={rankWindow === null ? "default" : "outline"} aria-pressed={rankWindow === null} onClick={() => { setRankWindow(null); setOffset(0); }}>সব শিক্ষার্থী</Button></div>
            {result.entries.length === 0 && <div className="space-y-2 py-7 text-center"><Trophy className="mx-auto h-7 w-7 text-muted-foreground" /><p className="text-xs font-semibold text-foreground">এখনো প্রকাশ্য verified ranking নেই</p><p className="text-[10px] text-muted-foreground">অংশগ্রহণকারী শিক্ষার্থীর verified XP তৈরি হলে leaderboard এখানে দেখাবে।</p></div>}
            {visibleEntries.map((entry) => <article key={`${entry.rank}-${entry.name}`} className={`flex min-w-0 items-center gap-2 border-b border-border py-2.5 ${entry.is_me ? "bg-primary/5" : ""}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md text-xs font-bold ${entry.rank <= 3 ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>#{entry.rank.toLocaleString("bn-BD")}</span>
              {entry.avatar_url ? <img src={entry.avatar_url} alt={`${entry.name} profile`} className="h-9 w-9 shrink-0 rounded-full border border-border object-cover" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-bold text-foreground">{entry.name.slice(0, 1).toUpperCase()}</span>}
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-foreground">{entry.name}{entry.is_me ? " · তুমি" : ""}</p><p className="truncate text-[9px] text-muted-foreground">{entry.student_id ?? "SSC ID গোপন"}{entry.batch ? ` · Batch ${entry.batch}` : ""} · {[entry.district, entry.division].filter(Boolean).join(" · ") || "Bangladesh"}</p></div>
              <div className="shrink-0 text-right"><p className="text-xs font-bold text-foreground">{entry.xp.toLocaleString("bn-BD")} XP</p><Button type="button" variant="ghost" onClick={() => entry.is_me && navigate("/coins")} disabled={!entry.is_me} className="h-6 gap-1 px-0 text-[9px] text-muted-foreground disabled:opacity-100"><img src={coinArt.url} alt="" className="h-4 w-4 rounded-full object-cover" /><span>{entry.coin_balance.toLocaleString("bn-BD")}</span><Coins className="h-3 w-3" /></Button></div>
            </article>)}
            {rankWindow !== null && result.myRank === null && <p className="pt-1 text-[9px] text-muted-foreground">এখনো কোনো verified XP ranking নেই।</p>}
            <p className="text-[9px] text-muted-foreground">পূর্বের rank সংরক্ষণের তথ্য নেই; তাই rank progress অনুমান করে দেখানো হচ্ছে না।</p>
            {rankingCap > PAGE_SIZE && <div className="flex items-center justify-between pt-2"><Button type="button" size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}><ChevronLeft className="mr-1 h-4 w-4" />আগের</Button><span className="text-[10px] text-muted-foreground">পৃষ্ঠা {pageNumber}</span><Button type="button" size="sm" variant="outline" disabled={offset + PAGE_SIZE >= rankingCap} onClick={() => setOffset(offset + PAGE_SIZE)}>পরের<ChevronRight className="ml-1 h-4 w-4" /></Button></div>}
          </section>}
        </>}
      </main>
    </AppLayout>
  );
};

export default RankingPage;