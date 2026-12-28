import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Search, Gamepad2, Play, X, Trophy, RotateCcw, Sparkles, Star, GraduationCap, ChevronLeft, ChevronRight, Heart, UserRound, Medal, History } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { FUN_GAME_CATALOG, GAME_CATEGORIES, type GameCategory, type GameItem } from "@/data/funGamesCatalog";
import { buildClassEducationalGames, type ClassEducationalGame, type ClassGameQuestion } from "@/data/classEducationalGames";
import { CORE_GAME_COUNT, GAME_ART, getGameChallenge } from "@/data/gameplayEngine";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";

type Challenge = { question: string; choices: string[]; answer: string; explanation?: string };
const CHALLENGES: Record<string, Challenge> = {
  word: { question: "Make a correct sentence using these words: every / learns / student / something", choices: ["Every student learns something.", "Learns every something student.", "Something student every learns."], answer: "Every student learns something." },
  math: { question: "Solve this challenge: 18 × 7 = ?", choices: ["116", "126", "136"], answer: "126", explanation: "18 × 7 = 126." },
  quiz: { question: "Which option is correct?", choices: ["Knowledge is power.", "Knowledge are power.", "Knowledge be power."], answer: "Knowledge is power." },
  geography: { question: "What is the capital of Bangladesh?", choices: ["Dhaka", "Chattogram", "Rajshahi"], answer: "Dhaka" },
  puzzle: { question: "Complete the pattern: 2, 4, 8, 16, ?", choices: ["24", "30", "32"], answer: "32" },
  memory: { question: "Which symbol was second in this sequence: 🔵 ⭐ 🍀 🔶?", choices: ["🔵", "⭐", "🍀"], answer: "⭐" },
  typing: { question: "Choose the correct phrase.", choices: ["Learn • Play • Grow", "Learn Play Grow", "Play • Learn • Grow"], answer: "Learn • Play • Grow" },
  creative: { question: "Choose a balanced design.", choices: ["Use one color only", "Mix 2–3 matching colors", "Use every color randomly"], answer: "Mix 2–3 matching colors" },
  collect: { question: "Which item should you collect?", choices: ["🪙 Coin", "🪨 Rock", "☁️ Cloud"], answer: "🪙 Coin" },
  reaction: { question: "Tap the target when it appears.", choices: ["⚡ TAP!", "Wait", "Skip"], answer: "⚡ TAP!" },
  movement: { question: "Choose a comfortable study-break activity.", choices: ["Gentle stretch and rest", "Keep sitting without a break", "Rush through many repetitions"], answer: "Gentle stretch and rest", explanation: "A short, comfortable break can help refresh your attention. Stop if anything feels uncomfortable." },
};
const kindLabel: Record<string, string> = { word: "Word Challenge", math: "Math Challenge", quiz: "Quiz", memory: "Memory", runner: "Runner", jet: "Flight Arcade", duel: "Arcade Duel", collect: "Collect", puzzle: "Puzzle", creative: "Creative", reaction: "Reflex", movement: "Movement Break", typing: "Typing", geography: "Explorer" };
const CORE_GAME_CATALOG = FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT);
const FUN_AND_OTHER_GAMES = CORE_GAME_CATALOG.filter((game) => game.category !== "Educational Game");
const LANES = [0, 1, 2];
const isClassGame = (game: GameItem | ClassEducationalGame): game is ClassEducationalGame => "classLevel" in game;
const OBSTACLE_SEQUENCE = [1, 0, 2, 1, 2, 0, 1, 0, 2, 1, 0, 2];

const FunGamesPage = () => {
  const navigate = useNavigate();
  const { studentClass } = useSchoolLibrary();
  const [category, setCategory] = useState<GameCategory>("Fun Game");
  const [classLevel, setClassLevel] = useState<number>(studentClass ?? 1);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<GameItem | ClassEducationalGame | null>(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [feedback, setFeedback] = useState("");
  const [answer, setAnswer] = useState("");
  const [tapCount, setTapCount] = useState(0);
  const [lane, setLane] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [duelMove, setDuelMove] = useState("");
  const [bestScores, setBestScores] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem("ssc-game-best-scores") || "{}"); } catch { return {}; } });
  const [gameHistory, setGameHistory] = useState<Array<{ title: string; score: number; playedAt: string }>>(() => { try { return JSON.parse(localStorage.getItem("ssc-game-history") || "[]"); } catch { return []; } });
  useEffect(() => { localStorage.setItem("ssc-game-best-scores", JSON.stringify(bestScores)); }, [bestScores]);
  useEffect(() => { localStorage.setItem("ssc-game-history", JSON.stringify(gameHistory.slice(0, 30))); }, [gameHistory]);
  const classGames = useMemo(() => buildClassEducationalGames(classLevel), [classLevel]);
  const classChallenge = selected && isClassGame(selected) ? selected.questions[(round - 1) % selected.questions.length] : null;
  const challenge = classChallenge ? { question: classChallenge.prompt, choices: classChallenge.choices, answer: classChallenge.answer, explanation: classChallenge.explanation } : selected && !isClassGame(selected) ? getGameChallenge(selected, round) : null;
  const filtered = useMemo(() => {
    const source = category === "Educational Game" ? [...CORE_GAME_CATALOG.filter((game) => game.category === "Educational Game"), ...classGames] : FUN_AND_OTHER_GAMES.filter((game) => game.category === category);
    const term = search.trim().toLocaleLowerCase();
    return source.filter((game) => !term || `${game.title} ${game.description} ${"subject" in game ? game.subject : ""}`.toLocaleLowerCase().includes(term));
  }, [category, classGames, search]);
  const total = category === "Educational Game" ? CORE_GAME_CATALOG.filter((game) => game.category === "Educational Game").length + classGames.length : FUN_AND_OTHER_GAMES.filter((game) => game.category === category).length;
  const startGame = (game: GameItem | ClassEducationalGame) => {
    setSelected(game); setScore(0); setRound(1); setFeedback(""); setAnswer(""); setTapCount(0);
    setLane(1); setLives(3); setGameOver(false); setDuelMove("");
  };
  const closeGame = () => { if (selected && score > 0) { setGameHistory((items) => [{ title: selected.title, score, playedAt: new Date().toISOString() }, ...items].slice(0, 30)); setBestScores((items) => ({ ...items, [selected.id]: Math.max(items[selected.id] ?? 0, score) })); } setSelected(null); setFeedback(""); setAnswer(""); setGameOver(false); };
  const submitAnswer = (value: string) => {
    if (!challenge || answer) return;
    setAnswer(value);
    const correct = value === challenge.answer;
    if (correct) { setScore((current) => current + 10); setFeedback(`দারুণ! সঠিক উত্তর — +10 points. ${challenge.explanation ?? ""}`); }
    else setFeedback(`আবার চেষ্টা করো। সঠিক উত্তর: ${challenge.answer}`);
  };
  const nextRound = () => { setRound((current) => current + 1); setFeedback(""); setAnswer(""); setTapCount(0); setDuelMove(""); };
  const arcadeStep = (nextLane: number) => {
    if (gameOver || !selected || isClassGame(selected)) return;
    const obstacleLane = OBSTACLE_SEQUENCE[tapCount % OBSTACLE_SEQUENCE.length];
    setLane(nextLane);
    setTapCount((current) => current + 1);
    if (nextLane === obstacleLane) {
      const remaining = lives - 1;
      setLives(remaining);
      setFeedback("বাধায় ধাক্কা লেগেছে! অন্য লেন বেছে নাও।");
      if (remaining <= 0) { setGameOver(true); setFeedback("রাউন্ড শেষ! Retry চাপ দিয়ে আবার খেলো।"); }
    } else {
      setScore((current) => current + 10);
      setFeedback("চমৎকার! বাধা এড়িয়ে এগিয়ে গেছো — +10");
      if (tapCount + 1 >= 12) { setGameOver(true); setFeedback("Level complete! দারুণ খেলেছো।"); }
    }
  };
  const playDuelMove = (move: string) => {
    if (gameOver) return;
    const sequence = ["Dodge", "Block", "Wait"];
    const opponent = sequence[tapCount % sequence.length];
    setDuelMove(move); setTapCount((current) => current + 1);
    if (move === opponent) { setScore((current) => current + 10); setFeedback("Perfect timing! +10 points"); }
    else { setLives((current) => Math.max(0, current - 1)); setFeedback(`Round move: ${opponent}. আবার চেষ্টা করো!`); }
    if (tapCount + 1 >= 8 || lives <= 1 && move !== opponent) setGameOver(true);
  };
  const resetArcade = () => { setScore(0); setRound(1); setFeedback(""); setTapCount(0); setLane(1); setLives(3); setGameOver(false); setDuelMove(""); setAnswer(""); };

  return <AppLayout wide>
    <div className="min-h-screen px-3 pb-10 pt-3 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="sticky top-0 z-30 -mx-3 mb-4 flex items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-3 text-white shadow-lg backdrop-blur-xl sm:mx-0 sm:rounded-2xl">
          <Button variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)} className="rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"><ArrowLeft className="h-5 w-5" /></Button>
          <div className="text-center"><p className="text-[10px] font-semibold tracking-[0.22em] text-cyan-200">SSC MASTER AI</p><h1 className="text-sm font-black">FUN & GAME</h1></div>
          <Button variant="ghost" size="icon" aria-label="Profile" onClick={() => navigate("/profile")} className="rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"><UserRound className="h-5 w-5" /></Button>
        </header>
        <section style={{ backgroundImage: `linear-gradient(110deg, rgba(2,6,23,.96), rgba(15,23,42,.76)), url(${GAME_ART.hub})`, backgroundSize: "cover", backgroundPosition: "center" }} className="mb-4 rounded-3xl border border-primary/20 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4 text-white shadow-xl sm:p-5">
          <div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl border border-cyan-200/30 bg-white/10 text-cyan-100"><Medal className="h-7 w-7" /></div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold tracking-widest text-cyan-200">STUDENT GAME RANKING</p><h2 className="truncate text-lg font-black">Game Explorer</h2><p className="text-xs text-white/65">Class {classLevel} · Best score {Math.max(0, ...Object.values(bestScores))}</p></div><div className="rounded-xl border border-amber-200/30 bg-amber-300/10 px-3 py-2 text-center"><Trophy className="mx-auto h-4 w-4 text-amber-200" /><span className="text-xs font-black">{gameHistory.length ? "ACTIVE" : "—"}</span><p className="text-[9px] text-white/60">Local rank</p></div></div>
          <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/10 p-3"><p className="text-[10px] text-white/60">Games played</p><p className="text-xl font-black">{gameHistory.length}</p></div><div className="rounded-xl bg-white/10 p-3"><p className="text-[10px] text-white/60">Personal best</p><p className="text-xl font-black">{Math.max(0, ...Object.values(bestScores))}</p></div></div>
          <details className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3"><summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold"><span className="flex items-center gap-2"><History className="h-4 w-4" /> Game score history</span><span className="text-cyan-200">View scores⌄</span></summary><div className="mt-3 space-y-2">{gameHistory.length ? gameHistory.slice(0,8).map((item,index)=><div key={item.playedAt+index} className="flex justify-between gap-3 border-t border-white/10 pt-2 text-xs"><span className="truncate">{item.title}</span><b>{item.score} pts</b></div>) : <p className="text-xs text-white/60">এখনো কোনো গেমের স্কোর নেই।</p>}</div></details>
        </section>
        <div className="mt-2 overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-lg sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary"><Sparkles className="h-3.5 w-3.5" /> PLAY • LEARN • EXPLORE</div><h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">Fun &amp; Game Zone</h1><p className="mt-2 max-w-xl text-sm text-muted-foreground">নিজের পছন্দের গেম খেলো, ক্লাস অনুযায়ী শেখো এবং স্কোর বাড়াও।</p></div>
            <div className="grid grid-cols-3 gap-2 sm:min-w-[270px]"><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">{CORE_GAME_COUNT}</div><div className="text-[10px] text-muted-foreground">Game modes</div></div><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">10</div><div className="text-[10px] text-muted-foreground">Class levels</div></div><div className="rounded-2xl bg-muted/60 p-3 text-center"><div className="text-xl font-black text-foreground">3</div><div className="text-[10px] text-muted-foreground">Categories</div></div></div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2" role="tablist" aria-label="Game categories">
            {GAME_CATEGORIES.map((item, index) => <button key={item} role="tab" aria-selected={category === item} onClick={() => setCategory(item)} className={`min-h-[48px] rounded-xl border px-2 py-2 text-center text-[11px] font-extrabold transition-all sm:text-sm ${category === item ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"}`}>{["🎮 ", "📚 ", "🧩 "][index]}{item}</button>)}
          </div>
          {category === "Educational Game" && <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex flex-wrap items-center gap-2"><GraduationCap className="h-5 w-5 text-primary" /><label htmlFor="game-class" className="text-sm font-extrabold text-foreground">তোমার ক্লাস নির্বাচন করো</label><select id="game-class" value={classLevel} onChange={(event) => { setClassLevel(Number(event.target.value)); setSelected(null); }} className="ml-auto h-10 rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground">{Array.from({ length: 10 }, (_, index) => index + 1).map((grade) => <option key={grade} value={grade}>Class {grade}</option>)}</select></div>
            <p className="mt-2 text-xs text-muted-foreground">Class {classLevel}-এর জন্য আলাদা বিষয়, প্রশ্ন ও বয়স-উপযোগী গেম দেখানো হচ্ছে। Fun ও Others Game সব ক্লাসে একই থাকবে।</p>
          </div>}
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-extrabold text-foreground">{category}</h2><p className="text-xs text-muted-foreground">{total} games available{category === "Educational Game" ? ` · Class ${classLevel}` : ""}</p></div>
          <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search games..." className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary" /></div>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {filtered.map((game) => <article key={game.id} className="group flex min-h-[82px] w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:bg-primary/[0.03] sm:p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 to-cyan-500/10 text-3xl shadow-inner">{game.emoji}</div>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="line-clamp-1 text-sm font-extrabold text-foreground">{game.title}</h3><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold text-muted-foreground">{isClassGame(game) ? `Class ${game.classLevel}` : `#${String(game.id).padStart(2, "0")}`}</span></div><p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{game.description}</p><p className="mt-1 text-[10px] font-semibold text-primary">{isClassGame(game) ? game.subject.toUpperCase() : kindLabel[game.kind] || "Mini Game"}</p></div>
            <Button size="sm" onClick={() => startGame(game)} className="h-9 shrink-0 gap-1 px-3 text-xs"><Play className="h-3 w-3" /> Play</Button>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">কোনো গেম পাওয়া যায়নি। অন্য নামে খুঁজে দেখো।</div>}
        <p className="mt-6 text-center text-xs text-muted-foreground">SSC Master AI • Class-wise learning • Mobile &amp; Desktop responsive</p>
      </div>
    </div>
    {selected && challenge && <div className="fixed inset-0 z-[100] flex min-h-[100dvh] items-stretch justify-center overflow-y-auto bg-slate-950 p-0 text-white" role="dialog" aria-modal="true" aria-label={selected.title}>
      <div className="flex min-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-card shadow-2xl">
        <div className="sticky top-0 flex items-center gap-3 border-b border-border bg-slate-950 px-4 py-3 text-white"><Button variant="ghost" size="icon" onClick={closeGame} aria-label="Back to games" className="shrink-0 text-white hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></Button><span className="text-3xl">{selected.emoji}</span><div className="min-w-0"><h2 className="truncate font-extrabold text-white">{selected.title}</h2><p className="text-xs text-white/65">{isClassGame(selected) ? `Class ${selected.classLevel} · ${selected.subject}` : `Round ${round} · ${kindLabel[selected.kind]}`}</p></div></div>
        <div className="mx-auto w-full max-w-2xl flex-1 p-4 sm:p-6">
          <div className="mb-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted p-3 text-center"><Trophy className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{score}</div><div className="text-[10px] text-muted-foreground">Score</div></div><div className="rounded-xl bg-muted p-3 text-center"><Star className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{round}</div><div className="text-[10px] text-muted-foreground">Round</div></div><div className="rounded-xl bg-muted p-3 text-center"><Heart className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{lives}</div><div className="text-[10px] text-muted-foreground">Lives</div></div></div>
          {selected && !isClassGame(selected) && ["runner", "jet"].includes(selected.kind) ? <div className="rounded-2xl border border-border bg-gradient-to-b from-sky-950 to-indigo-950 p-4 text-white">
            <div className="mb-3 flex items-center justify-between text-xs font-bold"><span>{selected.kind === "jet" ? "✈️ SKY FLIGHT" : "🏃 CITY RUN"}</span><span>Step {Math.min(tapCount + 1, 12)}/12</span></div>
            <div className="relative grid h-48 grid-cols-3 gap-2 overflow-hidden rounded-xl border border-white/20 bg-slate-900/70 p-3">
              {LANES.map((laneIndex) => <div key={laneIndex} className={`relative flex items-center justify-center rounded-lg border border-dashed ${lane === laneIndex ? "border-cyan-300 bg-cyan-300/10" : "border-white/10"}`}>
                <span className="absolute top-2 text-2xl opacity-80">{OBSTACLE_SEQUENCE[tapCount % OBSTACLE_SEQUENCE.length] === laneIndex ? (selected.kind === "jet" ? "☁️" : "🚧") : ""}</span>
                {lane === laneIndex && <span className="mt-10 text-4xl">{selected.kind === "jet" ? "✈️" : "🏃"}</span>}
              </div>)}
            </div>
            <p className="my-3 text-center text-xs text-sky-100">বাধার লেন এড়িয়ে বাম, মাঝ বা ডান লেন বেছে নাও।</p>
            <div className="grid grid-cols-3 gap-2">{LANES.map((laneIndex) => <Button key={laneIndex} disabled={gameOver} variant="secondary" onClick={() => arcadeStep(laneIndex)}>{["← Left", "↑ Center", "Right →"][laneIndex]}</Button>)}</div>
            {gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}
          </div> : selected && !isClassGame(selected) && selected.kind === "duel" ? <div className="rounded-2xl border border-border bg-gradient-to-br from-indigo-950 to-slate-900 p-4 text-white">
            <div className="mb-3 text-center text-sm font-black">🤖 ARCADE LASER-TAG DUEL</div><div className="flex h-28 items-center justify-center gap-8 text-5xl"><span>🛡️</span><span>✨</span><span>🤖</span></div><p className="mb-3 text-center text-xs text-slate-200">নন-গ্রাফিক, কাল্পনিক টাইমিং গেম—সঠিক সময়ে Dodge, Block বা Wait বেছে নাও।</p><div className="grid grid-cols-3 gap-2">{["Dodge", "Block", "Wait"].map((move) => <Button key={move} variant="secondary" disabled={gameOver} onClick={() => playDuelMove(move)}>{move}</Button>)}</div>{duelMove && <p className="mt-2 text-center text-xs">তোমার চাল: {duelMove}</p>}{gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}</div> : <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <p className="text-sm font-bold leading-relaxed text-foreground">{challenge.question}</p>
            <div className="mt-4 grid gap-2">{challenge.choices.map((choice) => <button key={choice} disabled={Boolean(answer)} onClick={() => submitAnswer(choice)} className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold transition ${answer === choice ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground hover:border-primary/50"} disabled:opacity-70`}>{choice}</button>)}</div>
            
          </div>}
          {feedback && <p className="mt-3 rounded-xl bg-primary/10 p-3 text-center text-sm font-bold text-foreground">{feedback}</p>}
          {!(selected && !isClassGame(selected) && ["runner", "jet", "duel"].includes(selected.kind)) && <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Retry</Button><Button className="flex-1" onClick={nextRound}>Next Round <ChevronRight className="ml-1 h-4 w-4" /></Button></div>}
        </div>
      </div>
    </div>}
  </AppLayout>;
};
export default FunGamesPage;
