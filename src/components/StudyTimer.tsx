import { useEffect, useState } from "react";
import { addCoins } from "@/lib/coins";

const GOAL = "ssc_study_goal_min";
const DONE = "ssc_study_done";

/** Daily study countdown shown under the home header. Goal set in minutes. */
const StudyTimer = () => {
  const today = new Date().toDateString();
  const [goal, setGoal] = useState(() => Number(localStorage.getItem(GOAL) || 0));
  const [done, setDone] = useState(() => {
    const d = JSON.parse(localStorage.getItem(DONE) || "{}");
    return d.day === today ? d.sec : 0;
  });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setDone((s: number) => {
      const n = s + 1;
      localStorage.setItem(DONE, JSON.stringify({ day: today, sec: n }));
      if (n % 3600 === 0) addCoins(50, "Study Session (১ ঘন্টা)");
      return n;
    }), 1000);
    return () => clearInterval(id);
  }, [running, today]);

  if (!goal) {
    return (
      <div className="flex items-center gap-2 bg-primary-foreground/15 rounded-xl px-3 py-2 text-primary-foreground text-xs">
        <span>⏱️ দৈনিক পড়ার সময়:</span>
        {[30, 60, 120, 180].map((m) => (
          <button key={m} onClick={() => { localStorage.setItem(GOAL, String(m)); setGoal(m); }} className="px-2 py-0.5 rounded-md bg-primary-foreground/20 font-bold">{m}m</button>
        ))}
      </div>
    );
  }
  const left = Math.max(0, goal * 60 - done);
  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div className="flex items-center gap-2 bg-primary-foreground/15 rounded-xl px-3 py-2 text-primary-foreground text-xs">
      <span>⏱️ বাকি</span>
      <span className="font-black tabular-nums text-sm">{fmt(left)}</span>
      <div className="flex-1 h-1.5 rounded-full bg-primary-foreground/20 overflow-hidden">
        <div className="h-full bg-primary-foreground" style={{ width: `${Math.min(100, (done / (goal * 60)) * 100)}%` }} />
      </div>
      <button onClick={() => setRunning(!running)} className="px-2 py-0.5 rounded-md bg-primary-foreground/25 font-bold">{running ? "⏸" : "▶"}</button>
      <button onClick={() => { localStorage.removeItem(GOAL); setGoal(0); setRunning(false); }} className="opacity-70">✕</button>
    </div>
  );
};
export default StudyTimer;
