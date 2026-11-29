export type WordMiningRecord = {
  id: string;
  term: string;
  pronunciation: string;
  meaning: string;
  partOfSpeech: string;
  category: string;
  example: string;
  translation: string;
  synonyms: string[];
  antonyms: string[];
};

export const BASIC_WORDS: WordMiningRecord[] = [
  { id: "apple", term: "apple", pronunciation: "অ্যাপল", meaning: "আপেল", partOfSpeech: "noun", category: "Food", example: "I eat an apple.", translation: "আমি একটি আপেল খাই।", synonyms: [], antonyms: [] },
  { id: "book", term: "book", pronunciation: "বুক", meaning: "বই", partOfSpeech: "noun", category: "Education", example: "This book is useful.", translation: "এই বইটি উপকারী।", synonyms: [], antonyms: [] },
  { id: "careful", term: "careful", pronunciation: "কেয়ারফুল", meaning: "সতর্ক", partOfSpeech: "adjective", category: "Daily Life", example: "Be careful on the road.", translation: "রাস্তায় সতর্ক থেকো।", synonyms: ["cautious"], antonyms: ["careless"] },
  { id: "choose", term: "choose", pronunciation: "চুজ", meaning: "বেছে নেওয়া", partOfSpeech: "verb", category: "Common Verbs", example: "Choose one answer.", translation: "একটি উত্তর বেছে নাও।", synonyms: ["select"], antonyms: [] },
  { id: "family", term: "family", pronunciation: "ফ্যামিলি", meaning: "পরিবার", partOfSpeech: "noun", category: "Family", example: "My family lives in Dhaka.", translation: "আমার পরিবার ঢাকায় থাকে।", synonyms: [], antonyms: [] },
  { id: "friend", term: "friend", pronunciation: "ফ্রেন্ড", meaning: "বন্ধু", partOfSpeech: "noun", category: "Daily Life", example: "Rina is my friend.", translation: "রিনা আমার বন্ধু।", synonyms: ["companion"], antonyms: [] },
  { id: "honest", term: "honest", pronunciation: "অনেস্ট", meaning: "সৎ", partOfSpeech: "adjective", category: "Common Adjectives", example: "An honest person tells the truth.", translation: "একজন সৎ মানুষ সত্য কথা বলে।", synonyms: ["truthful"], antonyms: ["dishonest"] },
  { id: "learn", term: "learn", pronunciation: "লার্ন", meaning: "শেখা", partOfSpeech: "verb", category: "Education", example: "We learn English at school.", translation: "আমরা স্কুলে ইংরেজি শিখি।", synonyms: ["study"], antonyms: [] },
  { id: "nature", term: "nature", pronunciation: "নেচার", meaning: "প্রকৃতি", partOfSpeech: "noun", category: "Nature", example: "We should protect nature.", translation: "আমাদের প্রকৃতি রক্ষা করা উচিত।", synonyms: [], antonyms: [] },
  { id: "near", term: "near", pronunciation: "নিয়ার", meaning: "কাছে", partOfSpeech: "adverb", category: "Places", example: "The school is near my home.", translation: "স্কুলটি আমার বাড়ির কাছে।", synonyms: ["close"], antonyms: ["far"] },
  { id: "share", term: "share", pronunciation: "শেয়ার", meaning: "ভাগ করে নেওয়া", partOfSpeech: "verb", category: "Common Verbs", example: "We share our ideas.", translation: "আমরা আমাদের ভাবনা ভাগ করে নিই।", synonyms: ["divide"], antonyms: [] },
  { id: "water", term: "water", pronunciation: "ওয়াটার", meaning: "পানি", partOfSpeech: "noun", category: "Nature", example: "Drink clean water every day.", translation: "প্রতিদিন বিশুদ্ধ পানি পান করো।", synonyms: [], antonyms: [] },
];

export const PRO_WORDS: WordMiningRecord[] = [
  { id: "abundant", term: "abundant", pronunciation: "অ্যাবান্ড্যান্ট", meaning: "প্রচুর; পর্যাপ্তের চেয়ে বেশি", partOfSpeech: "adjective", category: "Academic Vocabulary", example: "The region has abundant rainfall.", translation: "এই অঞ্চলে প্রচুর বৃষ্টিপাত হয়।", synonyms: ["plentiful", "ample"], antonyms: ["scarce"] },
  { id: "analyze", term: "analyze", pronunciation: "অ্যানালাইজ", meaning: "বিশ্লেষণ করা", partOfSpeech: "verb", category: "Exam Vocabulary", example: "Analyze the data before drawing a conclusion.", translation: "সিদ্ধান্তে পৌঁছানোর আগে তথ্য বিশ্লেষণ করো।", synonyms: ["examine", "study"], antonyms: [] },
  { id: "coherent", term: "coherent", pronunciation: "কোহিরেন্ট", meaning: "সুসংগত ও বোধগম্য", partOfSpeech: "adjective", category: "Writing Vocabulary", example: "Write a coherent paragraph about the topic.", translation: "বিষয়টি নিয়ে একটি সুসংগত অনুচ্ছেদ লেখো।", synonyms: ["logical", "consistent"], antonyms: ["incoherent"] },
  { id: "diligent", term: "diligent", pronunciation: "ডিলিজেন্ট", meaning: "পরিশ্রমী ও যত্নবান", partOfSpeech: "adjective", category: "Academic Vocabulary", example: "The diligent student reviewed each lesson.", translation: "পরিশ্রমী শিক্ষার্থী প্রতিটি পাঠ পুনরায় দেখেছে।", synonyms: ["hardworking", "careful"], antonyms: ["lazy"] },
  { id: "emphasize", term: "emphasize", pronunciation: "এমফাসাইজ", meaning: "গুরুত্ব দিয়ে বলা", partOfSpeech: "verb", category: "Speaking Vocabulary", example: "The teacher emphasized the main idea.", translation: "শিক্ষক মূল ভাবটির ওপর গুরুত্ব দিয়েছেন।", synonyms: ["highlight", "stress"], antonyms: ["downplay"] },
  { id: "evaluate", term: "evaluate", pronunciation: "ইভ্যালুয়েট", meaning: "মূল্যায়ন করা", partOfSpeech: "verb", category: "Exam Vocabulary", example: "Evaluate both solutions carefully.", translation: "দুটি সমাধানই সতর্কভাবে মূল্যায়ন করো।", synonyms: ["assess", "judge"], antonyms: [] },
  { id: "inevitable", term: "inevitable", pronunciation: "ইনেভিটেবল", meaning: "অনিবার্য; যা এড়ানো যায় না", partOfSpeech: "adjective", category: "Reading Vocabulary", example: "Change is inevitable in life.", translation: "জীবনে পরিবর্তন অনিবার্য।", synonyms: ["unavoidable", "certain"], antonyms: ["avoidable"] },
  { id: "maintain", term: "maintain", pronunciation: "মেইনটেইন", meaning: "বজায় রাখা; রক্ষণাবেক্ষণ করা", partOfSpeech: "verb", category: "Advanced Verbs", example: "Exercise helps maintain good health.", translation: "ব্যায়াম সুস্বাস্থ্য বজায় রাখতে সাহায্য করে।", synonyms: ["preserve", "sustain"], antonyms: ["neglect"] },
  { id: "significant", term: "significant", pronunciation: "সিগনিফিক্যান্ট", meaning: "তাৎপর্যপূর্ণ; গুরুত্বপূর্ণ", partOfSpeech: "adjective", category: "Academic Vocabulary", example: "The study found a significant difference.", translation: "গবেষণায় একটি তাৎপর্যপূর্ণ পার্থক্য পাওয়া গেছে।", synonyms: ["important", "notable"], antonyms: ["insignificant"] },
  { id: "transform", term: "transform", pronunciation: "ট্রান্সফর্ম", meaning: "রূপান্তর করা", partOfSpeech: "verb", category: "Advanced Verbs", example: "Practice can transform a learner's confidence.", translation: "অনুশীলন একজন শিক্ষার্থীর আত্মবিশ্বাস বদলে দিতে পারে।", synonyms: ["change", "convert"], antonyms: [] },
  { id: "versatile", term: "versatile", pronunciation: "ভার্সাটাইল", meaning: "বহুমুখী; নানা কাজে উপযোগী", partOfSpeech: "adjective", category: "Writing Vocabulary", example: "A versatile tool can solve many tasks.", translation: "একটি বহুমুখী সরঞ্জাম অনেক কাজ সমাধান করতে পারে।", synonyms: ["adaptable", "flexible"], antonyms: ["limited"] },
  { id: "withstand", term: "withstand", pronunciation: "উইথস্ট্যান্ড", meaning: "সহ্য করা; প্রতিরোধ করা", partOfSpeech: "verb", category: "Advanced Verbs", example: "The bridge can withstand strong winds.", translation: "সেতুটি প্রবল বাতাস সহ্য করতে পারে।", synonyms: ["endure", "resist"], antonyms: [] },
];

export const WORD_CATEGORIES = ["All", "Academic Vocabulary", "Advanced Verbs", "Exam Vocabulary", "Writing Vocabulary", "Speaking Vocabulary", "Reading Vocabulary"] as const;