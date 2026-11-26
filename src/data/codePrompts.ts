export type CodePrompt = {
  id: string;
  title: string;
  topic: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  prompt: string;
};

export const CODE_TOPICS = ["All", "Basics", "Web", "App", "Data", "AI", "Career", "Debug"] as const;
export const CODE_LEVELS = ["All", "Beginner", "Intermediate", "Advanced"] as const;

export const CODE_PROMPTS: CodePrompt[] = [
  { id: "p1", title: "Python Calculator", topic: "Basics", level: "Beginner", prompt: "Python দিয়ে একটা calculator বানাও, প্রতিটি লাইন বাংলায় ব্যাখ্যা করো।" },
  { id: "p2", title: "Variable ও Data Type", topic: "Basics", level: "Beginner", prompt: "Variable, Data Type, Input–Output একদম শূন্য থেকে উদাহরণসহ বাংলায় শেখাও।" },
  { id: "p3", title: "Loop প্র্যাকটিস সেট", topic: "Basics", level: "Beginner", prompt: "for/while loop এর ১০টি প্র্যাকটিস প্রবলেম ও সমাধান দাও, সহজ থেকে কঠিন।" },
  { id: "p4", title: "React To-Do App", topic: "Web", level: "Intermediate", prompt: "React + Tailwind দিয়ে একটা To-Do App এর ফুল কোড দাও, ফাইল স্ট্রাকচারসহ।" },
  { id: "p5", title: "Responsive Landing Page", topic: "Web", level: "Beginner", prompt: "HTML+CSS দিয়ে একটা রেসপন্সিভ ল্যান্ডিং পেজের ফুল কোড দাও এবং CSS অংশ বাংলায় বোঝাও।" },
  { id: "p6", title: "REST API + Auth", topic: "Web", level: "Advanced", prompt: "Node.js দিয়ে JWT auth সহ একটি REST API বানাও — রুট, মিডলওয়্যার, ভ্যালিডেশন ও নিরাপত্তা ব্যাখ্যা করো।" },
  { id: "p7", title: "React Native Notes App", topic: "App", level: "Intermediate", prompt: "React Native দিয়ে একটা Notes অ্যাপের ফুল কোড স্ট্রাকচার দাও (navigation + local storage সহ)।" },
  { id: "p8", title: "Play Store Publish গাইড", topic: "App", level: "Advanced", prompt: "একটি মোবাইল অ্যাপ Play Store-এ পাবলিশ করার A–Z ধাপ বাংলায় দাও।" },
  { id: "p9", title: "SQL CRUD প্র্যাকটিস", topic: "Data", level: "Beginner", prompt: "SQL basics ও CRUD একদম শুরু থেকে উদাহরণ কোয়েরিসহ শেখাও।" },
  { id: "p10", title: "Database Design", topic: "Data", level: "Intermediate", prompt: "আমার প্রজেক্টের জন্য ডাটাবেস ডিজাইন, ER ধারণা ও SQL স্কিমা লিখে দাও। প্রজেক্ট: " },
  { id: "p11", title: "Big-O সহজ বাংলায়", topic: "Data", level: "Intermediate", prompt: "Big-O complexity একদম সহজ বাংলায় উদাহরণসহ বুঝিয়ে দাও।" },
  { id: "p12", title: "Prompt Engineering", topic: "AI", level: "Beginner", prompt: "Developer হিসেবে AI-কে দিয়ে দ্রুত কোড লেখার সেরা প্রম্পট টেকনিকগুলো উদাহরণসহ শেখাও।" },
  { id: "p13", title: "AI দিয়ে Code Review", topic: "AI", level: "Advanced", prompt: "আমার কোড AI দিয়ে রিভিউ করার চেকলিস্ট বানাও — পারফরম্যান্স, সিকিউরিটি, রিডেবিলিটি।" },
  { id: "p14", title: "Bug ধরো ও ফিক্স", topic: "Debug", level: "Intermediate", prompt: "আমার কোডে সমস্যা হচ্ছে। ভুল ধরিয়ে দাও, কারণ ব্যাখ্যা করো এবং ঠিক করা কোড দাও। কোড: " },
  { id: "p15", title: "Error Message বোঝাও", topic: "Debug", level: "Beginner", prompt: "এই error message টা বাংলায় বুঝিয়ে দাও এবং সমাধান ধাপে ধাপে দাও: " },
  { id: "p16", title: "Portfolio ও GitHub", topic: "Career", level: "Intermediate", prompt: "একজন জুনিয়র ডেভেলপারের জন্য GitHub প্রোফাইল ও পোর্টফোলিও A–Z গাইড দাও।" },
  { id: "p17", title: "Interview Question সেট", topic: "Career", level: "Advanced", prompt: "জুনিয়র ওয়েব ডেভেলপার ইন্টারভিউয়ের ৩০টি প্রশ্ন ও আদর্শ উত্তর বাংলায় দাও।" },
  { id: "p18", title: "Freelancing দিয়ে আয়", topic: "Career", level: "Beginner", prompt: "কোডিং শিখে ফ্রিল্যান্সিং থেকে প্রথম আয় করার ধাপে ধাপে রোডম্যাপ দাও।" },
];

export const REVIEW_ACTIONS = [
  { key: "optimize", label: "⚡ Optimize", prompt: "উপরের আউটপুটটি অপটিমাইজ করো — পারফরম্যান্স ও কমপ্লেক্সিটি উন্নত করো, কী বদলালে ও কেন তা বাংলায় বলো।" },
  { key: "refactor", label: "🧹 Refactor", prompt: "উপরের কোড ক্লিন ও রিফ্যাক্টর করো — নামকরণ, ফাংশন ভাগ, ডুপ্লিকেট সরানো; আগে-পরে তুলনা দাও।" },
  { key: "tests", label: "🧪 Add Tests", prompt: "উপরের কোডের জন্য ইউনিট টেস্ট লিখে দাও (edge case সহ) এবং কীভাবে চালাব তা বলো।" },
  { key: "explain", label: "📖 Explain", prompt: "উপরের আউটপুট লাইন-বাই-লাইন বাংলায় বুঝিয়ে দাও।" },
  { key: "bugs", label: "🐞 Find Bugs", prompt: "উপরের কোডে সম্ভাব্য বাগ, নিরাপত্তা ঝুঁকি ও ভুল ধরিয়ে দাও এবং ফিক্সড ভার্সন দাও।" },
  { key: "score", label: "🎯 Score /10", prompt: "উপরের আউটপুট ১০-এ স্কোর দাও (কারেক্টনেস, ক্লিনলিনেস, পারফরম্যান্স) এবং উন্নত ভার্সন দাও।" },
];
