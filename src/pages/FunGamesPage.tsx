import { useMemo, useState } from "react";
import { ArrowLeft, Search, Gamepad2, Play, X, Trophy, RotateCcw, Sparkles, Clock3, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { FUN_GAME_CATALOG, GAME_CATEGORIES, type GameCategory, type GameItem } from "@/data/funGamesCatalog";

const CHALLENGES: Record<string, { question: string; choices: string[]; answer: string }> = {
  word: { question: "Make a correct sentence using these words: “every / learns / student / something”", choices: ["Every student learns something.", "Learns every something student.", "Something student every learns."], answer: "Every student learns something." },
  math: { question: "Solve this challenge: 18 × 7 = ?", choices: ["116", "126", "136"], answer: "126" },
  quiz: { question: "Which option is correct?", choices: ["Knowledge is power.", "Knowledge are power.", "Knowledge be power."], answer: "Knowledge is power." },
  geography: { question: "What is the capital of Bangladesh?", choices: ["Dhaka", "Chattogram", "Rajshahi"], answer: "Dhaka" },
  puzzle: { question: "Complete the pattern: 2, 4, 8, 16, ?", choices: ["24", "30", "32"], answer: "32" },
  memory: { question: "Remember this sequence: 🔵 ⭐ 🍀 🔶. Which symbol was second?", choices: ["🔵", "⭐", "🍀"], answer: "⭐" },
  typing: { question: "Type this phrase exactly: Learn • Play • Grow", choices: ["Learn • Play • Grow", "Learn Play Grow", "Play • Learn • Grow"], answer: "Learn • Play • Grow" },
  reaction: { question: "Reaction round: tap the target when it appears.", choices: ["⚡ TAP!", "Wait", "Skip"], answer: "⚡ TAP!" },
  runner: { question: "Runner round: choose a safe lane and collect the star.", choices: ["Left lane", "Center lane", "Right lane"], answer: "Center lane" },
  jet: { question: "Sky pilot round: choose the clear flight path.", choices: ["Cloud path", "Open sky", "Storm path"], answer: "Open sky" },
  duel: { question: "Arcade duel: choose the best timed move.", choices: ["Defend", "Wait for signal", "Rush blindly"], answer: "Wait for signal" },
  collect: { question: "Treasure round: collect the bonus item.", choices: ["🪙 Coin", "🪨 Rock", "☁️ Cloud"], answer: "🪙 Coin" },
  creative: { question: "Creative round: choose a balanced design.", choices: ["Use one color only", "Mix 2–3 matching colors", "Use every color randomly"], answer: "Mix 2–3 matching colors" },
};
const kindLabel: Record<string, string> = { word: "Word Challenge", math: "Math Challenge", quiz: "Quiz", memory: "Memory", runner: "Runner", jet: "Pilot", duel: "Arcade Duel", collect: "Collect", puzzle: "Puzzle", creative: "Creative", reaction: "Reflex", typing: "Typing", geography: "Explorer" };

const FunGamesPage = () => {
  const navigate = useNavigate();
  const [category, setCategory] = useState<GameCategory>("Fun Game");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<GameItem | null>(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [feedback, setFeedback] = useState("");
  const [answer, setAnswer] = useState("");
  const [tapCount, setTapCount] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const filtered = useMemo(() => FUN_GAME_CATALOG.filter(g => g.category === category && (g.title.toLowerCase().includes(search.toLowerCase()) || g.description.toLowerCase().includes(search.toLowerCase()))), [category, search]);
  const challenge = selected ? (CHALLENGES[selected.kind] || CHALLENGES.quiz) : null;
  const startGame = (game: GameItem) => { setSelected(game); setScore(0); setRound(1); setFeedback(""); setAnswer(""); setTapCount(0); };
  const closeGame = () => { setSelected(null); setFeedback(""); setAnswer(""); };
  const submitAnswer = (value: string) => {
    setAnswer(value);
    const correct = value === challenge?.answer;
    if (correct) { setScore(s => s + 10); setFeedback("দারুণ! সঠিক উত্তর — +10 points"); }
    else setFeedback("আবার চেষ্টা করো। সঠিক উত্তরটি দেখে পরের রাউন্ডে এগোতে পারবে।");
  };
  const nextRound = () => { setRound(r => r + 1); setFeedback(""); setAnswer(""); setTapCount(0); };
  const tapAction = () => { setTapCount(n => n + 1); setScore(s => s + 1); setFeedback("Nice move! +1 point"); };
  const total = FUN_GAME_CATALOG.filter(g => g.category === category).length;

  return <AppLayout wide>
    <div className="min-h-screen px-3 pb-10 pt-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => navigate(-1)} className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm"><ArrowLeft className="h-4 w-4" /> Back</button>
          <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-2 text-xs font-bold text-primary"><Gamepad2 className="h-4 w-4" /> 100 GAMES</div>
        </div>
        <div className="mt-5 overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-lg sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary"><Sparkles className="h-3.5 w-3.5" /> PLAY • LEARN • EXPLORE</div><h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">Fun &amp; Game Zone</h1><p className="mt-2 max-w-xl text-sm text-muted-foreground">খেলতে খেলতে শেখো, নিজের স্কোর বাড়াও এবং নতুন চ্যালেঞ্জ আনলক করো।</p></div>
            <div className="grid grid-cols-3 gap-2 sm:min-w-[270px]"><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">100</div><div className="text-[10px] text-muted-foreground">Games</div></div><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">3</div><div className="text-[10px] text-muted-foreground">Categories</div></div><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">∞</div><div className="text-[10px] text-muted-foreground">Fun</div></div></div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2" role="tablist" aria-label="Game categories">
            {GAME_CATEGORIES.map((item, i) => <button key={item} role="tab" aria-selected={category === item} onClick={() => { setCategory(item); setShowAll(false); }} className={`min-h-[48px] rounded-xl border px-2 py-2 text-center text-[11px] font-extrabold transition-all sm:text-sm ${category === item ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"}`}>{["🎮 ", "📚 ", "🧩 "][i]}{item}</button>)}
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-extrabold text-foreground">{category}</h2><p className="text-xs text-muted-foreground">{total} games available</p></div>
          <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search games..." className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary" /></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map(game => <article key={game.id} className="group flex min-h-[190px] flex-col rounded-2xl border border-border bg-card p-3 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg sm:p-4">
            <div className="flex items-start justify-between"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-2xl">{game.emoji}</div><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-bold text-muted-foreground">#{String(game.id).padStart(2,"0")}</span></div>
            <h3 className="mt-3 line-clamp-2 text-sm font-extrabold text-foreground">{game.title}</h3><p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{game.description}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-3"><span className="text-[10px] font-semibold text-primary">{kindLabel[game.kind] || "Mini Game"}</span><button onClick={() => startGame(game)} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground transition hover:opacity-90"><Play className="h-3 w-3" /> Play</button></div>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">কোনো গেম পাওয়া যায়নি। অন্য নামে খুঁজে দেখো।</div>}
        <p className="mt-6 text-center text-xs text-muted-foreground">SSC Master AI • Fun &amp; Game • Mobile &amp; Desktop responsive</p>
      </div>
    </div>
    {selected && challenge && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={selected.title}>
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border p-4"><div className="flex items-center gap-3"><span className="text-3xl">{selected.emoji}</span><div><h2 className="font-extrabold text-foreground">{selected.title}</h2><p className="text-xs text-muted-foreground">Round {round} • {kindLabel[selected.kind]}</p></div></div><button onClick={closeGame} aria-label="Close game" className="rounded-xl p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button></div>
        <div className="p-5 sm:p-6">
          <div className="mb-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted p-3 text-center"><Trophy className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{score}</div><div className="text-[10px] text-muted-foreground">Score</div></div><div className="rounded-xl bg-muted p-3 text-center"><Star className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{round}</div><div className="text-[10px] text-muted-foreground">Round</div></div><div className="rounded-xl bg-muted p-3 text-center"><Clock3 className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">∞</div><div className="text-[10px] text-muted-foreground">Practice</div></div></div>
          <div className="rounded-2xl border border-border bg-muted/40 p-4"><p className="text-sm font-bold leading-relaxed text-foreground">{challenge.question}</p>
            {["runner","jet","duel","collect","reaction"].includes(selected.kind) ? <div className="mt-4"><div className="mb-3 flex h-24 items-center justify-center rounded-xl bg-primary/10 text-4xl">{selected.kind === "jet" ? "✈️ ☁️ ⭐" : selected.kind === "runner" ? "🏃 🪙 🌟" : selected.kind === "duel" ? "🥊 🛡️ ⚡" : selected.kind === "collect" ? "🪙 💎 ⭐" : "⚡ 🎯 ⚡"}</div><Button className="w-full" onClick={tapAction}> {selected.kind === "runner" ? "Run & collect" : selected.kind === "jet" ? "Fly through open sky" : selected.kind === "duel" ? "Make arcade move" : selected.kind === "collect" ? "Collect bonus" : "Tap target"} </Button><p className="mt-2 text-center text-xs text-muted-foreground">Moves: {tapCount}</p></div> : <div className="mt-4 grid gap-2">{challenge.choices.map(choice => <button key={choice} disabled={Boolean(feedback && answer)} onClick={() => submitAnswer(choice)} className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold transition ${answer === choice ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground hover:border-primary/50"} disabled:opacity-70`}>{choice}</button>)}</div>}
          </div>
          {feedback && <p className="mt-3 rounded-xl bg-primary/10 p-3 text-center text-sm font-bold text-foreground">{feedback}</p>}
          <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => { setFeedback(""); setAnswer(""); setTapCount(0); }}><RotateCcw className="mr-2 h-4 w-4" /> Retry</Button><Button className="flex-1" onClick={nextRound}>Next Round</Button></div>
        </div>
      </div>
    </div>}
  </AppLayout>;
};
export default FunGamesPage;
