import type { CSSProperties } from "react";
import type { GameItem } from "@/data/funGamesCatalog";
import type { ClassEducationalGame } from "@/data/classEducationalGames";

const LOGO_PALETTES = [
  ["#082f49", "#22d3ee", "#fbbf24"], ["#312e81", "#a78bfa", "#f9a8d4"],
  ["#14532d", "#4ade80", "#fde68a"], ["#7c2d12", "#fb923c", "#67e8f9"],
  ["#4a044e", "#e879f9", "#fef08a"], ["#164e63", "#38bdf8", "#fda4af"],
  ["#3f1d2e", "#fb7185", "#c4b5fd"], ["#1e293b", "#94a3b8", "#facc15"],
  ["#064e3b", "#2dd4bf", "#fdba74"], ["#1e1b4b", "#818cf8", "#86efac"],
];

export function GameLogo({ game, size = "md" }: { game: Pick<GameItem, "id" | "title" | "emoji"> | Pick<ClassEducationalGame, "id" | "title" | "emoji">; size?: "sm" | "md" | "lg" }) {
  const numericId = typeof game.id === "number" ? game.id : game.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const palette = LOGO_PALETTES[(numericId * 7 + Math.floor(numericId / 3)) % LOGO_PALETTES.length];
  const initials = game.title.split(/[^A-Za-z0-9\u0980-\u09FF]+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const dimension = size === "sm" ? "h-12 w-12 rounded-xl" : size === "lg" ? "h-24 w-24 rounded-3xl" : "h-16 w-16 rounded-2xl";
  const style = { "--logo-a": palette[0], "--logo-b": palette[1], "--logo-c": palette[2] } as CSSProperties;
  return <div aria-label={`${game.title} game logo`} role="img" style={style} className={`relative isolate grid shrink-0 place-items-center overflow-hidden border border-white/25 bg-[radial-gradient(circle_at_28%_20%,var(--logo-b),transparent_38%),linear-gradient(145deg,var(--logo-a),#020617_78%)] shadow-[0_8px_24px_rgba(2,6,23,.35)] ${dimension}`}>
    <span className="pointer-events-none absolute -right-3 -top-4 h-12 w-12 rounded-full border border-white/20 opacity-70" />
    <span className="pointer-events-none absolute -bottom-5 -left-4 h-12 w-12 rounded-full border-2 border-white/15" />
    <span className="relative -mt-1 text-2xl drop-shadow-[0_3px_5px_rgba(0,0,0,.55)]">{game.emoji}</span>
    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-md border border-white/20 bg-black/50 px-1.5 py-0.5 text-[8px] font-black tracking-widest text-white">{initials || String(numericId).padStart(2, "0")}</span>
    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--logo-c)] shadow-[0_0_8px_var(--logo-c)]" />
  </div>;
}
