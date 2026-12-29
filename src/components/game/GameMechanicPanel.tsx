import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { GameItem } from "@/data/funGamesCatalog";

type Props = {
  game: GameItem;
  round: number;
  onComplete: (points: number, message: string) => void;
};

const WORD_SETS = [
  ["LEARN", "THINK", "GROW"],
  ["READ", "BUILD", "SHARE"],
  ["PLAN", "CREATE", "PLAY"],
  ["NOTICE", "SOLVE", "DISCOVER"],
];
const SYMBOLS = ["◆", "●", "▲", "✦", "⬟", "★"];
const COLORS = ["#22d3ee", "#a78bfa", "#34d399", "#fb923c", "#f472b6", "#facc15"];
const CAPITALS = [
  { prompt: "Bangladesh", answer: "Dhaka", choices: ["Dhaka", "Chattogram", "Rajshahi"] },
  { prompt: "Japan", answer: "Tokyo", choices: ["Osaka", "Tokyo", "Kyoto"] },
  { prompt: "Nepal", answer: "Kathmandu", choices: ["Pokhara", "Kathmandu", "Lalitpur"] },
  { prompt: "France", answer: "Paris", choices: ["Lyon", "Paris", "Nice"] },
];

function PanelShell({ title, instruction, children }: { title: string; instruction: string; children: ReactNode }) {
  return <section className="mb-4 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-4 text-white shadow-lg">
    <div className="mb-3 flex items-center justify-between gap-2"><div><p className="text-[9px] font-black tracking-[.2em] text-cyan-300">SIGNATURE GAMEPLAY</p><h3 className="mt-1 text-sm font-black">{title}</h3></div><span className="rounded-full border border-cyan-200/20 bg-cyan-300/10 px-2 py-1 text-[9px] font-bold text-cyan-100">LIVE MODE</span></div>
    <p className="mb-3 text-xs leading-relaxed text-white/65">{instruction}</p>{children}
  </section>;
}

export default function GameMechanicPanel({ game, round, onComplete }: Props) {
  const seed = game.id + round;
  const [done, setDone] = useState(false);
  const [sequence, setSequence] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [selected, setSelected] = useState("");
  const [step, setStep] = useState(0);
  const [palette, setPalette] = useState(COLORS[(seed * 3) % COLORS.length]);
  const complete = (message: string, points = 20) => { if (done) return; setDone(true); onComplete(points, message); };
  const words = WORD_SETS[seed % WORD_SETS.length];
  const wordOptions = [...words].reverse();
  const math = useMemo(() => ({ a: 4 + seed % 8, b: 2 + (seed * 3) % 7 }), [seed]);
  const capital = CAPITALS[seed % CAPITALS.length];
  const memory = useMemo(() => Array.from({ length: 4 }, (_, i) => SYMBOLS[(seed + i * 2) % SYMBOLS.length]), [seed]);
  const target = memory[2];
  const memoryChoices = [target, ...SYMBOLS.filter((symbol) => symbol !== target)].slice(0, 3);

  if (game.kind === "word") return <PanelShell title="Word Forge" instruction="শব্দগুলো সঠিক ক্রমে সাজিয়ে একটি learning sequence তৈরি করো।"><div className="flex flex-wrap gap-2">{wordOptions.map((word) => <button key={word} disabled={done || sequence.includes(word)} onClick={() => { const next = [...sequence, word]; setSequence(next); if (next.length === words.length) { if (next.every((word, index) => word === words[index])) complete("Word sequence completed! +20"); else setSequence([]); } }} className="rounded-xl border border-cyan-200/20 bg-white/10 px-4 py-3 text-sm font-black disabled:opacity-40">{word}</button>)}</div><p className="mt-2 text-[10px] text-cyan-100/70">Sequence: {sequence.join(" → ") || "Start selecting"}</p></PanelShell>;

  if (game.kind === "math") return <PanelShell title="Number Reactor" instruction="সমীকরণটি মাথায় সমাধান করে সঠিক ফল নির্বাচন করো।"><p className="mb-3 text-center text-2xl font-black">{math.a} × {math.b} = ?</p><div className="grid grid-cols-3 gap-2">{[math.a * math.b, math.a * math.b + 2, math.a * math.b - 3].sort((a, b) => (a + seed) % 3 - (b + seed) % 3).map((value) => <button key={value} disabled={done} onClick={() => value === math.a * math.b ? complete("Calculation cleared! +20") : setSelected(String(value))} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-lg font-black disabled:opacity-50">{value}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">Try another result.</p>}</PanelShell>;

  if (game.kind === "memory") return <PanelShell title="Echo Memory Grid" instruction="চিহ্নের সারি দেখো, তারপর তৃতীয় চিহ্নটি বেছে নাও।"><div className="mb-3 flex justify-center gap-3 rounded-xl bg-black/20 p-4 text-3xl">{memory.map((symbol, i) => <span key={i}>{symbol}</span>)}</div><div className="grid grid-cols-3 gap-2">{memoryChoices.map((symbol) => <button key={symbol} disabled={done} onClick={() => symbol === target ? complete("Memory pattern matched! +20") : setSelected(symbol)} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-2xl disabled:opacity-50">{symbol}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">Not quite. Try once more.</p>}</PanelShell>;

  if (game.kind === "collect") return <PanelShell title="Treasure Route" instruction="তিনটি exploration route-এর একটি বেছে নাও। প্রতিটি রাউন্ডে treasure-এর অবস্থান বদলায়।"><div className="grid grid-cols-3 gap-2">{["🌿 Forest", "💎 Crystal", "🌊 Coast"].map((route, i) => <button key={route} disabled={done} onClick={() => i === seed % 3 ? complete("Treasure discovered! +20") : setSelected(route)} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-xs font-bold disabled:opacity-50">{route}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">No treasure on that route. Explore another.</p>}</PanelShell>;

  if (game.kind === "puzzle") return <PanelShell title="Shape Logic Lab" instruction="Pattern-এর পরের সঠিক shape বেছে নাও: circle, square, circle, square…"><div className="grid grid-cols-3 gap-2">{[{v:"●",ok:false},{v:"■",ok:true},{v:"▲",ok:false}].map((item) => <button key={item.v} disabled={done} onClick={() => item.ok ? complete("Pattern solved! +20") : setSelected(item.v)} className="rounded-xl border border-cyan-200/20 bg-white/10 p-4 text-3xl disabled:opacity-50">{item.v}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">Pattern not matched. Look at the sequence again.</p>}</PanelShell>;

  if (game.kind === "creative") return <PanelShell title="Creative Studio" instruction="একটি palette বেছে নিয়ে তিনটি shape-এ প্রয়োগ করো।"><div className="mb-3 flex flex-wrap gap-2">{COLORS.map((color) => <button key={color} aria-label={`Choose color ${color}`} onClick={() => setPalette(color)} className="h-8 w-8 rounded-full border-2" style={{ backgroundColor: color, borderColor: palette === color ? "white" : "transparent" }} />)}</div><div className="mb-3 flex justify-center gap-3 rounded-xl bg-black/20 p-4 text-4xl"><span style={{ color: palette }}>●</span><span style={{ color: palette }}>◆</span><span style={{ color: palette }}>▲</span></div><button disabled={done} onClick={() => complete("Your design saved to the studio! +20")} className="w-full rounded-xl bg-cyan-300 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-50">Save Creation</button></PanelShell>;

  if (game.kind === "reaction") return <PanelShell title="Pulse Reaction" instruction="Signal-এর সঙ্গে মিলে যাওয়া icon-টি যত দ্রুত সম্ভব নির্বাচন করো।"><div className="mb-3 rounded-xl bg-black/20 p-4 text-center text-3xl">{["⚡", "✦", "●"][seed % 3]}</div><div className="grid grid-cols-3 gap-2">{["⚡", "✦", "●"].map((symbol) => <button key={symbol} disabled={done} onClick={() => symbol === ["⚡", "✦", "●"][seed % 3] ? complete("Signal matched! +20") : setSelected(symbol)} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-2xl disabled:opacity-50">{symbol}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">Signal mismatch. Try again.</p>}</PanelShell>;

  if (game.kind === "typing") return <PanelShell title="Typecraft Sprint" instruction="নিচের phrase-টি হুবহু টাইপ করো।"><p className="mb-2 rounded-xl bg-black/20 p-3 text-center font-mono text-sm font-black tracking-wider">SSC MASTER AI · BUILD THE FUTURE</p><input value={typed} disabled={done} onChange={(event) => setTyped(event.target.value)} placeholder="Type the phrase here…" className="h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none focus:border-cyan-300" /><button disabled={done || typed.trim() !== "SSC MASTER AI · BUILD THE FUTURE"} onClick={() => complete("Typing mission completed! +20")} className="mt-2 w-full rounded-xl bg-cyan-300 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-40">Verify typing</button></PanelShell>;

  if (game.kind === "geography") return <PanelShell title="Atlas Navigator" instruction={`Find the capital city of ${capital.prompt}.`}><div className="grid grid-cols-3 gap-2">{capital.choices.map((city) => <button key={city} disabled={done} onClick={() => city === capital.answer ? complete("Atlas checkpoint reached! +20") : setSelected(city)} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-xs font-bold disabled:opacity-50">{city}</button>)}</div>{selected && !done && <p className="mt-2 text-xs text-amber-200">Wrong location. Check the atlas again.</p>}</PanelShell>;

  if (game.kind === "movement") return <PanelShell title="Balance & Motion Break" instruction="একটি gentle movement sequence সম্পন্ন করো। নিজের আরামদায়ক গতি বেছে নাও, প্রয়োজনে বিরতি নাও।"><div className="mb-3 grid grid-cols-3 gap-2 text-center text-xs"><span className="rounded-xl bg-white/10 p-3">🌬️ Breathe</span><span className="rounded-xl bg-white/10 p-3">🙆 Stretch</span><span className="rounded-xl bg-white/10 p-3">💧 Pause</span></div><button disabled={done} onClick={() => complete("Wellbeing break completed! +20")} className="w-full rounded-xl bg-emerald-300 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-50">Finish at my own pace</button></PanelShell>;

  if (game.kind === "quiz") return <PanelShell title="Knowledge Gate" instruction="প্রশ্নের উত্তর দিয়ে পরবর্তী world checkpoint unlock করো।"><p className="text-xs text-white/80">Use the knowledge challenge below to unlock your next stage.</p><div className="mt-2 flex items-center gap-2"><span className="rounded-full bg-cyan-300/10 px-2 py-1 text-[10px] text-cyan-100">Checkpoint {round}</span><span className="text-[10px] text-white/50">Correct answers earn learning points.</span></div></PanelShell>;

  return <PanelShell title="Explorer Mode" instruction="Choose a route, inspect the world and collect the discovery badge."><div className="grid grid-cols-2 gap-2">{["Explore", "Inspect", "Collect", "Return"].map((action) => <button key={action} disabled={done} onClick={() => { const next = step + 1; setStep(next); if (next >= 3) complete("Exploration objective complete! +20"); }} className="rounded-xl border border-cyan-200/20 bg-white/10 p-3 text-sm font-bold disabled:opacity-50">{action}</button>)}</div><p className="mt-2 text-[10px] text-white/60">Discovery actions: {step}/3</p></PanelShell>;
}
