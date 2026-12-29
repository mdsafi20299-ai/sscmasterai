import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Search, Gamepad2, Play, X, Trophy, RotateCcw, Star, ChevronLeft, ChevronRight, Heart, UserRound, Medal, History } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { type GameCategory, type GameItem } from "@/data/funGamesCatalog";
import { buildClassEducationalGames, type ClassEducationalGame, type ClassGameQuestion } from "@/data/classEducationalGames";
import { GAME_ART, getGameChallenge } from "@/data/gameplayEngine";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import ArcadeWorld3D from "@/components/game/ArcadeWorld3D";
import { GameLogo } from "@/components/game/GameLogo";
import { getGameWorldProfile } from "@/data/gameWorldProfiles";
import { buildClassGameVariants, getClassGameTheme } from "@/data/classGameVariants";
import GameMechanicPanel from "@/components/game/GameMechanicPanel";

type Challenge = { question: string; choices: string[]; answer: string; explanation?: string };
const kindLabel: Record<string, string> = { word: "Word Challenge", math: "Math Challenge", quiz: "Quiz", memory: "Memory", runner: "Runner", jet: "Flight Arcade", duel: "Arcade Duel", collect: "Collect", puzzle: "Puzzle", creative: "Creative", reaction: "Reflex", movement: "Movement Break", typing: "Typing", geography: "Explorer" };
const CORE_GAME_CATALOG = FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT);
const FUN_AND_OTHER_GAMES = CORE_GAME_CATALOG.filter((game) => game.category !== "Educational Game");
const LANES = [0, 1, 2];
const isClassGame = (game: GameItem | ClassEducationalGame): game is ClassEducationalGame => "classLevel" in game;
const OBSTACLE_SEQUENCE = [1, 0, 2, 1, 2, 0, 1, 0, 2, 1, 0, 2];

const FunGamesPage = () => {
  const navigate = useNavigate();
  const { studentClass } = useSchoolLibrary();
  const [category, setCategory] = useState<GameCategory | "Home">("Home");
  const [classLevel, setClassLevel] = useState<number>(studentClass ?? 1);
  const [search, setSearch] = useState("");
  const [playerName, setPlayerName] = useState(() => localStorage.getItem("ssc-game-player-name") || "Game Explorer");
  const [editingName, setEditingName] = useState(false);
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
  useEffect(() => { localStorage.setItem("ssc-game-player-name", playerName); }, [playerName]);
  const classGames = useMemo(() => buildClassEducationalGames(classLevel), [classLevel]);
  const classFunGames = useMemo(() => buildClassGameVariants(classLevel, "Fun Game"), [classLevel]);
  const classOtherGames = useMemo(() => buildClassGameVariants(classLevel, "Others Game"), [classLevel]);
  const classTheme = getClassGameTheme(classLevel);
  const classChallenge = selected && isClassGame(selected) ? selected.questions[(round - 1) % selected.questions.length] : null;
  const challenge = classChallenge ? { question: classChallenge.prompt, choices: classChallenge.choices, answer: classChallenge.answer, explanation: classChallenge.explanation } : selected && !isClassGame(selected) ? getGameChallenge(selected, round) : null;
  const filtered = useMemo(() => {
    const source = category === "Educational Game" ? classGames : category === "Fun Game" ? classFunGames : category === "Others Game" ? classOtherGames : [...classGames, ...classFunGames, ...classOtherGames];
    const term = search.trim().toLocaleLowerCase();
    return source.filter((game) => !term || `${game.title} ${game.description} ${"subject" in game ? game.subject : ""}`.toLocaleLowerCase().includes(term));
  }, [category, classGames, classFunGames, classOtherGames, search]);
  const total = category === "Educational Game" ? classGames.length : category === "Fun Game" ? classFunGames.length : category === "Others Game" ? classOtherGames.length : classGames.length + classFunGames.length + classOtherGames.length;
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
        <section style={{ backgroundImage: `linear-gradient(110deg, rgba(8,20,45,.90), rgba(40,18,68,.82)), url(${GAME_ART.hub})`, backgroundSize: "cover", backgroundPosition: "center" }} className="mb-4 overflow-hidden rounded-3xl border border-cyan-300/30 p-4 text-white shadow-xl sm:p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-cyan-200/40 bg-gradient-to-br from-cyan-300/25 to-fuchsia-400/20 text-2xl shadow-[0_0_24px_rgba(34,211,238,.18)]">🎮</div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black tracking-[.22em] text-cyan-200">SSC MASTER AI · PLAYER CARD</p>
              {editingName ? <input aria-label="Edit game nameplate" value={playerName} maxLength={28} onChange={(event) => setPlayerName(event.target.value)} onBlur={() => setEditingName(false)} onKeyDown={(event) => { if (event.key === "Enter") setEditingName(false); }} className="mt-1 h-9 w-full max-w-xs rounded-lg border border-cyan-200/40 bg-slate-950/50 px-2 text-sm font-bold text-white outline-none" autoFocus /> : <h2 className="truncate text-lg font-black">{playerName}</h2>}
              <p className="text-[11px] text-white/70">Class {classLevel} · {classTheme.name} · Best {Math.max(0, ...Object.values(bestScores))} pts</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEditingName(true)} className="shrink-0 border-white/30 bg-white/10 text-white hover:bg-white/20">Edit Name</Button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/10 bg-slate-950/30 p-2"><b className="text-lg">{gameHistory.length}</b><p className="text-[9px] text-white/65">Played</p></div>
            <div className="rounded-xl border border-white/10 bg-slate-950/30 p-2"><b className="text-lg">{Math.max(0, ...Object.values(bestScores))}</b><p className="text-[9px] text-white/65">Best score</p></div>
            <div className="rounded-xl border border-white/10 bg-slate-950/30 p-2"><b className="text-lg">{classGames.length + classFunGames.length + classOtherGames.length}</b><p className="text-[9px] text-white/65">Class games</p></div>
          </div>
        </section>
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Game categories">
          {(["Home", "Educational Game", "Fun Game", "Others Game"] as const).map((item) => <button key={item} role="tab" aria-selected={category === item} onClick={() => setCategory(item)} className={`min-h-[48px] rounded-xl border px-2 py-2 text-center text-[11px] font-extrabold transition-all sm:text-sm ${category === item ? "border-cyan-300 bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-lg" : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"}`}>{item === "Home" ? "🏠 Home" : item === "Educational Game" ? "📚 Educational" : item === "Fun Game" ? "🎮 Fun Games" : "🧩 Others"}</button>)}
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2">
          <p className="text-xs font-semibold text-foreground">Class {classLevel} · {classTheme.name}</p>
          <label htmlFor="game-class" className="sr-only">Select class</label>
          <select id="game-class" value={classLevel} onChange={(event) => { setClassLevel(Number(event.target.value)); setSelected(null); }} className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground">{Array.from({ length: 10 }, (_, index) => index + 1).map((grade) => <option key={grade} value={grade}>Class {grade}</option>)}</select>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-extrabold text-foreground">{category === "Home" ? "All Class Games" : category}</h2><p className="text-xs text-muted-foreground">{total} games available{` · Class ${classLevel}`}</p></div>
          <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search games..." className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary" /></div>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {filtered.map((game) => <article key={game.id} className="group flex min-h-[82px] w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:bg-primary/[0.03] sm:p-4">
            <GameLogo game={game} size="md" />
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="line-clamp-1 text-sm font-extrabold text-foreground">{game.title}</h3><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold text-muted-foreground">{isClassGame(game) ? `Class ${game.classLevel}` : `#${String(game.id).padStart(2, "0")}`}</span></div><p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{game.description}</p><p className="mt-1 text-[10px] font-semibold text-primary">{isClassGame(game) ? game.subject.toUpperCase() : kindLabel[game.kind] || "Mini Game"}</p></div>
            <Button size="sm" onClick={() => startGame(game)} className="h-9 shrink-0 gap-1 px-3 text-xs"><Play className="h-3 w-3" /> Play</Button>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">কোনো গেম পাওয়া যায়নি। অন্য নামে খুঁজে দেখো।</div>}
        <p className="mt-6 text-center text-xs text-muted-foreground">SSC Master AI • Class-wise learning • Mobile &amp; Desktop responsive</p>
      </div>
    </div>
    {selected && challenge && <div className="fixed inset-0 z-[100] flex min-h-[100dvh] items-stretch justify-center overflow-y-auto bg-slate-950 p-0 text-white" role="dialog" aria-modal="true" aria-label={selected.title}>
      <div className="relative flex min-h-[100dvh] w-full max-w-none flex-col overflow-hidden bg-slate-950 shadow-2xl">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-slate-950/85 px-4 py-3 text-white backdrop-blur-xl"><Button variant="ghost" size="icon" onClick={closeGame} aria-label="Back to games" className="h-10 w-10 shrink-0 rounded-full border border-white/20 bg-white/10 text-white shadow-lg backdrop-blur-xl hover:bg-white/20"><ArrowLeft className="h-5 w-5" /></Button>{!isClassGame(selected) ? <GameLogo game={selected} size="sm" /> : <span className="text-2xl">{selected.emoji}</span>}<div className="min-w-0"><h2 className="truncate font-extrabold text-white">{selected.title}</h2><p className="text-xs text-white/65">{isClassGame(selected) ? `Class ${selected.classLevel} · ${selected.subject}` : `Round ${round} · ${kindLabel[selected.kind]}`}</p></div><div className="ml-auto hidden items-center gap-2 rounded-xl border border-cyan-200/20 bg-white/5 px-3 py-2 text-right sm:flex"><div><p className="text-[9px] font-bold text-cyan-200">GAME PROFILE</p><p className="text-xs font-black">{score} PTS · {lives} lives</p><p className="text-[9px] text-white/60">Players: 1 · Solo</p></div><span className="text-xl">🏆</span></div></div>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center p-4 sm:p-6 lg:p-8">
          {!isClassGame(selected) && getGameWorldProfile(selected.id) && (() => { const world = getGameWorldProfile(selected.id)!; return <section className="mb-4 space-y-3 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-slate-900 to-slate-950 p-3 text-white"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[9px] font-black tracking-[.2em] text-cyan-300">GAME UNIVERSE · ID #{String(world.gameId).padStart(3, "0")}</p><h3 className="mt-1 text-base font-black">{world.world}</h3><p className="mt-1 text-[11px] text-white/65">{world.city} · {world.district}</p></div><span className="rounded-lg border border-cyan-200/20 bg-cyan-300/10 px-2 py-1 text-[9px] font-bold">{world.gameMode}</span></div><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">HERO & COMPANION</p><p className="mt-1 text-xs font-bold">{world.hero}</p><p className="text-[10px] text-white/60">{world.heroRole} · {world.companion}</p><p className="mt-1 text-[10px] text-white/70">Ability: {world.signatureAbility}</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">MISSION OBJECTIVE</p><p className="mt-1 text-[10px] leading-relaxed text-white/75">{world.objective}</p><p className="mt-1 text-[10px] text-white/60">Camera: {world.camera} · {world.levelCount} stages</p></div></div><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">GEAR & COLLECTIBLES</p><p className="mt-1 text-[10px] text-white/75">{world.equipment.join(" · ")}</p><p className="mt-1 text-[10px] text-white/60">Collect: {world.collectibles.join(" · ")}</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">WORLD CHALLENGES</p><p className="mt-1 text-[10px] text-white/75">{world.hazards.join(" · ")}</p><p className="mt-1 text-[10px] text-white/60">{world.visualStyle} · {world.soundscape}</p></div></div><details className="rounded-xl border border-white/10 bg-white/5 p-3"><summary className="cursor-pointer text-[10px] font-bold text-cyan-100">MISSION BRIEF & STAGE MAP · {world.levelCount} STAGES</summary><ol className="mt-2 grid gap-1 text-[10px] text-white/70 sm:grid-cols-2">{world.stageNames.map((stage, index) => <li key={stage} className="rounded-lg bg-black/20 px-2 py-1">{index + 1}. {stage}</li>)}</ol><ul className="mt-2 list-inside list-disc space-y-1 text-[10px] text-white/60">{world.missionArc.map((mission) => <li key={mission}>{mission}</li>)}</ul></details><p className="text-[10px] leading-relaxed text-white/65">{world.gameplay} Controls: {world.controls}.</p></section>; })()}
          <div className="mb-4 grid grid-cols-4 gap-2"><div className="rounded-xl bg-muted p-3 text-center"><Trophy className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{score}</div><div className="text-[10px] text-muted-foreground">Score</div></div><div className="rounded-xl bg-muted p-3 text-center"><Star className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{round}</div><div className="text-[10px] text-muted-foreground">Round</div></div><div className="rounded-xl bg-muted p-3 text-center"><Heart className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{lives}</div><div className="text-[10px] text-muted-foreground">Lives</div></div><div className="rounded-xl bg-muted p-3 text-center"><UserRound className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">1</div><div className="text-[10px] text-muted-foreground">Players</div></div></div>
          {selected && !isClassGame(selected) && !["runner", "jet", "duel"].includes(selected.kind) && <GameMechanicPanel key={`${selected.id}-${round}`} game={selected} round={round} onComplete={(points, message) => { setScore((current) => current + points); setFeedback(message); }} />}
          {selected && !isClassGame(selected) && ["runner", "jet"].includes(selected.kind) ? <div className="rounded-2xl border border-border bg-gradient-to-b from-sky-950 to-indigo-950 p-4 text-white">
            <div className="mb-3 flex items-center justify-between text-xs font-bold"><span>{selected.kind === "jet" ? "✈️ SKY FLIGHT" : "🏃 CITY RUN"}</span><span>Step {Math.min(tapCount + 1, 12)}/12</span></div>
            <ArcadeWorld3D mode={selected.kind === "jet" ? "jet" : "runner"} lane={lane} step={tapCount} title={selected.title} />
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-slate-900/80 p-2 text-center text-[10px] font-semibold text-cyan-100"><span>🏘️ 3D City</span><span>🌳 Scenic Area</span><span>{selected.kind === "jet" ? "✈️ Jet Model" : "🏃 Player Model"}</span></div>
            <p className="my-3 text-center text-xs text-sky-100">বাধার লেন এড়িয়ে বাম, মাঝ বা ডান লেন বেছে নাও।</p>
            <div className="grid grid-cols-3 gap-2">{LANES.map((laneIndex) => <Button key={laneIndex} disabled={gameOver} variant="secondary" onClick={() => arcadeStep(laneIndex)}>{["← Left", "↑ Center", "Right →"][laneIndex]}</Button>)}</div>
            {gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}
          </div> : selected && !isClassGame(selected) && selected.kind === "duel" ? <div className="rounded-2xl border border-border bg-gradient-to-br from-indigo-950 to-slate-900 p-4 text-white">
            <div className="mb-3 text-center text-sm font-black">🤖 ARCADE LASER-TAG DUEL</div><ArcadeWorld3D mode="duel" lane={lane} step={tapCount} title={selected.title} /><p className="mb-3 text-center text-xs text-slate-200">নন-গ্রাফিক, কাল্পনিক টাইমিং গেম—সঠিক সময়ে Dodge, Block বা Wait বেছে নাও।</p><div className="grid grid-cols-3 gap-2">{["Dodge", "Block", "Wait"].map((move) => <Button key={move} variant="secondary" disabled={gameOver} onClick={() => playDuelMove(move)}>{move}</Button>)}</div>{duelMove && <p className="mt-2 text-center text-xs">তোমার চাল: {duelMove}</p>}{gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}</div> : <div className="rounded-2xl border border-border bg-muted/40 p-4">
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
export default FunGamesPage;        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Game categories">
          {(["Home", "Educational Game", "Fun Game", "Others Game"] as const).map((item) => <button key={item} role="tab" aria-selected={category === item} onClick={() => setCategory(item)} className={`min-h-[48px] rounded-xl border px-2 py-2 text-center text-[11px] font-extrabold transition-all sm:text-sm ${category === item ? "border-cyan-300 bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-lg" : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"}`}>{item === "Home" ? "🏠 Home" : item === "Educational Game" ? "📚 Educational" : item === "Fun Game" ? "🎮 Fun Games" : "🧩 Others"}</button>)}
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2">
          <p className="text-xs font-semibold text-foreground">Class {classLevel} · {classTheme.name}</p>
          <label htmlFor="game-class" className="sr-only">Select class</label>
          <select id="game-class" value={classLevel} onChange={(event) => { setClassLevel(Number(event.target.value)); setSelected(null); }} className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground">{Array.from({ length: 10 }, (_, index) => index + 1).map((grade) => <option key={grade} value={grade}>Class {grade}</option>)}</select>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-extrabold text-foreground">{category}</h2><p className="text-xs text-muted-foreground">{total} games available{category === "Educational Game" ? ` · Class ${classLevel}` : ""}</p></div>
          <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search games..." className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary" /></div>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {filtered.map((game) => <article key={game.id} className="group flex min-h-[82px] w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:bg-primary/[0.03] sm:p-4">
            <GameLogo game={game} size="md" />
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="line-clamp-1 text-sm font-extrabold text-foreground">{game.title}</h3><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold text-muted-foreground">{isClassGame(game) ? `Class ${game.classLevel}` : `#${String(game.id).padStart(2, "0")}`}</span></div><p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{game.description}</p><p className="mt-1 text-[10px] font-semibold text-primary">{isClassGame(game) ? game.subject.toUpperCase() : kindLabel[game.kind] || "Mini Game"}</p></div>
            <Button size="sm" onClick={() => startGame(game)} className="h-9 shrink-0 gap-1 px-3 text-xs"><Play className="h-3 w-3" /> Play</Button>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">কোনো গেম পাওয়া যায়নি। অন্য নামে খুঁজে দেখো।</div>}
        <p className="mt-6 text-center text-xs text-muted-foreground">SSC Master AI • Class-wise learning • Mobile &amp; Desktop responsive</p>
      </div>
    </div>
    {selected && challenge && <div className="fixed inset-0 z-[100] flex min-h-[100dvh] items-stretch justify-center overflow-y-auto bg-slate-950 p-0 text-white" role="dialog" aria-modal="true" aria-label={selected.title}>
      <div className="relative flex min-h-[100dvh] w-full max-w-none flex-col overflow-hidden bg-slate-950 shadow-2xl">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-slate-950/85 px-4 py-3 text-white backdrop-blur-xl"><Button variant="ghost" size="icon" onClick={closeGame} aria-label="Back to games" className="h-10 w-10 shrink-0 rounded-full border border-white/20 bg-white/10 text-white shadow-lg backdrop-blur-xl hover:bg-white/20"><ArrowLeft className="h-5 w-5" /></Button>{!isClassGame(selected) ? <GameLogo game={selected} size="sm" /> : <span className="text-2xl">{selected.emoji}</span>}<div className="min-w-0"><h2 className="truncate font-extrabold text-white">{selected.title}</h2><p className="text-xs text-white/65">{isClassGame(selected) ? `Class ${selected.classLevel} · ${selected.subject}` : `Round ${round} · ${kindLabel[selected.kind]}`}</p></div><div className="ml-auto hidden items-center gap-2 rounded-xl border border-cyan-200/20 bg-white/5 px-3 py-2 text-right sm:flex"><div><p className="text-[9px] font-bold text-cyan-200">GAME PROFILE</p><p className="text-xs font-black">{score} PTS · {lives} lives</p><p className="text-[9px] text-white/60">Players: 1 · Solo</p></div><span className="text-xl">🏆</span></div></div>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center p-4 sm:p-6 lg:p-8">
          {!isClassGame(selected) && getGameWorldProfile(selected.id) && (() => { const world = getGameWorldProfile(selected.id)!; return <section className="mb-4 space-y-3 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-slate-900 to-slate-950 p-3 text-white"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[9px] font-black tracking-[.2em] text-cyan-300">GAME UNIVERSE · ID #{String(world.gameId).padStart(3, "0")}</p><h3 className="mt-1 text-base font-black">{world.world}</h3><p className="mt-1 text-[11px] text-white/65">{world.city} · {world.district}</p></div><span className="rounded-lg border border-cyan-200/20 bg-cyan-300/10 px-2 py-1 text-[9px] font-bold">{world.gameMode}</span></div><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">HERO & COMPANION</p><p className="mt-1 text-xs font-bold">{world.hero}</p><p className="text-[10px] text-white/60">{world.heroRole} · {world.companion}</p><p className="mt-1 text-[10px] text-white/70">Ability: {world.signatureAbility}</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">MISSION OBJECTIVE</p><p className="mt-1 text-[10px] leading-relaxed text-white/75">{world.objective}</p><p className="mt-1 text-[10px] text-white/60">Camera: {world.camera} · {world.levelCount} stages</p></div></div><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">GEAR & COLLECTIBLES</p><p className="mt-1 text-[10px] text-white/75">{world.equipment.join(" · ")}</p><p className="mt-1 text-[10px] text-white/60">Collect: {world.collectibles.join(" · ")}</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[9px] font-bold tracking-wider text-cyan-200">WORLD CHALLENGES</p><p className="mt-1 text-[10px] text-white/75">{world.hazards.join(" · ")}</p><p className="mt-1 text-[10px] text-white/60">{world.visualStyle} · {world.soundscape}</p></div></div><details className="rounded-xl border border-white/10 bg-white/5 p-3"><summary className="cursor-pointer text-[10px] font-bold text-cyan-100">MISSION BRIEF & STAGE MAP · {world.levelCount} STAGES</summary><ol className="mt-2 grid gap-1 text-[10px] text-white/70 sm:grid-cols-2">{world.stageNames.map((stage, index) => <li key={stage} className="rounded-lg bg-black/20 px-2 py-1">{index + 1}. {stage}</li>)}</ol><ul className="mt-2 list-inside list-disc space-y-1 text-[10px] text-white/60">{world.missionArc.map((mission) => <li key={mission}>{mission}</li>)}</ul></details><p className="text-[10px] leading-relaxed text-white/65">{world.gameplay} Controls: {world.controls}.</p></section>; })()}
          <div className="mb-4 grid grid-cols-4 gap-2"><div className="rounded-xl bg-muted p-3 text-center"><Trophy className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{score}</div><div className="text-[10px] text-muted-foreground">Score</div></div><div className="rounded-xl bg-muted p-3 text-center"><Star className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{round}</div><div className="text-[10px] text-muted-foreground">Round</div></div><div className="rounded-xl bg-muted p-3 text-center"><Heart className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">{lives}</div><div className="text-[10px] text-muted-foreground">Lives</div></div><div className="rounded-xl bg-muted p-3 text-center"><UserRound className="mx-auto h-4 w-4 text-primary" /><div className="mt-1 text-lg font-black text-foreground">1</div><div className="text-[10px] text-muted-foreground">Players</div></div></div>
          {selected && !isClassGame(selected) && !["runner", "jet", "duel"].includes(selected.kind) && <GameMechanicPanel key={`${selected.id}-${round}`} game={selected} round={round} onComplete={(points, message) => { setScore((current) => current + points); setFeedback(message); }} />}
          {selected && !isClassGame(selected) && ["runner", "jet"].includes(selected.kind) ? <div className="rounded-2xl border border-border bg-gradient-to-b from-sky-950 to-indigo-950 p-4 text-white">
            <div className="mb-3 flex items-center justify-between text-xs font-bold"><span>{selected.kind === "jet" ? "✈️ SKY FLIGHT" : "🏃 CITY RUN"}</span><span>Step {Math.min(tapCount + 1, 12)}/12</span></div>
            <ArcadeWorld3D mode={selected.kind === "jet" ? "jet" : "runner"} lane={lane} step={tapCount} title={selected.title} />
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-slate-900/80 p-2 text-center text-[10px] font-semibold text-cyan-100"><span>🏘️ 3D City</span><span>🌳 Scenic Area</span><span>{selected.kind === "jet" ? "✈️ Jet Model" : "🏃 Player Model"}</span></div>
            <p className="my-3 text-center text-xs text-sky-100">বাধার লেন এড়িয়ে বাম, মাঝ বা ডান লেন বেছে নাও।</p>
            <div className="grid grid-cols-3 gap-2">{LANES.map((laneIndex) => <Button key={laneIndex} disabled={gameOver} variant="secondary" onClick={() => arcadeStep(laneIndex)}>{["← Left", "↑ Center", "Right →"][laneIndex]}</Button>)}</div>
            {gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}
          </div> : selected && !isClassGame(selected) && selected.kind === "duel" ? <div className="rounded-2xl border border-border bg-gradient-to-br from-indigo-950 to-slate-900 p-4 text-white">
            <div className="mb-3 text-center text-sm font-black">🤖 ARCADE LASER-TAG DUEL</div><ArcadeWorld3D mode="duel" lane={lane} step={tapCount} title={selected.title} /><p className="mb-3 text-center text-xs text-slate-200">নন-গ্রাফিক, কাল্পনিক টাইমিং গেম—সঠিক সময়ে Dodge, Block বা Wait বেছে নাও।</p><div className="grid grid-cols-3 gap-2">{["Dodge", "Block", "Wait"].map((move) => <Button key={move} variant="secondary" disabled={gameOver} onClick={() => playDuelMove(move)}>{move}</Button>)}</div>{duelMove && <p className="mt-2 text-center text-xs">তোমার চাল: {duelMove}</p>}{gameOver && <Button className="mt-3 w-full" onClick={resetArcade}><RotateCcw className="mr-2 h-4 w-4" /> Play Again</Button>}</div> : <div className="rounded-2xl border border-border bg-muted/40 p-4">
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
