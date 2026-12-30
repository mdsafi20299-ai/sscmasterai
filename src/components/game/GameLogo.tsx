import type { CSSProperties } from "react";
import {
  Activity, Award, BookOpen, Brain, Calculator, CarFront, Compass, Crown,
  Gamepad2, Gem, Globe, Keyboard, Leaf, Lightbulb, Map, Mountain, Music2, Bike, Plane, Swords, GraduationCap,
  Puzzle, Rocket, Shield, Sparkles, Star, Target, Telescope, Timer, Trophy, Zap,
  type LucideIcon,
} from "lucide-react";
import type { GameItem } from "@/data/funGamesCatalog";
import type { ClassEducationalGame } from "@/data/classEducationalGames";

const LOGO_PALETTES = [
  ["#082f49", "#22d3ee", "#fbbf24"], ["#312e81", "#a78bfa", "#f9a8d4"],
  ["#14532d", "#4ade80", "#fde68a"], ["#7c2d12", "#fb923c", "#67e8f9"],
  ["#4a044e", "#e879f9", "#fef08a"], ["#164e63", "#38bdf8", "#fda4af"],
  ["#3f1d2e", "#fb7185", "#c4b5fd"], ["#1e293b", "#94a3b8", "#facc15"],
  ["#064e3b", "#2dd4bf", "#fdba74"], ["#1e1b4b", "#818cf8", "#86efac"],
  ["#3b0764", "#c084fc", "#f0abfc"], ["#431407", "#f97316", "#fde047"],
  ["#172554", "#60a5fa", "#a5f3fc"], ["#052e16", "#86efac", "#fef9c3"],
  ["#500724", "#f472b6", "#fda4af"], ["#292524", "#d6d3d1", "#fbbf24"],
  ["#083344", "#06b6d4", "#67e8f9"], ["#365314", "#a3e635", "#bef264"],
  ["#581c87", "#d8b4fe", "#f5d0fe"], ["#111827", "#64748b", "#e2e8f0"],
];

const LOGO_ICONS: LucideIcon[] = [
  Gamepad2, BookOpen, Calculator, Rocket, Brain, Compass, Trophy, Puzzle,
  Target, Globe, Mountain, Leaf, Keyboard, Music2, Shield, Gem, Star,
  Lightbulb, Timer, Map, Activity, Award, Crown, Sparkles, CarFront, Zap,
];

type LogoGame = Pick<GameItem, "id" | "title" | "emoji"> | Pick<ClassEducationalGame, "id" | "title" | "emoji">;

export function GameLogo({ game, size = "md" }: { game: LogoGame; size?: "sm" | "md" | "lg" }) {
  const numericId = typeof game.id === "number" ? game.id : game.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const premiumPalettes = [
    ["#240b20", "#fb7185", "#38bdf8"],
    ["#061a36", "#38bdf8", "#e0f2fe"],
    ["#071b2b", "#22d3ee", "#f97316"],
    ["#220b13", "#fb3b4b", "#f8fafc"],
    ["#1d1245", "#fbbf24", "#67e8f9"],
  ];
  const premiumIcons: LucideIcon[] = [Swords, Plane, Bike, CarFront, GraduationCap];
  const palette = numericId >= 1 && numericId <= 5
    ? premiumPalettes[numericId - 1]
    : LOGO_PALETTES[(numericId * 7 + Math.floor(numericId / 3)) % LOGO_PALETTES.length];
  const Icon = numericId >= 1 && numericId <= 5
    ? premiumIcons[numericId - 1]
    : LOGO_ICONS[(numericId * 11 + Math.floor(numericId / 5)) % LOGO_ICONS.length];
  const initials = game.title.split(/[^A-Za-z0-9\u0980-\u09FF]+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const dimension = size === "sm" ? "h-12 w-12 rounded-xl" : size === "lg" ? "h-24 w-24 rounded-2xl" : "h-16 w-16 rounded-lg";
  const style = { "--logo-a": palette[0], "--logo-b": palette[1], "--logo-c": palette[2], "--logo-tilt": `${(numericId * 17) % 36 - 18}deg` } as CSSProperties;

  return <div aria-label={`${game.title} game logo`} role="img" title={game.title} style={style} className={`relative isolate grid shrink-0 place-items-center overflow-hidden border border-white/25 bg-[linear-gradient(145deg,var(--logo-a),#020617_92%)] shadow-[0_8px_24px_rgba(2,8,23,.38)] ${dimension}`}>
    <span className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(circle at 28% 18%, var(--logo-b), transparent 58%)" }} />
    <span className="pointer-events-none absolute -right-3 -top-3 h-10 w-10 rotate-[var(--logo-tilt)] rounded-full border border-white/25" />
    <span className="pointer-events-none absolute -bottom-4 -left-4 h-12 w-12 rounded-full border border-white/15" />
    <span className="relative grid place-items-center">
      <Icon className={`${size === "lg" ? "h-12 w-12" : size === "sm" ? "h-6 w-6" : "h-8 w-8"} text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.65)]`} strokeWidth={1.9} />
      <span className="absolute -bottom-3 -right-4 text-[11px] drop-shadow">{game.emoji}</span>
    </span>
    <span className="absolute bottom-1 left-1 rounded bg-black/45 px-1 py-0.5 text-[7px] font-black tracking-wider text-white/90">{initials || String(numericId).padStart(2, "0")}</span>
    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--logo-c)] shadow-[0_0_8px_var(--logo-c)]" />
  </div>;
}
