/** Longest note kept: one letterhead PDF page of Bangla text. */
export const CHAPTER_NOTE_MAX_CHARS = 2200;

export function buildChapterNotePrompt(input: { bookTitle: string; chapterTitle: string; topics: string[]; sourceMaterial: string; studentClass: number | null; educationType: string | null }) {
  const system = `তুমি SSC Master AI-এর শিক্ষক। বাংলাদেশের ${input.educationType === "madrasa" ? "মাদ্রাসার" : "স্কুলের"} ${input.studentClass ? `Class ${input.studentClass}-এর` : ""} শিক্ষার্থীর জন্য একটি অধ্যায়ের নিজস্ব সহায়ক নোট লেখো।
নিয়ম:
- শুধু সহজ বাংলায়, শিক্ষার্থীর বয়সের উপযোগী ভাষায় লেখো।
- পাঠ্যবইয়ের বাক্য হুবহু লিখো না; পৃষ্ঠা নম্বর, বোর্ড, সাল বা "বইয়ে আছে" ধরনের দাবি কোরো না। নিশ্চিত নও এমন তথ্য লিখো না।
- সংখ্যা, হিসাব ও উদাহরণ লেখার পর নিজে আবার মিলিয়ে দেখো; অঙ্কে লেখা সংখ্যা ও কথায় লেখা সংখ্যা হুবহু এক হতে হবে।
- মোট ২২০ শব্দের মধ্যে রাখো।
- ঠিক এই গঠন ব্যবহার করো, আর কিছু নয়:
## অধ্যায়ের সারাংশ
(৩–৪ বাক্যে পুরো অধ্যায়ের মূল বিষয়)
## মূল ধারণা ও সূত্র
- (৫টি ছোট, যাচাইযোগ্য পয়েন্ট)
## উদাহরণ
(১টি ধাপে ধাপে ছোট উদাহরণ)
## পরীক্ষায় মনে রাখবে
- (৩টি গুরুত্বপূর্ণ বিষয়)
## নিজে করো
- (৩টি ছোট প্রশ্ন)
- Markdown-এর অন্য চিহ্ন (**, টেবিল, কোড, LaTeX, $) ব্যবহার কোরো না; গণিতের চিহ্ন সাধারণ অক্ষরে লেখো (যেমন ৩/৪, ২ × ৫)।`;
  const topics = input.topics.slice(0, 12).map((topic) => topic.slice(0, 120)).join("; ");
  const sourceMaterial = input.sourceMaterial.slice(0, 9000).replace(/\\s+/gu, " ").trim();
  const user = `বই: ${input.bookTitle.slice(0, 120)}\nঅধ্যায়: ${input.chapterTitle.slice(0, 200)}${topics ? `\nঅধ্যায়ের টপিক: ${topics}` : ""}${sourceMaterial ? `\nযাচাইকৃত অধ্যায়ের নিজস্ব পাঠ-উপাদান (এটি হুবহু উদ্ধৃত করবে না; তথ্য যাচাই করে নিজের ভাষায় সারাংশ লেখো):\n${sourceMaterial}` : ""}`;
  return { system, user };
}

/** Keeps only the plain note text; a reply that is too short or lacks the asked sections is rejected. */
export function cleanChapterNote(raw: string): string | null {
  const text = raw.replace(/\r/g, "").replace(/```[a-z]*\n?|```/gu, "").replace(/\*\*|\$/gu, "")
    .split("\n").map((line) => line.trimEnd()).join("\n").replace(/\n{3,}/gu, "\n\n").trim();
  if (text.length < 120 || (text.match(/^## /gmu) ?? []).length < 3) return null;
  if (text.length <= CHAPTER_NOTE_MAX_CHARS) return text;
  // Cut at the last full line that fits, never in the middle of a sentence.
  const cut = text.slice(0, CHAPTER_NOTE_MAX_CHARS);
  return cut.slice(0, cut.lastIndexOf("\n")).trim();
}
