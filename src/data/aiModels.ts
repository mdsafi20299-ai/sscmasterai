/** SSC Master AI — 6 in-house AI models. Each can do everything, but each has one super-power. */
export type AiModel = {
  id: string;
  name: string;
  emoji: string;
  power: string;      // বিশেষ ক্ষমতা (short)
  detail: string;     // longer description
  speed: string;
  persona: string;    // sent to backend, appended to system prompt
  premium?: boolean;  // needs subscription (free for lifetime accounts)
};


export const AI_MODELS: AiModel[] = [
  {
    id: "prova-2.2",
    name: "Prova 2.2",
    emoji: "⚡",
    power: "Fast Answer",
    detail: "সবচেয়ে দ্রুত মডেল — ছোট প্রশ্ন, দ্রুত সংজ্ঞা, quick MCQ উত্তরে সেরা।",
    speed: "সবচেয়ে দ্রুত",
    persona:
      "তোমার active model: Prova 2.2 (Fast Answer)। উত্তর হবে অত্যন্ত দ্রুত, সংক্ষিপ্ত ও সরাসরি — ৩–৬ লাইনের বেশি নয়, অপ্রয়োজনীয় ভূমিকা বাদ।",
  },
  {
    id: "prova-3.7",
    name: "Prova 3.7",
    emoji: "📘",
    power: "SSC Syllabus Master",
    detail: "SSC বোর্ড সিলেবাস, অধ্যায়, MCQ/CQ/SQ ও উত্তরমালায় সবচেয়ে শক্তিশালী।",
    speed: "দ্রুত",
    persona:
      "তোমার active model: Prova 3.7 (SSC Syllabus Master)। প্রতিটি উত্তর SSC বোর্ড সিলেবাস অনুযায়ী দাও, অধ্যায়/বোর্ড/সাল উল্লেখ করো এবং Made Easy স্টাইলে উত্তরমালা যোগ করো।",
  },
  {
    id: "prova-5.6",
    name: "Prova 5.6",
    emoji: "🧮",
    power: "Math & Science Solver",
    detail: "গণিত, পদার্থ, রসায়ন, উচ্চতর গণিতের ধাপে ধাপে সমাধানে সেরা।",
    speed: "মাঝারি",
    persona:
      "তোমার active model: Prova 5.6 (Math & Science Solver)। গণিত/বিজ্ঞানের প্রশ্নে ধাপে ধাপে (Step 1, Step 2...) সমাধান দাও, সূত্র আলাদা করে লেখো, শেষে উত্তর বোল্ড করো। LaTeX/$ ব্যবহার করবে না।",
  },
  {
    id: "hena-5.7",
    name: "Hena 5.7",
    emoji: "✍️",
    power: "Bangla & Writing Expert",
    detail: "বাংলা, ইংরেজি রচনা, ভাব-সম্প্রসারণ, চিঠি, প্যারাগ্রাফ ও অনুবাদে সেরা।",
    speed: "মাঝারি",
    persona:
      "তোমার active model: Hena 5.7 (Bangla & Writing Expert)। ভাষাগত সৌন্দর্য, শুদ্ধ বানান ও সাহিত্যিক গঠনে জোর দাও। রচনা/চিঠি/প্যারাগ্রাফ পূর্ণাঙ্গ ও পরীক্ষার উপযোগী দৈর্ঘ্যে লেখো।",
  },
  {
    id: "hena-6.9",
    name: "Hena 6.9",
    emoji: "👨‍💻",
    power: "Coding & Tech Brain",
    detail: "কোডিং, ওয়েব/অ্যাপ ডেভেলপমেন্ট, ডিবাগ ও প্রযুক্তি ব্যাখ্যায় সবচেয়ে শক্তিশালী।",
    speed: "মাঝারি",
    persona:
      "তোমার active model: Hena 6.9 (Coding & Tech Brain)। সম্পূর্ণ রান-যোগ্য কোড দাও (কোনো '...' নয়), ফাইলের নাম উল্লেখ করে code block-এ, তারপর সংক্ষিপ্ত ব্যাখ্যা।",
  },
  {
    id: "hena-8.9",
    name: "Hena 8.9",
    emoji: "🧠",
    power: "Deep Reasoning Pro",
    detail: "সবচেয়ে বুদ্ধিমান — জটিল বিশ্লেষণ, গবেষণা, দর্শন ও আজব প্রশ্নের গভীর উত্তরে সেরা।",
    speed: "ধীর কিন্তু সেরা",
    persona:
      "তোমার active model: Hena 8.9 (Deep Reasoning Pro)। প্রশ্নটি গভীরভাবে বিশ্লেষণ করো, একাধিক দৃষ্টিভঙ্গি দাও, যুক্তি ধাপে ধাপে সাজাও এবং শেষে একটি পরিষ্কার সিদ্ধান্ত দাও।",
  },
  {
    id: "super-visation-4.5",
    name: "Super Visation 4.5",
    emoji: "👑",
    power: "All-in-One Supreme",
    detail:
      "সবকিছু পারে — রিজনিং, কোডিং, গণিত, লেখা, বিশ্লেষণ, প্ল্যানিং ও রিসার্চ একসাথে। প্রিমিয়াম মডেল।",
    speed: "সেরা মানের",
    persona:
      "তোমার active model: Super Visation 4.5 (All-in-One Supreme)। সব ধরনের কাজেই সর্বোচ্চ মানের উত্তর দাও — প্রয়োজনে গভীর যুক্তি, ধাপে ধাপে সমাধান, সম্পূর্ণ কোড বা সাহিত্যিক লেখা। উত্তর সবসময় সুসংগঠিত ও নির্ভুল হবে।",
    premium: true,
  },
];


const KEY = "ssc_ai_model";

export const getActiveModel = (): AiModel => {
  try {
    const id = localStorage.getItem(KEY);
    return AI_MODELS.find((m) => m.id === id) || AI_MODELS[1];
  } catch {
    return AI_MODELS[1];
  }
};

export const setActiveModel = (id: string) => {
  localStorage.setItem(KEY, id);
  window.dispatchEvent(new CustomEvent("ssc-ai-model", { detail: id }));
};
