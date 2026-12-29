import { FUN_GAME_CATALOG, type GameItem } from "@/data/funGamesCatalog";

export type GameWorldProfile = {
  gameId: number;
  title: string;
  world: string;
  city: string;
  district: string;
  biome: string;
  hero: string;
  heroRole: string;
  companion: string;
  gameplay: string;
  signatureAbility: string;
  objective: string;
  equipment: string[];
  collectibles: string[];
  hazards: string[];
  missionArc: string[];
  stageNames: string[];
  progression: string;
  gameMode: string;
  controls: string;
  camera: "third-person" | "top-down" | "side-scroller" | "first-person" | "isometric";
  visualStyle: string;
  soundscape: string;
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
  jet: ["flight steering through rings and weather gates", "flight-path planning with altitude and energy management", "precision navigation through moving checkpoints"],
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
const DISTRICTS = ["Old Town", "Skyline Ward", "River Quarter", "Garden Heights", "Market Loop", "Crystal Bay", "North Station", "Sunset Terrace", "Cloud Harbor", "Discovery Park"];
const COMPANIONS = ["Pico the guide drone", "Luma the map sprite", "Tavi the helper fox", "Orbit the mini rover", "Miko the talking compass", "Ari the light sprite"];
const ROLES = ["Explorer", "Puzzle specialist", "Route captain", "Researcher", "Builder", "Navigator", "Champion", "Story keeper"];
const ABILITIES = ["Clue Vision", "Route Preview", "Focus Burst", "Pattern Scan", "Glide Boost", "Echo Recall", "Quick Build", "Map Pulse"];
const EQUIPMENT = ["Holo-map", "Signal beacon", "Portable scanner", "Energy compass", "Repair kit", "Discovery journal", "Glider pack", "Light shield"];
const COLLECTIBLES = ["Star tokens", "Memory gems", "Map fragments", "Knowledge badges", "Crystal keys", "Bonus stamps", "Sky ribbons", "Golden leaves"];
const HAZARDS = ["moving gates", "foggy turns", "timed bridges", "shifting tiles", "wind corridors", "echo puzzles", "closing pathways", "signal switches"];
const STAGE_PREFIX = ["First Steps", "Hidden Route", "Skill Workshop", "The Great Crossing", "Mastery Trial", "Secret District", "Final Discovery", "Bonus Horizon", "Champion's Return", "New Frontier", "Starlight Challenge", "Legend Route"];

function pick<T>(items: T[], seed: number): T { return items[((seed * 7 + Math.floor(seed / 3)) % items.length + items.length) % items.length]; }
function colorFromSeed(seed: number): string { const value = (Math.imul(seed, 2654435761) >>> 0) & 0xffffff; return `#${value.toString(16).padStart(6, "0")}`; }
function identitySlug(value: string): string { return value.normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase(); }

export const GAME_WORLD_PROFILES: GameWorldProfile[] = FUN_GAME_CATALOG.map((game) => {
  const id = game.id;
  const index = id - 1;
  const worldBase = pick(WORLD_BY_KIND[game.kind], id);
  const slug = identitySlug(game.title) || `game-${id}`;
  const city = `${game.title} City`;
  const district = `${pick(DISTRICTS, id + 3)} · Zone ${String(id).padStart(2, "0")}`;
  const heroBase = pick(HERO_BY_KIND[game.kind], id + 2);
  const levelCount = 6 + (id % 7);
  const stageNames = Array.from({ length: levelCount }, (_, stage) => `${STAGE_PREFIX[(id + stage * 3) % STAGE_PREFIX.length]} ${String(stage + 1).padStart(2, "0")}`);
  const mechanic = pick(MECHANIC_BY_KIND[game.kind], id + 4);
  const palette: [string, string, string] = [colorFromSeed(id * 17 + 11), colorFromSeed(id * 31 + 29), colorFromSeed(id * 47 + 53)];
  const equipment = [pick(EQUIPMENT, id), pick(EQUIPMENT, id + 5), pick(EQUIPMENT, id + 9)];
  const collectibles = [pick(COLLECTIBLES, id), pick(COLLECTIBLES, id + 4)];
  const hazards = [pick(HAZARDS, id + 1), pick(HAZARDS, id + 6)];
  const missionArc = [
    `Explore ${district} and learn the controls`,
    `Complete the ${game.kind} signature challenge`,
    `Collect ${collectibles[0]} and unlock the next route`,
    `Master ${mechanic}`,
    `Reach the ${city} landmark and finish the chapter`,
  ];
  return {
    gameId: id,
    title: game.title,
    world: `${game.title} · ${worldBase} Universe`,
    city,
    district,
    biome: `${worldBase} biome · climate zone ${(id % 9) + 1}`,
    hero: `${heroBase} · ${game.title} Hero`,
    heroRole: pick(ROLES, id + 1),
    companion: `${pick(COMPANIONS, id + 2)} · ${game.title} Companion`,
    gameplay: `${mechanic}; ${game.title}-specific rule: ${game.description} Checkpoints, score targets and unlock progression are tracked for this game ID.`,
    signatureAbility: `${pick(ABILITIES, id + 7)} · ${game.title}`,
    objective: `Complete the ${game.title} campaign, discover ${city}, and earn its mastery badge.`,
    equipment,
    collectibles,
    hazards,
    missionArc,
    stageNames: stageNames.map((stage) => `${stage} · ${slug}`),
    progression: `A ${levelCount}-stage campaign with a tutorial, skill trials, world chapters, mastery challenge and bonus route.`,
    gameMode: pick(["Solo Story", "Time Trial", "Exploration", "Puzzle Expedition", "Score Attack"], id + 4),
    controls: game.kind === "runner" ? "Three-lane touch / arrow controls" : game.kind === "jet" ? "Steer, rise and descend; keyboard or touch" : game.kind === "duel" ? "Choose a defensive timing response" : "Tap, select, drag or type according to the challenge",
    camera: CAMERAS[(index * 3 + Math.floor(index / 7)) % CAMERAS.length],
    visualStyle: VISUALS[(index * 3 + Math.floor(index / 5)) % VISUALS.length],
    soundscape: pick(["Ambient city pulse and soft synth", "Forest ambience and discovery chimes", "Ocean currents and crystal tones", "Orchestral adventure and map cues", "Clean UI percussion and learning cues"], id + 6),
    palette,
    levelCount,
    engine: ["runner", "jet", "duel", "collect", "creative"].includes(game.kind) ? "three-dimensional" : game.kind === "movement" ? "interactive-learning" : "canvas-arcade",
  };
});

export const getGameWorldProfile = (id: number) => GAME_WORLD_PROFILES.find((profile) => profile.gameId === id);
