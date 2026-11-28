import type { SkillLesson, SkillLevel } from "@/data/skillRegistry";

export const VIDEO_EDITING_LESSON_TITLES = [
  "Introduction to Video Editing",
  "Understanding Video Resolution",
  "Frame Rate (FPS)",
  "Aspect Ratio",
  "Video Importing",
  "Timeline Basics",
  "Video Trimming",
  "Split and Cut",
  "Merge Clips",
  "Video Cropping",
  "Video Resizing",
  "Transitions",
  "Text Editing",
  "Animated Text",
  "Auto Captions",
  "Subtitle Editing",
  "Background Music",
  "Sound Effects",
  "Voiceover",
  "Audio Mixing",
  "Filters",
  "Color Correction",
  "Color Grading",
  "Video Effects",
  "Motion Effects",
  "Keyframe Animation",
  "Speed Control",
  "Slow Motion",
  "Reverse Video",
  "Green Screen / Chroma Key",
  "Background Removal",
  "Image Overlay",
  "Video Overlay",
  "Masking",
  "Motion Tracking",
  "Stabilization",
  "Intro and Outro Creation",
  "YouTube Video Editing",
  "Facebook Video Editing",
  "Instagram Reels Editing",
  "YouTube Shorts Editing",
  "TikTok-style Short Video Editing",
  "Educational Video Editing",
  "Promotional Video Editing",
  "Cinematic Video Editing",
  "Final Project and Exporting",
] as const;

const levelForIndex = (index: number): SkillLevel =>
  index < 15 ? "beginner" : index < 31 ? "intermediate" : "advanced";

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const VIDEO_EDITING_LESSONS: SkillLesson[] = VIDEO_EDITING_LESSON_TITLES.map((title, index) => {
  const level = levelForIndex(index);
  const sequence = index + 1;
  const explanation = `${title} ভিডিও সম্পাদনার একটি বাস্তব ধাপ। আগে source clip ও লক্ষ্য ঠিক করো, তারপর preview-তে পরিবর্তন পরীক্ষা করে প্রয়োজনমতো পরিমার্জন করো।`;
  const practice = `নিজের বা অনুমতিপ্রাপ্ত একটি ছোট clip নিয়ে ${title} প্রয়োগ করো। মূল clip অক্ষত রেখে আগে-পরে preview তুলনা করো এবং ফল সংরক্ষণ করো।`;

  return {
    id: `video-editing-${slug(title)}`,
    level,
    title,
    explanation,
    aiHelpPrompt: `Video Editing lesson ${sequence}: ${title}. Explain in simple Bangla, give a safe step-by-step workflow and one practical example.`,
    objectives: [
      `${title} কী কাজে লাগে তা ব্যাখ্যা করতে পারা`,
      `একটি ছোট project-এ কাজটি নিরাপদে প্রয়োগ করা`,
      `preview দেখে নিজের ফল যাচাই করা`,
    ],
    tools: ["SSC Master AI Video Studio", "নিজের বা অনুমতিপ্রাপ্ত media", "Preview player"],
    steps: [
      "একটি ছোট project খুলে source media বেছে নাও।",
      `${title} tool বা সংশ্লিষ্ট control খুঁজে নাও।`,
      "একবারে একটি পরিবর্তন করো এবং preview চালিয়ে ফল দেখো।",
      "পরিবর্তনটি প্রয়োজনমতো ঠিক করে project save করো।",
    ],
    example: `একটি ১০–২০ সেকেন্ডের শিক্ষামূলক clip-এ ${title} ব্যবহার করে মূল বার্তাটি স্পষ্ট রাখো; export-এর আগে audio, framing ও readability যাচাই করো।`,
    practice,
    quiz: {
      question: `${title} শেখার সময় কোন পদ্ধতিটি সবচেয়ে নিরাপদ?`,
      options: [
        "ছোট অনুমতিপ্রাপ্ত clip-এ কাজ করে preview ও export যাচাই করা",
        "মূল source মুছে দিয়ে শুধু একটি final copy রাখা",
        "preview না দেখে সব effect একসঙ্গে প্রয়োগ করা",
        "অন্যের media অনুমতি ছাড়া প্রকাশ করা",
      ],
      answerIndex: 0,
      explanation: "ছোট পরীক্ষামূলক project, preview এবং আলাদা source copy রাখলে ভুল সহজে ঠিক করা যায়।",
    },
  };
});