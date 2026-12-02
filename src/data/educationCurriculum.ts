import type { SimulationTopic } from "@/data/educationSimulations";

export type CurriculumTopic = {
  id: string;
  group: string;
  subject: string;
  chapter: string;
  topic: string;
  kind: "concept" | "story" | "poem" | "grammar" | "practice";
  simulationId?: SimulationTopic["id"];
};

export const makeCurriculumTopicId = (...parts: string[]) => parts.join("-").normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

const addTopics = (
  group: string,
  subject: string,
  chapter: string,
  topics: Array<{ title: string; kind?: CurriculumTopic["kind"]; simulationId?: SimulationTopic["id"] }>,
): CurriculumTopic[] => topics.map(({ title, kind = "concept", simulationId }) => ({
  id: makeCurriculumTopicId(group, subject, chapter, title),
  group,
  subject,
  chapter,
  topic: title,
  kind,
  ...(simulationId ? { simulationId } : {}),
}));

export const EDUCATION_CURRICULUM: CurriculumTopic[] = [
  ...addTopics("বাংলা", "বাংলা ১ম পত্র", "সাহিত্য ও পাঠ", [
    { title: "গল্প ও কাহিনির উপাদান", kind: "story" },
    { title: "কবিতা ও চিত্রকল্প", kind: "poem" },
    { title: "প্রবন্ধের মূলভাব", kind: "concept" },
    { title: "সাহিত্য ও লেখক পরিচিতি", kind: "concept" },
  ]),
  ...addTopics("বাংলা", "বাংলা ১ম পত্র", "লেখালেখি", [
    { title: "রচনা", kind: "practice" },
    { title: "অনুচ্ছেদ", kind: "practice" },
    { title: "ভাবসম্প্রসারণ", kind: "practice" },
    { title: "সারাংশ ও সারমর্ম", kind: "practice" },
  ]),
  ...addTopics("বাংলা", "বাংলা ২য় পত্র", "ব্যাকরণ", [
    { title: "বাংলা ব্যাকরণের ভিত্তি", kind: "grammar" },
    { title: "শব্দ ও পদ", kind: "grammar" },
    { title: "বাক্য ও বাক্যের প্রকার", kind: "grammar" },
    { title: "শুদ্ধ বানান ও বিরামচিহ্ন", kind: "grammar" },
  ]),
  ...addTopics("English", "English 1st Paper", "Story and Poem", [
    { title: "Original English Story with Bengali Meaning", kind: "story" },
    { title: "Poem: line-by-line meaning", kind: "poem" },
    { title: "Character and scene analysis", kind: "story" },
    { title: "Vocabulary and sentence translation", kind: "practice" },
  ]),
  ...addTopics("English", "English 1st Paper", "Reading and Writing", [
    { title: "Completing Story", kind: "story" },
    { title: "Dialogue", kind: "practice" },
    { title: "Paragraph", kind: "practice" },
    { title: "Composition", kind: "practice" },
    { title: "Application and Email", kind: "practice" },
    { title: "Reading Comprehension", kind: "practice" },
    { title: "Vocabulary", kind: "practice" },
  ]),
  ...addTopics("English", "English 2nd Paper", "Grammar", [
    { title: "English Grammar Foundations", kind: "grammar" },
    { title: "Tense", kind: "grammar" },
    { title: "Right Form of Verbs", kind: "grammar" },
    { title: "Parts of Speech", kind: "grammar" },
    { title: "Article and Preposition", kind: "grammar" },
    { title: "Voice Change and Narration", kind: "grammar" },
    { title: "Sentence Transformation", kind: "grammar" },
  ]),
  ...addTopics("Mathematics", "Mathematics", "Number and Algebra", [
    { title: "Arithmetic", kind: "concept" },
    { title: "Algebra", kind: "concept" },
    { title: "Mathematical Formulas", kind: "practice" },
  ]),
  ...addTopics("Mathematics", "Mathematics", "Shape and Measure", [
    { title: "Geometry and 3D Solids", kind: "concept", simulationId: "geometry" },
    { title: "Trigonometry", kind: "concept" },
    { title: "Statistics", kind: "concept" },
    { title: "Mensuration", kind: "concept" },
  ]),
  ...addTopics("Science", "Physics", "Force and Motion", [
    { title: "Force and its effects", kind: "concept", simulationId: "force" },
  ]),
  ...addTopics("Science", "Chemistry", "Matter and Structure", [
    { title: "Structure of an atom", kind: "concept", simulationId: "atom" },
    { title: "Water molecule and covalent bonds", kind: "concept", simulationId: "molecule" },
  ]),
  ...addTopics("Science", "Biology", "Cells and Life", [
    { title: "Animal cell", kind: "concept", simulationId: "cell" },
    { title: "Plant cell", kind: "concept", simulationId: "plant-cell" },
    { title: "Human Body", kind: "concept" },
  ]),
  ...addTopics("Science", "General Science", "Earth and Environment", [
    { title: "Environment", kind: "concept" },
    { title: "Scientific Experiments", kind: "practice" },
    { title: "Solar System", kind: "concept", simulationId: "orbit" },
  ]),
  ...addTopics("বাংলাদেশ ও বিশ্বপরিচয়", "বাংলাদেশ ও বিশ্বপরিচয়", "বাংলাদেশ", [
    { title: "বাংলাদেশের ইতিহাস", kind: "story" },
    { title: "মুক্তিযুদ্ধ", kind: "story" },
    { title: "ভাষা আন্দোলন", kind: "story" },
    { title: "বাংলাদেশের ভূগোল", kind: "concept", simulationId: "earth" },
    { title: "সমাজ ও সংস্কৃতি", kind: "concept" },
    { title: "নাগরিকতা", kind: "concept" },
    { title: "অর্থনীতি", kind: "concept" },
  ]),
  ...addTopics("বাংলাদেশ ও বিশ্বপরিচয়", "বাংলাদেশ ও বিশ্বপরিচয়", "বিশ্ব", [
    { title: "বিশ্ব ইতিহাস", kind: "story" },
    { title: "আন্তর্জাতিক বিষয়াবলি", kind: "concept" },
  ]),
  ...addTopics("ইসলাম ও নৈতিক শিক্ষা", "ইসলাম ও নৈতিক শিক্ষা", "মৌলিক পাঠ", [
    { title: "ইসলামের মৌলিক শিক্ষা", kind: "concept" },
    { title: "কুরআন শিক্ষা", kind: "concept" },
    { title: "হাদিস", kind: "concept" },
    { title: "ইসলামের ইতিহাস", kind: "story" },
    { title: "নবী-রাসুলদের কাহিনি", kind: "story" },
    { title: "নৈতিক শিক্ষা", kind: "concept" },
    { title: "আদর্শ জীবনযাপন", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "ICT", "ডিজিটাল জগৎ", [
    { title: "তথ্য ও যোগাযোগ প্রযুক্তি", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "কৃষিশিক্ষা", "কৃষি ও পরিবেশ", [
    { title: "কৃষিশিক্ষার ভিত্তি", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "গার্হস্থ্য বিজ্ঞান", "পরিবার ও জীবন", [
    { title: "গার্হস্থ্য বিজ্ঞানের ভিত্তি", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "ভূগোল", "পৃথিবী", [
    { title: "পৃথিবীর আবর্তন", kind: "concept", simulationId: "earth" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "পৌরনীতি", "রাষ্ট্র ও নাগরিকতা", [
    { title: "পৌরনীতি ও নাগরিকতা", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "অর্থনীতি", "অর্থনৈতিক ধারণা", [
    { title: "অর্থনীতির ভিত্তি", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "ব্যবসায় শিক্ষা", "ব্যবসা ও উদ্যোগ", [
    { title: "ব্যবসায় শিক্ষার ভিত্তি", kind: "concept" },
  ]),
  ...addTopics("অন্যান্য বিষয়", "সাধারণ জ্ঞান", "বিশ্ব ও বাংলাদেশ", [
    { title: "সাধারণ জ্ঞান চর্চা", kind: "practice" },
  ]),
];

export const EDUCATION_GROUPS = [...new Set(EDUCATION_CURRICULUM.map((item) => item.group))];
export const findCurriculumTopic = (id: string) => EDUCATION_CURRICULUM.find((item) => item.id === id);