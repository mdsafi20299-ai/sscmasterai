export type GameCategory = "Fun Game" | "Educational Game" | "Others Game";
export type GameKind = "word" | "math" | "quiz" | "memory" | "runner" | "jet" | "duel" | "collect" | "puzzle" | "creative" | "reaction" | "typing" | "geography" | "movement";
export type GameItem = { id: number; title: string; category: GameCategory; kind: GameKind; description: string; emoji: string };

export const FUN_GAME_CATALOG: GameItem[] = [
  { id: 1, title: "STREET FIGHTER · Arena", category: "Fun Game", kind: "duel", description: "A non-graphic competitive arena game built around timing, blocking and dodging.", emoji: "🥊" },
  { id: 2, title: "AIR COMBAT · Flight School", category: "Fun Game", kind: "jet", description: "Pilot a training jet through scenic flight routes, checkpoints and weather gates.", emoji: "✈️" },
  { id: 3, title: "URBAN RIDER · Motorcycle Racing", category: "Fun Game", kind: "runner", description: "Ride a motorcycle through a cinematic night city circuit and navigate traffic safely.", emoji: "🏍️" },
  { id: 4, title: "CITY GRAND PRIX · Car Racing", category: "Fun Game", kind: "runner", description: "Race a sports car through a detailed city route, checkpoints and changing traffic.", emoji: "🏎️" },
  { id: 5, title: "THE LEARNING TRAIL · Adventure", category: "Educational Game", kind: "quiz", description: "Explore a 3D learning world and solve Science, Math, English and Bangladesh knowledge challenges.", emoji: "🎓" },
];

export const GAME_CATEGORIES: GameCategory[] = ["Fun Game", "Educational Game"];
export const CORE_GAME_COUNT = 5;
