import { askSscMasterAi } from "./ai-engine";

export type StudySuggestionRequest = {
  topic: string;
  recentMistakes?: string[];
  language?: string;
};

/** Produces practice suggestions from the supplied student context, not claimed exam predictions. */
export function getStudySuggestions({ topic, recentMistakes = [], language = "বাংলা" }: StudySuggestionRequest) {
  const cleanedTopic = topic.trim();
  if (!cleanedTopic) throw new Error("topic_required");

  const mistakes = recentMistakes
    .map((mistake) => mistake.trim())
    .filter(Boolean)
    .slice(0, 10);
  const context = mistakes.length
    ? `শিক্ষার্থীর সাম্প্রতিক ভুল: ${mistakes.join("; ")}`
    : "শিক্ষার্থীর সাম্প্রতিক ভুলের তথ্য দেওয়া হয়নি।";
  const question = [
    `বিষয়: ${cleanedTopic}`,
    context,
    "এই তথ্যের ভিত্তিতে ৩টি ছোট, বাস্তবসম্মত অনুশীলন পরামর্শ দাও।",
    "বোর্ড পরীক্ষার প্রশ্ন বা নিশ্চিত ভবিষ্যদ্বাণী বলে উপস্থাপন করবে না।",
  ].join("\n");
  return askSscMasterAi(question, { language });
}
