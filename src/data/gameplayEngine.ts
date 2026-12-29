import { FUN_GAME_CATALOG, type GameItem } from "@/data/funGamesCatalog";

export type GameChallenge = { question: string; choices: string[]; answer: string; explanation?: string };

const banks: Record<string, Array<[string, string[], number, string]>> = {
  word: [
    ["Choose the correctly arranged sentence.", ["The student reads a book.", "Reads student the book a.", "Book a the student reads."], 0, "A clear English sentence usually follows subject–verb–object order."],
    ["Choose the correct spelling.", ["Environment", "Enviroment", "Envirenment"], 0, "Environment is the correct spelling."],
    ["Choose the synonym of 'rapid'.", ["Slow", "Quick", "Quiet"], 1, "Rapid means quick or fast."],
    ["Choose the antonym of 'ancient'.", ["Modern", "Old", "Historic"], 0, "Modern is the opposite of ancient."],
    ["Which word is an adjective?", ["Carefully", "Bright", "Run"], 1, "Bright describes a noun, so it is an adjective."],
  ],
  math: [
    ["What is 15 × 8?", ["110", "120", "125"], 1, "15 × 8 = 120."],
    ["Solve: 144 ÷ 12.", ["10", "11", "12"], 2, "144 ÷ 12 = 12."],
    ["If x + 9 = 21, find x.", ["10", "12", "14"], 1, "Subtract 9 from both sides: x = 12."],
    ["What is 25% of 200?", ["25", "40", "50"], 2, "25% means one quarter; 200 ÷ 4 = 50."],
    ["A triangle's angles total?", ["90°", "180°", "360°"], 1, "The interior angles of a triangle total 180°."],
  ],
  quiz: [
    ["Which gas do plants absorb for photosynthesis?", ["Oxygen", "Carbon dioxide", "Nitrogen"], 1, "Plants use carbon dioxide during photosynthesis."],
    ["Which organ pumps blood around the body?", ["Lungs", "Brain", "Heart"], 2, "The heart pumps blood."],
    ["Which is a renewable energy source?", ["Solar", "Coal", "Petroleum"], 0, "Solar energy is renewable."],
    ["What does HTML mainly define?", ["Web page structure", "Computer voltage", "Image resolution"], 0, "HTML defines the structure of web content."],
    ["Which is the largest ocean?", ["Atlantic", "Indian", "Pacific"], 2, "The Pacific is the largest ocean."],
  ],
  geography: [
    ["What is the capital of Bangladesh?", ["Dhaka", "Khulna", "Sylhet"], 0, "Dhaka is the capital of Bangladesh."],
    ["Which is the longest sea beach in Bangladesh?", ["Kuakata", "Cox's Bazar", "Patenga"], 1, "Cox's Bazar is widely known for its long natural sandy beach."],
    ["Which continent is the Sahara Desert in?", ["Asia", "Africa", "Europe"], 1, "The Sahara is in northern Africa."],
    ["Which river flows through Egypt?", ["Nile", "Amazon", "Danube"], 0, "The Nile flows through Egypt."],
    ["Which is the smallest continent by area?", ["Europe", "Australia", "South America"], 1, "Australia is the smallest continent by area."],
  ],
  puzzle: [
    ["Complete the pattern: 3, 6, 12, 24, ?", ["36", "48", "54"], 1, "Each number doubles, so the next is 48."],
    ["Which shape has exactly five sides?", ["Pentagon", "Hexagon", "Octagon"], 0, "A pentagon has five sides."],
    ["If all bloops are razzies and all razzies are lazzies, bloops are…", ["Lazzies", "Not lazzies", "Unknown"], 0, "The relationship is transitive."],
    ["Which number is missing: 2, 5, 10, 17, ?", ["24", "26", "28"], 1, "The increments are +3, +5, +7, then +9: 26."],
    ["How many degrees are in a right angle?", ["45°", "90°", "180°"], 1, "A right angle is 90 degrees."],
  ],
  memory: [
    ["Remember the sequence: 🔵 ⭐ 🍀 🔶. Which was third?", ["⭐", "🍀", "🔶"], 1, "The third symbol was the clover."],
    ["Which pair are both even numbers?", ["3 and 8", "4 and 10", "5 and 7"], 1, "4 and 10 are both even."],
    ["Which item appeared in the sequence: book, lamp, key?", ["Apple", "Key", "Shoe"], 1, "Key was in the sequence."],
    ["Which letter comes after M?", ["L", "N", "O"], 1, "N follows M in the alphabet."],
    ["Which month comes before September?", ["August", "October", "July"], 0, "August comes before September."],
  ],
  typing: [
    ["Type the phrase exactly: LEARN • PLAY • GROW", ["LEARN • PLAY • GROW", "LEARN PLAY GROW", "PLAY • LEARN • GROW"], 0, "Exact punctuation and order matter."],
    ["Choose the correctly capitalized title.", ["the science lab", "The Science Lab", "THE science lab"], 1, "Title case capitalizes the main words."],
    ["Which punctuation ends a question?", [".", "?", ","], 1, "A question mark ends a direct question."],
    ["Choose the correct contraction.", ["dont", "don't", "do'nt"], 1, "The apostrophe replaces the missing letter."],
    ["Which is the correct plural of 'city'?", ["citys", "cities", "cityes"], 1, "Consonant + y changes to ies."],
  ],
  creative: [
    ["Which palette is easiest to read?", ["High-contrast coordinated colors", "Many clashing colors", "Low-contrast text"], 0, "Clear contrast supports readability."],
    ["What makes a balanced layout?", ["Random spacing", "Consistent alignment", "Overlapping every element"], 1, "Consistent alignment creates visual order."],
    ["Which is a useful first step in a design?", ["Define the goal", "Add random effects", "Hide the content"], 0, "A clear goal guides design decisions."],
    ["Which file is commonly used for a transparent image?", ["PNG", "TXT", "MP3"], 0, "PNG supports transparency."],
    ["What should a game tutorial do?", ["Explain core controls", "Hide all controls", "Skip feedback"], 0, "A tutorial should teach the core interaction."],
  ],
  collect: [
    ["Which item is recyclable paper?", ["Notebook sheet", "Used battery", "Food waste"], 0, "Clean paper can be recycled."],
    ["Which object is a safe virtual collectible?", ["Star token", "Broken glass", "Unknown chemical"], 0, "Collect the star token in this game."],
    ["Which coin total is greater?", ["3 + 4", "2 + 3", "1 + 4"], 0, "3 + 4 = 7, which is the greatest total."],
    ["Which fruit is yellow when ripe?", ["Banana", "Blueberry", "Grape"], 0, "A ripe banana is commonly yellow."],
    ["Which planet is known for its rings?", ["Saturn", "Mercury", "Mars"], 0, "Saturn is famous for its rings."],
  ],
  reaction: [
    ["A green signal appears. What is the game action?", ["Tap the target", "Close the app", "Ignore every signal"], 0, "Follow the target signal."],
    ["Which symbol means pause?", ["Ⅱ", "▶", "●"], 0, "Two vertical bars commonly indicate pause."],
    ["Which direction is opposite to left?", ["Up", "Right", "Down"], 1, "Right is opposite to left."],
    ["What should you do when a round ends?", ["Review the score", "Keep tapping", "Close without saving"], 0, "Reviewing the score helps track progress."],
    ["Which light commonly signals go?", ["Green", "Red", "Blue"], 0, "Green commonly signals go."],
  ],
};

const kindFor = (kind: string) => banks[kind] ? kind : kind === "runner" || kind === "jet" || kind === "duel" ? "reaction" : "puzzle";

export function getGameChallenge(game: GameItem, round: number): GameChallenge {
  const bank = banks[kindFor(game.kind)];
  const seed = Math.abs((game.id * 7 + Math.max(1, round) * 3) % bank.length);
  const [question, choices, answerIndex, explanation] = bank[seed];
  const variants = [
    `Level ${round} · ${question}`,
    `Challenge ${round} · ${question}`,
    `Bonus round · ${question}`,
    `Stage ${round} · ${question}`,
  ];
  return { question: `${game.title}: ${variants[(game.id + round) % variants.length]}`, choices, answer: choices[answerIndex], explanation };
}

export const CORE_GAME_COUNT = FUN_GAME_CATALOG.length;
export const GAME_ART = {
  hub: "https://pikaso.cdnpk.net/private/production/6505588356/render.png?token=exp=1798848000~hmac=da87fa7a9fc5b25e349723d5cb510f9e4833b538abaca7941fa5e5909351ce11",
  preview: "https://pikaso.cdnpk.net/private/production/6505588356/conversions/render-preview.png?token=exp=1798848000~hmac=e028f7b2d40e6dbf6214483e9e5e175476b157981f6c7dc14df0d552b301317e",
};
