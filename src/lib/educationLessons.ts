import type { CurriculumTopic } from "@/data/educationCurriculum";
import { EDUCATION_SIMULATIONS, type SimulationTopic } from '@/data/educationSimulations';

export type EducationLessonContent = {
  id: string;
  topicId: string;
  group: string;
  subject: string;
  chapter: string;
  topic: string;
  title: string;
  lessonText: string;
  englishStory: string;
  bengaliMeaning: string;
  vocabulary: string;
  createdAt: string;
  simulationId?: SimulationTopic['id'];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asText = (value: unknown) => typeof value === "string" ? value : "";

export const parseEducationLesson = (value: unknown): EducationLessonContent | null => {
  if (!isRecord(value) || !isRecord(value.payload)) return null;
  const payload = value.payload;
  if (payload.domain !== "education_lab" || payload.kind !== "lesson") return null;
  const id = asText(value.id);
  const title = asText(value.title);
  const subject = asText(value.subject);
  if (!id || !title || !subject) return null;
  return {
    id,
    topicId: asText(payload.topicId),
    group: asText(payload.group),
    subject,
    chapter: asText(payload.chapter) || asText(value.description),
    topic: asText(payload.topic) || title,
    title,
    lessonText: asText(payload.lessonText),
    englishStory: asText(payload.englishStory),
    bengaliMeaning: asText(payload.bengaliMeaning),
    vocabulary: asText(payload.vocabulary),
    createdAt: asText(value.created_at),
    simulationId: EDUCATION_SIMULATIONS.find((simulation) => simulation.id === payload.simulationId)?.id,
  };
};

export const matchEducationLesson = (track: CurriculumTopic, lessons: EducationLessonContent[]) =>
  lessons.find((lesson) => lesson.topicId && lesson.topicId === track.id)
  ?? lessons.find((lesson) => lesson.subject === track.subject && lesson.chapter === track.chapter && lesson.topic === track.topic);

export const buildEducationLessonPrompt = (track: CurriculumTopic) => {
  const topicMode = track.kind === "story"
    ? "গল্প হলে সম্পূর্ণ মৌলিক, আকর্ষণীয় ছোট গল্প তৈরি করো; কোনো পাঠ্যবই বা কপিরাইটযুক্ত গল্প হুবহু উদ্ধৃত কোরো না।"
    : track.kind === "poem"
      ? "কবিতা হলে ছোট মৌলিক ইংরেজি বা বাংলা কবিতা/উদাহরণ দাও এবং পংক্তি ধরে অর্থ বোঝাও; কোনো প্রকাশিত কবিতা নকল কোরো না।"
      : "বিষয়টি সহজ ভাষায় ধাপে ধাপে শেখাও এবং উদাহরণ নিজে তৈরি করো।";
  const subjectNote = track.group === "ইসলাম ও নৈতিক শিক্ষা"
    ? "ধর্মীয় বিষয়ে সম্মান বজায় রাখো; যাচাইহীন উদ্ধৃতি, আয়াত বা হাদিস নম্বর দিও না এবং অনিশ্চয়তা থাকলে স্পষ্ট বলো।"
    : "কোনো উৎস, বোর্ড প্রশ্ন, উদ্ধৃতি বা তথ্য যাচাই না করে সত্য বলে দাবি কোরো না।";
  const englishNote = track.group === "English"
    ? "মূল English উদাহরণ, সহজ বাংলা অর্থ, বাংলা হরফে উচ্চারণ, কঠিন শব্দ ও একটি অনুশীলন যোগ করো।"
    : "বাংলায় উত্তর দাও; প্রয়োজন হলে English শব্দের বাংলা অর্থ ও উচ্চারণ দাও।";
  return `SSC শিক্ষার্থীর জন্য একটি পাঠ তৈরি করো। বিষয়: ${track.group} → ${track.subject} → ${track.chapter} → ${track.topic}. পাঠটি ছোট শিরোনাম ও পরিষ্কার অনুচ্ছেদে লিখবে; শেষে একটি ছোট Practice প্রশ্ন দেবে। ${topicMode} ${subjectNote} ${englishNote} AI-তৈরি শিক্ষাসহায়ক হিসেবে উপস্থাপন করো, যাচাইকৃত পাঠ্যবইয়ের বিকল্প হিসেবে নয়।`;
};

export const buildEducationLessonPayload = (lesson: {
  topicId?: string;
  group: string;
  subject: string;
  chapter: string;
  topic: string;
  title: string;
  lessonText: string;
  englishStory?: string;
  bengaliMeaning?: string;
  vocabulary?: string;
  simulationId?: SimulationTopic['id'];
}) => ({
  domain: "education_lab",
  kind: "lesson",
  topicId: lesson.topicId ?? "",
  group: lesson.group,
  subject: lesson.subject,
  chapter: lesson.chapter,
  topic: lesson.topic,
  title: lesson.title,
  lessonText: lesson.lessonText,
  englishStory: lesson.englishStory ?? "",
  bengaliMeaning: lesson.bengaliMeaning ?? "",
  vocabulary: lesson.vocabulary ?? "",
  ...(lesson.simulationId ? { simulationId: lesson.simulationId } : {}),
});