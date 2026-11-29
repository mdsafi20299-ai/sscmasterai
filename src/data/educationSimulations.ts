export type SimulationTopic = {
  id: "orbit" | "atom" | "geometry" | "cell" | "earth";
  subject: string;
  chapter: string;
  topic: string;
  explanation: string;
  limitation: string;
};

export const EDUCATION_SIMULATIONS: SimulationTopic[] = [
  { id: "orbit", subject: "Physics", chapter: "পৃথিবী ও মহাকাশ", topic: "সূর্য–পৃথিবী–চাঁদের কক্ষপথ", explanation: "সূর্যকে কেন্দ্র করে পৃথিবীর প্রদক্ষিণ এবং পৃথিবীকে কেন্দ্র করে চাঁদের চলন দেখো।", limitation: "এটি ধারণা বোঝানোর সরল মডেল; দূরত্ব ও আকার প্রকৃত অনুপাতে নয়।" },
  { id: "atom", subject: "Chemistry", chapter: "পদার্থের গঠন", topic: "পরমাণুর গঠন", explanation: "কেন্দ্রে নিউক্লিয়াস এবং তার চারপাশে ইলেকট্রনের সরল কক্ষপথ দেখো।", limitation: "ইলেকট্রনকে নির্দিষ্ট গ্রহের মতো কক্ষপথে দেখানোটি শিক্ষামূলক সরলীকরণ, আধুনিক কোয়ান্টাম মডেল নয়।" },
  { id: "geometry", subject: "Mathematics", chapter: "জ্যামিতি", topic: "ত্রিমাত্রিক ঘনবস্তু", explanation: "ঘনক, গোলক, সিলিন্ডার ও শঙ্কুর ত্রিমাত্রিক আকৃতি ঘুরিয়ে দেখো।", limitation: "এখানে মাপ ও অবস্থান কেবল জ্যামিতিক ধারণা দেখায়; কোনো বাস্তব পরিমাপ বোঝায় না।" },
  { id: "cell", subject: "Biology", chapter: "কোষ ও টিস্যু", topic: "প্রাণী কোষের গঠন", explanation: "কোষঝিল্লির ভেতরে নিউক্লিয়াস ও কয়েকটি অঙ্গাণুর অবস্থান 3D-তে দেখো।", limitation: "কোষের অংশগুলো ধারণাগতভাবে দেখানো; আকার, সংখ্যা ও অবস্থান প্রকৃত অনুপাতে নয়।" },
  { id: "earth", subject: "Geography", chapter: "পৃথিবী ও মহাকাশ", topic: "পৃথিবীর আবর্তন", explanation: "পৃথিবীর অক্ষের চারপাশে আবর্তনের ধারণা ঘূর্ণায়মান গোলকের মাধ্যমে দেখো।", limitation: "এটি আবর্তনের সরল মডেল; এখানে মানচিত্র, ঋতু বা প্রকৃত দিনের দৈর্ঘ্য দেখানো হয় না।" },
];