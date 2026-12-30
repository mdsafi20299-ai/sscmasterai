export type GameCategory = "Fun Game" | "Educational Game" | "Others Game";
export type GameKind = "word" | "math" | "quiz" | "memory" | "runner" | "jet" | "duel" | "collect" | "puzzle" | "creative" | "reaction" | "typing" | "geography" | "movement";
export type GameItem = { id: number; title: string; category: GameCategory; kind: GameKind; description: string; emoji: string };

export const FUN_GAME_CATALOG: GameItem[] = [
  { id: 1, title: "NEON CLASH · 3D Fighting Arena", category: "Fun Game", kind: "duel", description: "একটি কাল্পনিক sci-fi arena-তে timing, guard ও dodge challenge খেলো।", emoji: "🥊" },
  { id: 2, title: "SKYFORGE · Fighter Jet 3D", category: "Fun Game", kind: "jet", description: "Futuristic আকাশপথে jet steer করে checkpoint ও flight challenge সম্পন্ন করো।", emoji: "✈️" },
  { id: 3, title: "NIGHTRIDE GP · Bike Racing 3D", category: "Fun Game", kind: "runner", description: "রাতের neon city circuit-এ বাইক চালিয়ে lane ও traffic challenge পার করো।", emoji: "🏍️" },
  { id: 4, title: "APEX CITY RACING · Car 3D", category: "Fun Game", kind: "runner", description: "Cinematic city highway-এ supercar নিয়ে traffic ও checkpoint challenge সম্পন্ন করো।", emoji: "🏎️" },
  { id: 5, title: "QUEST OF KNOWLEDGE · 3D Learning", category: "Educational Game", kind: "quiz", description: "3D learning world ঘুরে Science, Math, English ও Bangladesh knowledge challenge সমাধান করো।", emoji: "🎓" },
];

export const GAME_CATEGORIES: GameCategory[] = ["Fun Game", "Educational Game", "Others Game"];
export const CORE_GAME_COUNT = 5;
