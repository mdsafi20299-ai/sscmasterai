import { CHAT_IMAGE_COMMANDS } from "./chatImageCommands";

export type ChatSlashCommand = { command: string; label: string; prompt: string };

export const CHAT_SLASH_COMMANDS: ChatSlashCommand[] = [
  { command: "/study", label: "Study help", prompt: "SSC পড়ার বিষয়টি সহজভাবে বুঝিয়ে দাও" },
  { command: "/math", label: "Math solution", prompt: "গণিতটি ধাপে ধাপে সমাধান করো" },
  { command: "/english", label: "English practice", prompt: "ইংরেজি শেখার জন্য উদাহরণসহ সাহায্য করো" },
  { command: "/grammar", label: "Grammar check", prompt: "ব্যাকরণ ও বানান ঠিক করে সংক্ষেপে কারণ বলো" },
  { command: "/translate", label: "Translate", prompt: "নিচের লেখাটি অনুবাদ করো" },
  { command: "/summarize", label: "Summarize", prompt: "নিচের বিষয়টি মূল পয়েন্টে সংক্ষেপ করো" },
  { command: "/explain", label: "Explain a topic", prompt: "বিষয়টি সহজ উদাহরণ দিয়ে ব্যাখ্যা করো" },
  { command: "/quiz", label: "Make a quiz", prompt: "বিষয়টি নিয়ে অনুশীলনের কুইজ তৈরি করো" },
  { command: "/plan", label: "Study plan", prompt: "আমার জন্য বাস্তবসম্মত পড়ার পরিকল্পনা তৈরি করো" },
  { command: "/suggest", label: "Study suggestions", prompt: "এই বিষয়টি অনুশীলনের জন্য ৩টি ছোট, বাস্তবসম্মত পরামর্শ দাও; পরীক্ষার নিশ্চয়তা বা ভবিষ্যদ্বাণী হিসেবে উপস্থাপন কোরো না" },
  { command: "/write", label: "Writing help", prompt: "এই লেখাটি তৈরি বা উন্নত করতে সাহায্য করো" },
  { command: "/code", label: "Code help", prompt: "কোডের কাজটি সম্পূর্ণ runnable উদাহরণসহ করো" },
  { command: "/debug", label: "Debug code", prompt: "কোডের সমস্যাটি খুঁজে ঠিক করো" },
  { command: "/research", label: "Research topic", prompt: "বিষয়টি যাচাইযোগ্য তথ্য দিয়ে গবেষণা করো" },
  { command: "/compare", label: "Compare options", prompt: "নিচের বিষয়গুলো তুলনা করে পার্থক্য দেখাও" },
  { command: "/memory", label: "Use saved memory", prompt: "আমার সংরক্ষিত Memory প্রয়োজনমতো বিবেচনা করে উত্তর দাও" },
];

export const matchChatSlashCommands = (value: string) => {
  if (!value.startsWith("/")) return [];
  const firstWord = value.split(/\s/u, 1)[0]?.toLocaleLowerCase("en-US") || "/";
  return [...CHAT_IMAGE_COMMANDS.map(({ command, label }) => ({ command, label, prompt: "" })), ...CHAT_SLASH_COMMANDS].filter((item) => item.command.startsWith(firstWord));
};

export const resolveChatSlashCommand = (value: string) => {
  const trimmed = value.trim();
  const separator = trimmed.search(/\s/u);
  const commandName = (separator < 0 ? trimmed : trimmed.slice(0, separator)).toLocaleLowerCase("en-US");
  const command = CHAT_SLASH_COMMANDS.find((item) => item.command === commandName);
  if (!command) return value;
  const details = separator < 0 ? "" : trimmed.slice(separator).trim();
  return details ? `${command.prompt}:\n${details}` : `${command.prompt}। প্রয়োজনীয় তথ্য জানতে একবার জিজ্ঞেস করো।`;
};