import { FUN_GAME_CATALOG, type GameItem } from "@/data/funGamesCatalog";

export type GameWorldProfile = {
  gameId: number;
  title: string;
  world: string;
  biome: string;
  hero: string;
  gameplay: string;
  progression: string;
  camera: "third-person" | "top-down" | "side-scroller" | "first-person" | "isometric";
  visualStyle: string;
  palette: [string, string, string];
  levelCount: number;
  engine: "three-dimensional" | "canvas-arcade" | "interactive-learning";
};

const WORLD_BY_KIND: Record<GameItem["kind"], string[]> = {
  word: ["Inkwood Library", "Alphabet Skyway", "Storybook Atelier", "Lexicon Lighthouse"],
  math: ["Numberfall City", "Fraction Food Court", "Algebra Observatory", "Geometry Canyon"],
  quiz: ["Curiosity Campus", "Science Discovery Dome", "Knowledge Expedition", "Learning Galaxy"],
  memory: ["Memory Garden", "Echo Museum", "Pattern Conservatory", "Mind Palace"],
  runner: ["Metro Neon District", "Emerald Jungle Trail", "Coral Reef Passage", "Glacier Ridge Circuit"],
  jet: ["Cloudline Archipelago", "Orbit Frontier", "Aurora Flight Corridor", "Skyport Delta"],
  duel: ["Prism Arena", "Clockwork Colosseum", "Holo Shield Stadium", "Crystal Ring"],
  collect: ["Treasureleaf Island", "Moonstone Caverns", "Sunken Pearl Bay", "Golden Orchard"],
  puzzle: ["Labyrinth Quarter", "Puzzleworks Citadel", "Tessellation Gardens", "Clocktower District"],
  creative: ["Maker Valley", "Little City Studio", "Dream Habitat", "Colorcraft Island"],
  reaction: ["Pulsewave Stadium", "Rhythm Boulevard", "Comet Carnival", "Spark Circuit"],
  typing: ["Keyboard Speedway", "Letterlight Terminal", "Typecraft Station", "Syntax Sprint"],
  geography: ["Atlas Frontier", "River Delta Explorer", "World Landmark Trail", "Mapmaker's Port"],
  movement: ["Breathe & Bloom Park", "Gentle Motion Garden", "Stretch Station", "Balance Bay"],
};

const HERO_BY_KIND: Record<GameItem["kind"], string[]> = {
  word: ["Nori the Wordsmith", "Pip the Letter Fox", "Mina the Story Maker"],
  math: ["Tiko the Number Pilot", "Ada the Fraction Chef", "Rex the Equation Ranger"],
  quiz: ["Nova the Curious", "Dr. Lumen", "Kori the Knowledge Keeper"],
  memory: ["Mimo the Memory Keeper", "Echo the Owl", "Lumi the Pattern Sprite"],
  runner: ["Rafi the Trailblazer", "Zia the Metro Scout", "Kai the Reef Runner"],
  jet: ["Captain Aster", "Pilot Nila", "Orion Skyward"],
  duel: ["Bolt the Arena Guardian", "Mira the Shield Keeper", "Atlas the Challenger"],
  collect: ["Poco the Treasure Seeker", "Tara the Island Guide", "Moss the Gem Finder"],
  puzzle: ["Iris the Riddle Solver", "Quill the Maze Keeper", "Tess the Tinker"],
  creative: ["Milo the World Builder", "Sana the Studio Maker", "Pip the Habitat Designer"],
  reaction: ["Zip the Quickstep", "Rumi the Rhythm Star", "Flash the Reflex Fox"],
  typing: ["Byte the Typist", "Keyla the Keyboard Pilot", "Dash the Syntax Sprinter"],
  geography: ["Atlas the Explorer", "Nila the Mapmaker", "Rio the River Guide"],
  movement: ["Bree the Balance Buddy", "Moss the Motion Guide", "Sunny the Stretch Star"],
};

const MECHANIC_BY_KIND: Record<GameItem["kind"], string[]> = {
  word: ["drag-and-order sentence construction with hint tokens", "letter discovery with a limited clue meter", "branching story choices and vocabulary unlocks"],
  math: ["interactive object manipulation with step validation", "timed calculation rounds and combo scoring", "spatial equation puzzles with progressive complexity"],
  quiz: ["scenario-based choices with feedback and knowledge map", "exploration checkpoints that unlock question gates", "multi-stage challenge with adaptive question difficulty"],
  memory: ["paired discovery with a growing sequence", "sound-and-visual recall with streak multipliers", "spatial recall board with limited reveals"],
  runner: ["three-lane navigation, jump timing and collectible routes", "momentum steering with branching paths and checkpoints", "obstacle rhythm, route selection and safe landing windows"],
  jet: ["three-dimensional flight steering through rings and weather gates", "flight-path planning with altitude and energy management", "precision navigation through moving checkpoints"],
  duel: ["turn-based timing, guard and dodge decisions", "non-graphic shield-and-counter rhythm rounds", "read-the-signal arena challenge with stamina scoring"],
  collect: ["free exploration with hidden-object clues", "resource collection and route-planning objectives", "multi-zone treasure hunt with environmental puzzles"],
  puzzle: ["physics-inspired placement and spatial reasoning", "multi-step logic board with optional hints", "procedural maze and clue-chain solving"],
  creative: ["sandbox placement, palette tools and saveable builds", "resource-balanced design simulation", "open-ended creation with guided objectives"],
  reaction: ["pattern recognition and precision tap windows", "rhythm timing with escalating beat patterns", "reflex lanes with visual cue prediction"],
  typing: ["accuracy-first typing races and word streaks", "key-location missions with progressive layouts", "timed transcription with error feedback"],
  geography: ["map pin placement and landmark discovery", "region exploration with clue-based navigation", "interactive atlas missions and map-reading tasks"],
  movement: ["short guided movement prompts with rest breaks", "gentle coordination and balance mini-challenges", "wellbeing quest with optional pace and pause controls"],
};

const CAMERAS: GameWorldProfile["camera"][] = ["third-person", "top-down", "side-scroller", "first-person", "isometric"];
const VISUALS = ["cinematic stylized realism", "bright handcrafted 3D", "neon sci-fi illustration", "storybook 3D diorama", "clean educational simulation"];
const PALETTES: [string, string, string][] = [
  ["#071a2d", "#22d3ee", "#fbbf24"], ["#172554", "#a78bfa", "#34d399"],
  ["#052e2b", "#2dd4bf", "#fb923c"], ["#3b0764", "#e879f9", "#facc15"],
  ["#1c1917", "#fb923c", "#67e8f9"], ["#082f49", "#38bdf8", "#f472b6"],
  ["#312e81", "#818cf8", "#fda4af"], ["#14532d", "#86efac", "#fcd34d"],
  ["#3f1d2e", "#fb7185", "#93c5fd"], ["#164e63", "#67e8f9", "#c4b5fd"],
];

function pick<T>(items: T[], seed: number): T { return items[(seed * 7 + Math.floor(seed / 3)) % items.length]; }

export const GAME_WORLD_PROFILES: GameWorldProfile[] = FUN_GAME_CATALOG.slice(0, 100).map((game) => {
  const id = game.id;
  const index = id - 1;
  const camera = CAMERAS[(index * 3 + Math.floor(index / 7)) % CAMERAS.length];
  const palette = PALETTES[(index * 7 + Math.floor(index / 4)) % PALETTES.length];
  const kindWorlds = WORLD_BY_KIND[game.kind];
  const kindHeroes = HERO_BY_KIND[game.kind];
  const kindMechanics = MECHANIC_BY_KIND[game.kind];
  const world = pick(kindWorlds, id);
  const hero = pick(kindHeroes, id + 2);
  const mechanic = pick(kindMechanics, id + 4);
  return {
    gameId: id,
    title: game.title,
    world: `${world} · Sector ${String(id).padStart(2, "0")}`,
    biome: `${world} Biome ${id}`,
    hero: `${hero} · Unit ${String(id).padStart(2, "0")}`,
    gameplay: `${mechanic}; signature rule-set ${id}: unique checkpoint order, scoring curve and unlock condition.`,
    progression: `Game-specific ${6 + (id % 7)}-stage campaign: tutorial, skill trials, world chapters, mastery challenge and unlockable bonus route.`,
    camera,
    visualStyle: VISUALS[(index * 3 + Math.floor(index / 5)) % VISUALS.length],
    palette,
    levelCount: 6 + (id % 7),
    engine: ["runner", "jet", "duel", "collect", "creative"].includes(game.kind) ? "three-dimensional" : game.kind === "movement" ? "interactive-learning" : "canvas-arcade",
  };
});

export const getGameWorldProfile = (id: number) => GAME_WORLD_PROFILES.find((profile) => profile.gameId === id);
