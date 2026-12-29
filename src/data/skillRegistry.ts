import { FEATURE_GROUPS, PROMPT_SKILL_CATEGORIES, PROMPT_SKILL_PROGRAMS, SKILL_CATEGORIES } from "@/data/futureSkills";
import { SKILL_TOPIC_SECTIONS } from "@/data/skillTopics";
import { VIDEO_EDITING_LESSONS } from "@/data/videoEditingCurriculum";
import { VIBE_CODING_LESSONS } from "@/data/vibeCodingCurriculum";

export const SKILL_PRIMARY_ACTIONS = [
  { key: "learn", label: "AI দিয়ে শিখো", description: "ধাপে ধাপে পাঠ, উদাহরণ, কুইজ ও AI সহায়তা" },
  { key: "practice-ai", label: "AI দিয়ে Practice", description: "AI challenge, কাজ জমা ও ব্যক্তিগত feedback" },
  { key: "practice", label: "নিজে Practice", description: "নিজের গতিতে কাজ, file জমা ও practice history" },
  { key: "create", label: "নিজে করো / Workspace", description: "নিজের Skill project তৈরি, সংরক্ষণ ও export" },
] as const;

export type SkillAction = (typeof SKILL_PRIMARY_ACTIONS)[number]["key"];
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type WorkspaceKind = "code" | "design" | "content" | "finance" | "cyber" | "media" | "research" | "prompt" | "planner";

export type SkillQuiz = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type SkillLessonResource = { label: string; url: string; kind: "video" | "article" };

export type SkillLesson = {
  id: string;
  level: SkillLevel;
  title: string;
  objectives: string[];
  tools: string[];
  steps: string[];
  example: string;
  practice: string;
  quiz: SkillQuiz;
  explanation?: string;
  aiHelpPrompt?: string;
  resources?: SkillLessonResource[];
};

export type SkillWorkspaceProfile = {
  label: string;
  tools: string[];
  primaryLabel: string;
  secondaryLabel: string;
  primaryStarter: string;
  secondaryStarter: string;
  checklist: string[];
  previewMode: "html" | "notes";
  exportExtension: string;
};

export type SkillDefinition = {
  id: string;
  name: string;
  category: string;
  categoryKey: string;
  icon: string;
  workspaceKind: WorkspaceKind;
  workspaceLabel: string;
  workspaceProfile: SkillWorkspaceProfile;
  introduction: string;
  tools: string[];
  lessons: SkillLesson[];
  practiceTasks?: string[];
  sources: string[];
};

type LessonTemplate = Omit<SkillLesson, "id" | "level" | "title" | "example" | "practice" | "quiz"> & {
  title: string;
  example: (skill: string) => string;
  practice: (skill: string) => string;
  quiz: (skill: string) => SkillQuiz;
};

const lessonTemplates: Record<WorkspaceKind, Record<SkillLevel, LessonTemplate[]>> = {
  code: {
    beginner: [
      { title: "সমস্যা ভেঙে ছোট ধাপ বানানো", objectives: ["input, কাজ ও প্রত্যাশিত output আলাদা করা", "একটি ছোট test case লেখা"], tools: ["খাতা বা project brief", "নমুনা input/output"], steps: ["কাজটি এক বাক্যে লিখো।", "কী তথ্য আসবে এবং কী ফল দরকার তা তালিকা করো।", "সবচেয়ে ছোট একটি উদাহরণ দিয়ে ফল হাতে হিসাব করো।"], example: (skill) => `${skill}-এ একটি ছোট feature নিলে আগে তার input, এক ধাপের কাজ এবং দৃশ্যমান ফল লিখে রাখো।`, practice: (skill) => `${skill} দিয়ে তৈরি করতে চাও এমন একটি ছোট কাজ বেছে নিয়ে input/output-এর দুটি উদাহরণ লেখো.`, quiz: (skill) => ({ question: `${skill} কাজ শুরু করার আগে কোন জিনিসটি সবচেয়ে আগে পরিষ্কার করা উচিত?`, options: ["Input ও প্রত্যাশিত output", "রঙের palette", "ফাইলের নাম"], answerIndex: 0, explanation: "সুস্পষ্ট input/output থাকলে সঠিক কাজ ও test নির্ধারণ করা যায়।" }) },
      { title: "Data ও structure ঠিক রাখা", objectives: ["নামকরণে অর্থ স্পষ্ট রাখা", "একই তথ্য অকারণে বারবার না রাখা"], tools: ["ছোট data table", "field checklist"], steps: ["প্রয়োজনীয় তথ্যের নাম দাও।", "প্রতিটি field-এর ধরন লিখো।", "একটি valid ও একটি invalid উদাহরণ দিয়ে যাচাই করো।"], example: (skill) => `${skill} project-এর একটি record-এ শুধু দরকারি field রাখো এবং প্রতিটি field-এর উদ্দেশ্য লিখে দাও।`, practice: (skill) => `${skill} project-এর জন্য তিনটি field-এর একটি নমুনা schema তৈরি করো এবং একটি invalid value চিহ্নিত করো।`, quiz: (skill) => ({ question: `${skill} project-এ একটি field-এর নাম কেমন হওয়া উচিত?`, options: ["কাজ বোঝায় এমন নাম", "যেকোনো অক্ষর", "ব্যক্তিগত গোপন তথ্য"], answerIndex: 0, explanation: "অর্থবহ নাম পড়া, পরীক্ষা ও রক্ষণাবেক্ষণ সহজ করে।" }) },
    ],
    intermediate: [
      { title: "Reusable অংশ ও validation", objectives: ["একই কাজকে ছোট function/component-এ ভাগ করা", "ভুল input-এ নিরাপদ প্রতিক্রিয়া দেওয়া"], tools: ["component/function checklist", "boundary-value examples"], steps: ["বারবার ব্যবহৃত কাজ খুঁজে বের করো।", "একটি স্পষ্ট দায়িত্বসহ reusable অংশ বানাও।", "খালি, সীমার ঠিক ভেতর ও সীমার বাইরে input test করো।"], example: (skill) => `${skill} feature-এ validation-কে display logic থেকে আলাদা রাখলে ভুল input ধরতে ও unit test করতে সুবিধা হয়।`, practice: (skill) => `${skill} project-এ একটি পুনরাবৃত্ত কাজ আলাদা function/component হিসেবে লেখার পরিকল্পনা করো; তিনটি boundary case যোগ করো।`, quiz: (skill) => ({ question: `${skill} feature-এর reusable অংশে কোন test সবচেয়ে উপকারী?`, options: ["সাধারণ ও boundary input", "শুধু সুন্দর রঙ", "কোনো input ছাড়া"], answerIndex: 0, explanation: "Boundary test সাধারণত edge case ও validation-এর ভুল ধরতে সাহায্য করে।" }) },
      { title: "Test, error ও নিরাপদ পরিবর্তন", objectives: ["reproduction steps লেখা", "পরিবর্তনের পর regression যাচাই"], tools: ["test checklist", "error message"], steps: ["সমস্যা ঘটানোর নির্দিষ্ট ধাপ লিখো।", "কী হওয়া উচিত ও কী হয়েছে তুলনা করো।", "সংশোধনের পর মূল ধাপসহ কাছের test পুনরায় চালাও।"], example: (skill) => `${skill} এ error দেখা দিলে শুধু error লুকিও না; ছোট input-এ পুনরায় ঘটিয়ে কারণ খুঁজে test যোগ করো।`, practice: (skill) => `${skill} project-এ একটি সম্ভাব্য error লিখে তার reproduction, expected result ও regression test নির্ধারণ করো।`, quiz: (skill) => ({ question: `${skill} পরিবর্তনের পর regression test কেন চালানো হয়?`, options: ["আগের কাজ অক্ষত আছে নিশ্চিত করতে", "নতুন feature লুকাতে", "project-এর নাম বদলাতে"], answerIndex: 0, explanation: "Regression test নিশ্চিত করে নতুন পরিবর্তন পুরোনো আচরণ নষ্ট করেনি।" }) },
    ],
    advanced: [
      { title: "Architecture ও access boundary", objectives: ["দায়িত্ব অনুযায়ী module ভাগ করা", "বিশ্বাসযোগ্য ও অবিশ্বাসযোগ্য input আলাদা করা"], tools: ["dependency map", "permission matrix"], steps: ["module ও তাদের data flow আঁকো।", "কোন input বিশ্বাসযোগ্য নয় তা চিহ্নিত করো।", "প্রতিটি sensitive কাজের server-side authorization নির্ধারণ করো।"], example: (skill) => `${skill} application-এ client-এর পাঠানো user ID-কে সত্য ধরে না নিয়ে server session থেকে পরিচয় যাচাই করো।`, practice: (skill) => `${skill} system-এর তিনটি module ও একটি sensitive action-এর permission boundary আঁকো।`, quiz: (skill) => ({ question: `${skill} app-এ permission-এর চূড়ান্ত সিদ্ধান্ত কোথায় হওয়া উচিত?`, options: ["বিশ্বাসযোগ্য server-side check-এ", "সম্পাদনাযোগ্য browser storage-এ", "button লুকিয়ে"], answerIndex: 0, explanation: "ব্যবহারকারীর browser পরিবর্তনযোগ্য; sensitive permission server-এ যাচাই করতে হয়।" }) },
      { title: "Performance ও delivery", objectives: ["প্রথমে bottleneck মাপা", "পরিবর্তনের ফল পুনরায় যাচাই"], tools: ["performance profile", "release checklist"], steps: ["ব্যবহারকারীর প্রধান কাজের baseline মাপো।", "সবচেয়ে বড় bottleneck একবারে একটি করে ঠিক করো।", "target device-এ quality ও accessibility যাচাই করে release note লেখো।"], example: (skill) => `${skill} project-এ অনুমান করে optimize না করে ধীর ধাপটি মেপে তারপর পরিবর্তন করো।`, practice: (skill) => `${skill} কাজের জন্য একটি baseline, একটি সম্ভাব্য bottleneck এবং একটি release check নির্ধারণ করো।`, quiz: (skill) => ({ question: `${skill} performance উন্নত করার আগে কী করা উচিত?`, options: ["Baseline মাপা", "সব code একসঙ্গে বদলানো", "test বাদ দেওয়া"], answerIndex: 0, explanation: "Baseline ছাড়া উন্নতি হয়েছে কি না বোঝা যায় না।" }) },
    ],
  },
  design: {
    beginner: [
      { title: "উদ্দেশ্য ও audience", objectives: ["design-এর একটিমাত্র প্রধান কাজ বলা", "কাদের জন্য তৈরি তা নির্ধারণ"], tools: ["brief", "সাধারণ user journey"], steps: ["একটি বাক্যে কাজের লক্ষ্য লেখো।", "audience-এর একটি বাস্তব প্রয়োজন লেখো।", "কোন তথ্য আগে দেখা দরকার তা ঠিক করো।"], example: (skill) => `${skill} কাজে poster হলে এক নজরে offer ও তারিখ বোঝা—এটাই প্রথম visual goal হতে পারে।`, practice: (skill) => `${skill} project-এর জন্য audience, goal এবং প্রথমে দেখা উচিত এমন একটি তথ্য লিখো।`, quiz: (skill) => ({ question: `${skill} design শুরুতে সবচেয়ে জরুরি সিদ্ধান্ত কোনটি?`, options: ["ব্যবহারকারী ও কাজের লক্ষ্য", "সব decoration", "অপ্রয়োজনীয় animation"], answerIndex: 0, explanation: "Audience ও লক্ষ্য ঠিক হলে hierarchy ও visual choice যুক্তিসঙ্গত হয়।" }) },
      { title: "Hierarchy ও পাঠযোগ্যতা", objectives: ["শিরোনাম, supporting text ও action আলাদা করা", "contrast ও line length যাচাই"], tools: ["type scale", "contrast check"], steps: ["প্রধান শিরোনামকে সবচেয়ে দৃশ্যমান করো।", "সহায়ক তথ্যের ওজন কমাও।", "ছোট screen ও grayscale-এ পড়ে কি না পরীক্ষা করো।"], example: (skill) => `${skill} layout-এ একটি প্রধান heading, সংক্ষিপ্ত detail এবং স্পষ্ট next action রাখো।`, practice: (skill) => `${skill} design-এ তিন স্তরের text hierarchy বানিয়ে mobile width-এ পড়ে দেখো।`, quiz: (skill) => ({ question: `${skill} layout-এ hierarchy যাচাইয়ের সহজ উপায় কী?`, options: ["কোন তথ্য আগে চোখে পড়ে দেখা", "সব text একই size করা", "সব item লুকানো"], answerIndex: 0, explanation: "Hierarchy নির্ধারণ করে ব্যবহারকারী কোন তথ্য আগে পায়।" }) },
    ],
    intermediate: [
      { title: "Grid, spacing ও reusable system", objectives: ["consistent spacing বেছে নেওয়া", "reusable style token তৈরি"], tools: ["grid", "spacing scale"], steps: ["content-এর width ও alignment নির্ধারণ করো।", "ছোট spacing scale বেছে নাও।", "দুইটি screen-এ একই নিয়ম প্রয়োগ করে consistency দেখো।"], example: (skill) => `${skill} project-এ একই margin ও type scale ব্যবহার করলে বিভিন্ন screen একই product-এর অংশ মনে হয়।`, practice: (skill) => `${skill} জন্য একটি 4-step spacing scale বানিয়ে দুইটি sample layout-এ প্রয়োগ করো।`, quiz: (skill) => ({ question: `${skill} design token-এর লাভ কী?`, options: ["screen জুড়ে consistency", "প্রতিটি page আলাদা করা", "text পড়া বন্ধ করা"], answerIndex: 0, explanation: "Reusable token repeated choices কমায় ও interface consistent রাখে।" }) },
      { title: "Prototype ও usability review", objectives: ["প্রধান user flow clickable করা", "পর্যবেক্ষণ থেকে নির্দিষ্ট পরিবর্তন নেওয়া"], tools: ["prototype", "task script"], steps: ["একটি user task বেছে নাও।", "শুরু থেকে সাফল্য পর্যন্ত screen যুক্ত করো।", "কোথায় দ্বিধা হচ্ছে তা পর্যবেক্ষণ করে একটি পরিবর্তন পরীক্ষা করো।"], example: (skill) => `${skill} prototype-এ test participant-কে কাজটি বলো, কী করতে হবে তা বোঝানোর বদলে পর্যবেক্ষণ করো।`, practice: (skill) => `${skill} design-এর জন্য একটি 3-step prototype flow ও একটি usability প্রশ্ন লেখো।`, quiz: (skill) => ({ question: `${skill} prototype test-এ কোন আচরণ নথিবদ্ধ করা জরুরি?`, options: ["ব্যবহারকারী কোথায় থামে বা ভুল করে", "শুধু designer-এর পছন্দ", "ব্যবহারকারীর password"], answerIndex: 0, explanation: "দ্বিধা বা ভুলের জায়গা flow উন্নত করার বাস্তব সংকেত।" }) },
    ],
    advanced: [
      { title: "Design system ও accessibility", objectives: ["component-এর state সংজ্ঞায়িত করা", "keyboard ও contrast পরীক্ষা"], tools: ["component matrix", "accessibility checklist"], steps: ["default, focus, disabled ও error state তালিকা করো।", "keyboard দিয়ে সব action চালাও।", "contrast, label ও screen-reader name যাচাই করো।"], example: (skill) => `${skill} interface-এ শুধু রঙ দিয়ে error বোঝিও না; text ও icon দিয়ে state স্পষ্ট করো।`, practice: (skill) => `${skill} component-এর চারটি state এবং keyboard test checklist বানাও।`, quiz: (skill) => ({ question: `${skill} component-এ focus state কেন দরকার?`, options: ["keyboard ব্যবহারকারীকে অবস্থান জানাতে", "শুধু decoration-এর জন্য", "কারণ screen ছোট"], answerIndex: 0, explanation: "Visible focus keyboard navigation-এর অবস্থান জানায়।" }) },
      { title: "Design critique ও iteration", objectives: ["feedback-কে goal-এর সঙ্গে মেলানো", "প্রভাব অনুযায়ী iteration বেছে নেওয়া"], tools: ["design rationale", "issue log"], steps: ["প্রতিটি সিদ্ধান্তের কারণ লিখো।", "feedback-কে usability, consistency বা brand-এর সঙ্গে যুক্ত করো।", "প্রভাব ও effort দেখে পরের iteration বেছে নাও।"], example: (skill) => `${skill} design review-তে 'পছন্দ নয়' বদলে কোন user task ব্যাহত হচ্ছে তা জিজ্ঞেস করো।`, practice: (skill) => `${skill} mockup-এর জন্য তিনটি evidence-based critique ও একটি iteration priority লেখো।`, quiz: (skill) => ({ question: `${skill} design feedback কীভাবে ব্যবহার করা উচিত?`, options: ["user goal-এর প্রমাণের সঙ্গে মিলিয়ে", "সব feedback অন্ধভাবে", "কোনো কারণ ছাড়া"], answerIndex: 0, explanation: "Goal-ভিত্তিক feedback user outcome উন্নত করে, ব্যক্তিগত পছন্দের বাইরে।" }) },
    ],
  },
  content: {
    beginner: [
      { title: "Audience, উদ্দেশ্য ও মূল বার্তা", objectives: ["কার জন্য লিখছ তা নির্ধারণ", "একটি প্রধান বার্তা স্পষ্ট করা"], tools: ["brief", "outline"], steps: ["পাঠকের প্রয়োজন লিখো।", "একটি sentence-এ মূল বার্তা লেখো।", "যে তথ্য বার্তাকে সমর্থন করে শুধু সেটি রাখো।"], example: (skill) => `${skill} content শুরুতে পাঠক কী জানতে বা করতে চান তা নির্দিষ্ট করো।`, practice: (skill) => `${skill} topic নিয়ে audience, মূল বার্তা ও একটি supporting fact লিখে 80 শব্দের draft তৈরি করো।`, quiz: (skill) => ({ question: `${skill} content-এর প্রথম খসড়ার আগে কোনটি ঠিক করা উচিত?`, options: ["Audience ও উদ্দেশ্য", "শেষের decoration", "অপ্রাসঙ্গিক keyword"], answerIndex: 0, explanation: "Audience ও উদ্দেশ্য tone এবং তথ্য নির্বাচনকে চালিত করে।" }) },
      { title: "Outline ও পরিষ্কার ভাষা", objectives: ["তথ্যকে ক্রমানুসারে সাজানো", "ছোট ও অর্থপূর্ণ বাক্য লেখা"], tools: ["outline", "read-aloud review"], steps: ["শুরু, মাঝ ও শেষের তিনটি point লেখো।", "প্রতি paragraph-এ একটি idea রাখো।", "জোরে পড়ে অস্পষ্ট বাক্য সরল করো।"], example: (skill) => `${skill} guide-এ আগে context, তারপর action, শেষে check-result সাজালে পাঠক সহজে অনুসরণ করতে পারেন।`, practice: (skill) => `${skill} বিষয়ের একটি 5-point outline বানিয়ে প্রতিটি point-এ একটি করে বাক্য লেখো।`, quiz: (skill) => ({ question: `${skill} guide-এ একটি paragraph-এ সাধারণত কী থাকা উচিত?`, options: ["একটি কেন্দ্রীয় idea", "অনেক সম্পর্কহীন বিষয়", "শুধু jargon"], answerIndex: 0, explanation: "একটি কেন্দ্রীয় idea paragraph-কে সহজে scan ও বোঝা যায়।" }) },
    ],
    intermediate: [
      { title: "Story structure ও evidence", objectives: ["claim ও evidence আলাদা করা", "reader-এর প্রশ্নের উত্তর সাজানো"], tools: ["story arc", "source checklist"], steps: ["সমস্যা বা প্রশ্ন দিয়ে শুরু করো।", "প্রতিটি claim-এর পাশে evidence লিখো।", "উপসংহারে পাঠকের next step বলো।"], example: (skill) => `${skill} presentation-এ একটি claim দিলে তার পাশে উদাহরণ বা উৎস দাও; শুধু বড় দাবি কোরো না।`, practice: (skill) => `${skill} content-এর একটি claim, দুইটি যাচাইযোগ্য supporting point ও একটি next step লিখো।`, quiz: (skill) => ({ question: `${skill} content-এ factual claim-এর পাশে কী থাকা উচিত?`, options: ["যাচাইযোগ্য evidence", "শুধু জোরালো adjective", "অজানা ব্যক্তিগত তথ্য"], answerIndex: 0, explanation: "Evidence পাঠকের আস্থা বাড়ায় এবং ভুল দাবি কমায়।" }) },
      { title: "Revision, tone ও accessibility", objectives: ["draft সম্পাদনা করে repetition কমানো", "বিভিন্ন পাঠকের জন্য সহজলভ্য করা"], tools: ["revision checklist", "plain-language review"], steps: ["মূল বার্তা না বদলে অপ্রয়োজনীয় বাক্য কেটে দাও।", "শিরোনাম ও list দিয়ে স্ক্যান সহজ করো।", "link text, caption ও plain-language check করো।"], example: (skill) => `${skill} post-এ 'এখানে click করুন' না লিখে link কোথায় নিয়ে যায় তা বলো।`, practice: (skill) => `${skill} draft থেকে একটি অস্পষ্ট বাক্য, একটি repeated idea এবং একটি accessibility উন্নতি চিহ্নিত করো।`, quiz: (skill) => ({ question: `${skill} content-এ descriptive link text কেন ভালো?`, options: ["গন্তব্য বোঝায়", "লেখা লুকায়", "সব link একই করে"], answerIndex: 0, explanation: "Descriptive link পাঠককে link খোলার আগেই গন্তব্য বুঝতে সাহায্য করে।" }) },
    ],
    advanced: [
      { title: "Content system ও editorial standard", objectives: ["template ও quality check নির্ধারণ", "অনুমোদন ও update owner স্থির করা"], tools: ["style guide", "content inventory"], steps: ["প্রতিটি content type-এর required field লিখো।", "source, review date ও owner নথিবদ্ধ করো।", "কোন তথ্য stale হলে update হবে তা নির্ধারণ করো।"], example: (skill) => `${skill} knowledge page-এ owner ও last-reviewed date রাখলে পুরোনো নির্দেশ দ্রুত শনাক্ত করা যায়।`, practice: (skill) => `${skill} এর একটি content template-এ title, audience, evidence, owner ও review date যোগ করো।`, quiz: (skill) => ({ question: `${skill} content system-এ review date রাখার উদ্দেশ্য কী?`, options: ["তথ্য পুরোনো হয়েছে কি না বোঝা", "পাঠককে গোপন রাখা", "লেখা বাড়ানো"], answerIndex: 0, explanation: "Review date content maintenance-এর সময় নির্ধারণে সাহায্য করে।" }) },
      { title: "Performance review ও responsible publishing", objectives: ["সাফল্যের উপযুক্ত signal বেছে নেওয়া", "privacy ও accuracy যাচাই"], tools: ["measurement plan", "publication checklist"], steps: ["content-এর উদ্দেশ্যের সঙ্গে একটি metric মেলাও।", "ব্যক্তিগত data বা unsupported claim সরাও।", "ফল দেখে পরবর্তী পরিবর্তন নথিবদ্ধ করো।"], example: (skill) => `${skill} guide-এর জন্য শুধু views নয়, পাঠক task শেষ করতে পারছেন কি না সেটিও বিবেচনা করো।`, practice: (skill) => `${skill} content-এর একটি metric, privacy check এবং improvement decision rule লেখো।`, quiz: (skill) => ({ question: `${skill} প্রকাশের আগে কোন যাচাইটি বাদ দেওয়া যাবে না?`, options: ["তথ্যের সত্যতা ও privacy", "শুধু font size", "নকল attribution"], answerIndex: 0, explanation: "Accuracy ও privacy যাচাই প্রকাশের মৌলিক দায়িত্ব।" }) },
    ],
  },
  finance: {
    beginner: [
      { title: "লক্ষ্য, আয় ও ব্যয় চেনা", objectives: ["প্রয়োজন ও ইচ্ছার খরচ আলাদা করা", "একটি সহজ baseline তৈরি"], tools: ["কাল্পনিক budget sheet", "খরচের শ্রেণি"], steps: ["শুধু নমুনা সংখ্যায় আয় লিখো।", "নিয়মিত ও পরিবর্তনশীল ব্যয় ভাগ করো।", "মোট ব্যয় আয়ের চেয়ে বেশি কি না হিসাব করো।"], example: (skill) => `${skill} অনুশীলনে বাস্তব account না দিয়ে কাল্পনিক মাসিক budget দিয়ে হিসাব শিখো।`, practice: (skill) => `${skill} এর জন্য 3টি কাল্পনিক আয়/ব্যয় line নিয়ে balance হিসাব করো; কোনো real account তথ্য দিও না।`, quiz: (skill) => ({ question: `${skill} শেখার প্রথম অনুশীলনে কোন data ব্যবহার নিরাপদ?`, options: ["কাল্পনিক নমুনা data", "কারও password বা bank details", "অন্যের private statement"], answerIndex: 0, explanation: "শিক্ষার জন্য fictional data যথেষ্ট এবং ব্যক্তিগত তথ্য প্রকাশের ঝুঁকি নেই।" }) },
      { title: "ঝুঁকি ও জরুরি তহবিল", objectives: ["সম্ভাব্য ক্ষতি চিহ্নিত করা", "ঝুঁকি সহনশীলতা বোঝা"], tools: ["risk checklist", "scenario worksheet"], steps: ["লক্ষ্য ও সময়সীমা লিখো।", "খারাপ পরিস্থিতির সম্ভাব্য প্রভাব তালিকা করো।", "জরুরি সঞ্চয় ও প্রয়োজনীয় খরচ আলাদা করো।"], example: (skill) => `${skill} সিদ্ধান্তে লাভের পাশাপাশি ক্ষতির সম্ভাবনা ও প্রয়োজনীয় emergency reserve বিবেচনা করো।`, practice: (skill) => `${skill} জন্য একটি কাল্পনিক ঝুঁকি scenario, সম্ভাব্য ক্ষতি এবং প্রতিরোধের একটি পদক্ষেপ লেখো।`, quiz: (skill) => ({ question: `${skill} ঝুঁকি বুঝতে কোন দিকটি দেখা দরকার?`, options: ["ক্ষতি হলে কী প্রভাব পড়বে", "শুধু সম্ভাব্য লাভ", "অন্যের নিশ্চয়তা"], answerIndex: 0, explanation: "সিদ্ধান্তে সম্ভাব্য ক্ষতি ও নিজের পরিস্থিতি দুটোই বিবেচ্য।" }) },
    ],
    intermediate: [
      { title: "Scenario ও তুলনা", objectives: ["একাধিক অনুমান তুলনা করা", "খরচ ও সময়সীমা হিসাব"], tools: ["scenario table", "calculator"], steps: ["প্রতিটি scenario-তে একই input রাখো।", "ফল, খরচ ও অনিশ্চয়তা পাশাপাশি লেখো।", "কোন অনুমান বদলালে ফল বদলায় তা চিহ্নিত করো।"], example: (skill) => `${skill} comparison-এ একটি variable বদলে অন্যগুলো একই রাখলে পার্থক্য বোঝা সহজ হয়।`, practice: (skill) => `${skill} নিয়ে দুইটি fictional scenario তুলনা করো; কোন অনুমান সবচেয়ে বেশি ফল বদলেছে তা দেখাও।`, quiz: (skill) => ({ question: `${skill} scenario তুলনায় ন্যায্য comparison-এর জন্য কী করতে হয়?`, options: ["একবারে একটি assumption বদলানো", "সব input একসঙ্গে বদলানো", "ফল না লিখে সিদ্ধান্ত"], answerIndex: 0, explanation: "একটি assumption বদলালে কোন factor ফলকে প্রভাবিত করেছে তা বোঝা যায়।" }) },
      { title: "রেকর্ড ও সিদ্ধান্তের সীমা", objectives: ["অনুমানকে fact থেকে আলাদা করা", "শিক্ষামূলক বিশ্লেষণকে ব্যক্তিগত পরামর্শ না ভাবা"], tools: ["decision log", "source notes"], steps: ["data source ও তারিখ লিখো।", "যা জানা নেই তা স্পষ্টভাবে চিহ্নিত করো।", "বড় সিদ্ধান্তে যোগ্য পেশাদারের পরামর্শের প্রয়োজন আছে কি না বিবেচনা করো।"], example: (skill) => `${skill} calculator কেবল input অনুযায়ী হিসাব দেখায়; ভবিষ্যৎ ফল নিশ্চিত করে না।`, practice: (skill) => `${skill} সিদ্ধান্তের জন্য একটি assumption, একটি অজানা বিষয় ও যাচাইয়ের উৎস লিখো।`, quiz: (skill) => ({ question: `${skill} calculator-এর result কী হিসেবে দেখা উচিত?`, options: ["শিক্ষামূলক estimate", "নিশ্চিত লাভ", "ব্যক্তিগত আর্থিক নিশ্চয়তা"], answerIndex: 0, explanation: "Calculator নির্দিষ্ট input-এর estimate; market বা ব্যক্তিগত ফল নিশ্চয়তা দেয় না।" }) },
    ],
    advanced: [
      { title: "Sensitivity ও loss limit", objectives: ["সম্ভাব্য downside পরিমাপ", "আগে থেকে stop condition স্থির করা"], tools: ["sensitivity table", "paper-only log"], steps: ["মূল scenario-এর input লিখো।", "একটি unfavorable পরিবর্তনে ফল কী হয় হিসাব করো।", "শিক্ষামূলক simulation-এ stop threshold নথিবদ্ধ করো।"], example: (skill) => `${skill} paper exercise-এ actual money ছাড়া সম্ভাব্য drawdown মেপে সীমা বোঝো।`, practice: (skill) => `${skill} এর জন্য fictional starting amount ও তিনটি downside case তুলনা করো; real trade কোরো না।`, quiz: (skill) => ({ question: `${skill} risk exercise-এ loss limit কখন ঠিক করা উচিত?`, options: ["simulation শুরুর আগে", "ক্ষতির পরে আবেগে", "কখনোই নয়"], answerIndex: 0, explanation: "আগে নির্ধারিত সীমা আবেগনির্ভর ঝুঁকি কমাতে সাহায্য করে।" }) },
      { title: "Audit, bias ও responsible choice", objectives: ["data limitation চিহ্নিত করা", "নিজস্ব bias নথিবদ্ধ করা"], tools: ["assumption audit", "reflection log"], steps: ["source ও sample size নোট করো।", "যে প্রমাণ তোমার ধারণার বিপরীত তা খুঁজো।", "ফলকে নিশ্চিত ভবিষ্যদ্বাণী হিসেবে উপস্থাপন কোরো না।"], example: (skill) => `${skill} analysis-এ পুরোনো data বা ছোট sample ভুল আত্মবিশ্বাস তৈরি করতে পারে।`, practice: (skill) => `${skill} fictional report-এ দুটি limitation এবং একটি counter-evidence লেখো।`, quiz: (skill) => ({ question: `${skill} analysis-এ conflicting evidence পেলে কী করা উচিত?`, options: ["তাকে নথিবদ্ধ ও বিবেচনা করা", "লুকিয়ে ফেলা", "নিশ্চিত দাবি করা"], answerIndex: 0, explanation: "ভিন্ন evidence উল্লেখ করলে সিদ্ধান্তের সীমা পরিষ্কার হয়।" }) },
    ],
  },
  cyber: {
    beginner: [
      { title: "ব্যক্তিগত তথ্য ও নিরাপদ অভ্যাস", objectives: ["sensitive data চেনা", "শক্তিশালী unique password-এর ধারণা"], tools: ["fictional examples", "privacy checklist"], steps: ["কোন তথ্য পরিচয় বা account খুলতে পারে তা চিহ্নিত করো।", "প্রতিটি service-এ আলাদা password ও MFA ব্যবহারের কথা শিখো।", "কোনো বাস্তব password এই workspace-এ লিখো না।"], example: (skill) => `${skill} শেখার সময় শুধু sample phrase ব্যবহার করো; বাস্তব credential কখনো checker-এ দিও না।`, practice: (skill) => `${skill} এর একটি privacy checklist বানাও যাতে password, recovery ও MFA-এর নিরাপদ ধাপ থাকে।`, quiz: (skill) => ({ question: `${skill} practice-এ কোনটি কখনো লিখবে না?`, options: ["নিজের বাস্তব password", "কাল্পনিক example", "নিরাপত্তা checklist"], answerIndex: 0, explanation: "বাস্তব credential জমা বা শেয়ার করলে account ঝুঁকিতে পড়তে পারে।" }) },
      { title: "Phishing চিনে রিপোর্ট করা", objectives: ["sender, link ও urgency যাচাই", "official channel দিয়ে নিশ্চিত হওয়া"], tools: ["fictional message", "reporting checklist"], steps: ["sender address ও context মিলিয়ে দেখো।", "link-এ click না করে official app/site নিজে খোলো।", "সন্দেহজনক message platform-এর report feature-এ পাঠাও।"], example: (skill) => `${skill} awareness-এ 'জরুরি account বন্ধ' লেখা message-এ link না খুলে official site থেকে status দেখো।`, practice: (skill) => `${skill} একটি fictional suspicious message-এ তিনটি warning sign চিহ্নিত করো; কোনো real link ব্যবহার কোরো না।`, quiz: (skill) => ({ question: `${skill} এ সন্দেহজনক login link পেলে নিরাপদ প্রথম পদক্ষেপ কী?`, options: ["Official address নিজে লিখে খোলা", "Link-এ password দেওয়া", "Message forward করে সবাইকে পাঠানো"], answerIndex: 0, explanation: "Official address সরাসরি খোলা link spoofing-এর ঝুঁকি এড়ায়।" }) },
    ],
    intermediate: [
      { title: "Threat model ও account recovery", objectives: ["সম্পদ, সম্ভাব্য হুমকি ও প্রতিরোধ তালিকাভুক্ত করা", "recovery path নিরাপদ করা"], tools: ["threat checklist", "MFA options"], steps: ["কোন account বা data গুরুত্বপূর্ণ তা লিখো।", "কীভাবে হারাতে বা চুরি হতে পারে ভাবো।", "MFA, recovery code ও software update পরিকল্পনা করো।"], example: (skill) => `${skill} exercise-এ একটি student email account-এর জন্য device loss ও phishing scenario লিখে প্রতিরোধ ঠিক করো।`, practice: (skill) => `${skill} এর জন্য একটি fictional account-এর asset, threat ও তিনটি defensive control টেবিলে লেখো।`, quiz: (skill) => ({ question: `${skill} threat model-এর কাজে কোন অংশটি দরকার?`, options: ["Asset ও threat-এর সঙ্গে control মেলানো", "অন্যের account পরীক্ষা", "গোপনে প্রবেশের ধাপ"], answerIndex: 0, explanation: "Defensive threat model ঝুঁকি বুঝে উপযুক্ত control বেছে নিতে সাহায্য করে।" }) },
      { title: "Safe browsing ও device hygiene", objectives: ["update ও permission পর্যালোচনা", "backup ও recovery যাচাই"], tools: ["device checklist", "official update settings"], steps: ["OS ও app update status দেখো।", "অপ্রয়োজনীয় permission বন্ধ করো।", "backup-এর encrypted recovery path পরীক্ষা করো।"], example: (skill) => `${skill} routine-এ official store থেকে update নিয়ে, app permissions সময়ে সময়ে পর্যালোচনা করো।`, practice: (skill) => `${skill} এর একটি device checklist-এ update, screen lock, backup ও permission-এর status যোগ করো।`, quiz: (skill) => ({ question: `${skill} device hygiene-এ update কোথা থেকে নেওয়া ভালো?`, options: ["Official update channel", "অজানা attachment", "বন্ধুর পাঠানো executable"], answerIndex: 0, explanation: "Official channel update-এর উৎস যাচাই ও integrity বজায় রাখে।" }) },
    ],
    advanced: [
      { title: "Incident response ও evidence", objectives: ["incident হলে account isolate করা", "প্রমাণ নষ্ট না করে report করা"], tools: ["incident checklist", "official support channel"], steps: ["প্রভাবিত account/device থেকে session বন্ধ করো।", "বিশ্বস্ত device দিয়ে password reset ও MFA চালু করো।", "তারিখ/বার্তা সংরক্ষণ করে official support-এ report করো।"], example: (skill) => `${skill} response-এ account compromise সন্দেহ হলে attacker-এর সঙ্গে যোগাযোগ নয়; official recovery process ব্যবহার করো।`, practice: (skill) => `${skill} একটি fictional incident-এর জন্য safe first response, evidence note ও notification plan লেখো।`, quiz: (skill) => ({ question: `${skill} incident response-এ প্রথম অগ্রাধিকার কী?`, options: ["ক্ষতি সীমিত ও account সুরক্ষিত করা", "সন্দেহভাজনকে আক্রমণ করা", "password প্রকাশ করা"], answerIndex: 0, explanation: "প্রথমে access সীমিত ও account recovery করলে ক্ষতি কমে।" }) },
      { title: "Privacy review ও responsible disclosure", objectives: ["সর্বনিম্ন data সংগ্রহের নীতি বোঝা", "অনুমোদিত channel-এ সমস্যা জানানো"], tools: ["data-flow map", "responsible report template"], steps: ["কোন data কোথায় যায় তা মানচিত্র করো।", "যে data দরকার নেই তা কমানোর প্রস্তাব দাও।", "নিজের অনুমোদিত scope-এর বাইরে পরীক্ষা না করে responsible channel-এ রিপোর্ট করো।"], example: (skill) => `${skill} learning project-এ sample data নাও এবং real account বা system পরীক্ষা কোরো না।`, practice: (skill) => `${skill} একটি mock app-এর data-flow map থেকে একটি privacy risk ও প্রতিরোধ লিখো।`, quiz: (skill) => ({ question: `${skill} অনুশীলন কোন সীমায় থাকা উচিত?`, options: ["নিজস্ব বা অনুমোদিত sample environment", "অনুমতি ছাড়া third-party system", "অন্যের account"], answerIndex: 0, explanation: "Cyber practice কেবল নিজের বা স্পষ্টভাবে অনুমোদিত environment-এ হওয়া উচিত।" }) },
    ],
  },
  media: {
    beginner: [
      { title: "আইডিয়া থেকে storyboard", objectives: ["একটি নির্দিষ্ট audience ও উদ্দেশ্য বেছে নেওয়া", "শুরু-মাঝ-শেষে দৃশ্য সাজানো"], tools: ["shot list", "storyboard grid"], steps: ["একটি এক বাক্যের premise লেখো।", "শুরু, মূল তথ্য ও শেষের action ঠিক করো।", "প্রতিটি দৃশ্যের জন্য ছবি ও audio note দাও।"], example: (skill) => `${skill} ভিডিওতে প্রতি shot যেন একটি তথ্য দেয়; একই কথা বারবার দেখিও না।`, practice: (skill) => `${skill} নিয়ে 4-shot storyboard লেখো: দৃশ্য, voiceover এবং transition।`, quiz: (skill) => ({ question: `${skill} storyboard-এর উপকার কী?`, options: ["শুটের আগে দৃশ্যের ক্রম পরিষ্কার করা", "ফাইল মুছে ফেলা", "analytics বানিয়ে ফেলা"], answerIndex: 0, explanation: "Storyboard আগে থেকেই sequence ও প্রয়োজনীয় shot নির্ধারণ করে।" }) },
      { title: "কাট, rhythm ও sound", objectives: ["দৃশ্যের অপ্রয়োজনীয় অংশ চেনা", "শ্রবণযোগ্য sound level বজায় রাখা"], tools: ["timeline", "headphones"], steps: ["প্রতিটি clip-এর in/out point চিহ্নিত করো।", "বাক্য বা action শেষ হওয়ার পর cut করো।", "dialogue স্পষ্ট রেখে background music নিচু রাখো।"], example: (skill) => `${skill} edit-এ transition-এর চেয়ে clip-এর rhythm ও পরিষ্কার audio বেশি গুরুত্বপূর্ণ।`, practice: (skill) => `${skill} একটি 20-second fictional timeline-এর clip order ও audio level plan লেখো।`, quiz: (skill) => ({ question: `${skill} video-তে dialogue-এর সময় music কেমন রাখা উচিত?`, options: ["কথা স্পষ্ট শোনা যায় এমন নিচু level", "কথার চেয়ে জোরে", "সবসময় mute"], answerIndex: 0, explanation: "Music যেন কথাকে ঢেকে না দেয়, সে জন্য relative level ঠিক রাখতে হয়।" }) },
    ],
    intermediate: [
      { title: "Caption, pacing ও accessibility", objectives: ["caption যথাসময়ে মিলানো", "দ্রুত দৃশ্যেও পাঠযোগ্যতা রাখা"], tools: ["caption editor", "mobile preview"], steps: ["কথা শুনে নির্ভুল caption লিখো।", "প্রতি line-এ সংক্ষিপ্ত text রাখো।", "mobile screen-এ contrast ও timing পরীক্ষা করো।"], example: (skill) => `${skill} short video-তে caption text safe area-র ভেতরে রাখো যাতে interface overlay ঢেকে না দেয়।`, practice: (skill) => `${skill} script-এর 15-second অংশকে 3টি readable caption segment-এ ভাগ করো।`, quiz: (skill) => ({ question: `${skill} caption review-এ কোনটি পরীক্ষা করা উচিত?`, options: ["timing ও mobile readability", "শুধু file size", "caption পুরো screen ঢাকে কি না"], answerIndex: 0, explanation: "সঠিক timing ও ছোট screen-এ পড়া caption-এর মৌলিক শর্ত।" }) },
      { title: "Export ও asset management", objectives: ["target screen অনুযায়ী aspect ratio বেছে নেওয়া", "source file ও export আলাদা রাখা"], tools: ["export preset", "asset folder"], steps: ["destination-এর aspect ratio ঠিক করো।", "resolution ও audio check করো।", "source, licensed assets ও final export আলাদা নামে রাখো।"], example: (skill) => `${skill} upload-এর আগে preview-তে crop, spelling ও sound পরীক্ষা করো।`, practice: (skill) => `${skill} একটি 9:16 clip-এর export checklist লিখে source/final নাম ঠিক করো।`, quiz: (skill) => ({ question: `${skill} export-এর আগে সবচেয়ে দরকারি review কী?`, options: ["crop, spelling ও sound preview", "শুধু file name", "preview বাদ দেওয়া"], answerIndex: 0, explanation: "শেষ preview-তে content ও technical সমস্যাগুলো ধরা পড়ে।" }) },
    ],
    advanced: [
      { title: "Series format ও playlist", objectives: ["পর্বগুলোর শেখার progression সাজানো", "consistent title ও metadata রাখা"], tools: ["series outline", "playlist plan"], steps: ["একটি series promise লিখো।", "সহজ থেকে জটিল ক্রমে episode সাজাও।", "প্রতিটি episode-এ title, summary ও next step যুক্ত করো।"], example: (skill) => `${skill} series-এ playlist order যেন দর্শককে পরের শেখার ধাপে নিয়ে যায়।`, practice: (skill) => `${skill} বিষয়ের 5-episode playlist, episode objective ও পরবর্তী link লেখো।`, quiz: (skill) => ({ question: `${skill} playlist-এর episode order কেমন হওয়া উচিত?`, options: ["লক্ষ্য অনুযায়ী ধাপে ধাপে", "সম্পূর্ণ এলোমেলো", "শুধু জনপ্রিয়তা অনুযায়ী"], answerIndex: 0, explanation: "ক্রমবদ্ধ playlist দর্শককে পূর্বজ্ঞান থেকে পরের ধারণায় নিয়ে যায়।" }) },
      { title: "Analytics ও iteration", objectives: ["views-এর বাইরে retention signal বোঝা", "একটি evidence-based পরিবর্তন পরীক্ষা"], tools: ["fictional analytics table", "iteration log"], steps: ["reach, watch time ও completion আলাদা করো।", "কোথায় audience drop-off হচ্ছে দেখো।", "একবারে একটি opening বা pacing পরিবর্তন test করো।"], example: (skill) => `${skill} analytics-এ ছোট sample হলে সিদ্ধান্তকে নিশ্চিত সত্য নয়, signal হিসেবে দেখো।`, practice: (skill) => `${skill} mock dataset থেকে একটি drop-off point ও একটি পরীক্ষাযোগ্য পরিবর্তন লেখো।`, quiz: (skill) => ({ question: `${skill} analytics দিয়ে পরিবর্তন বাছার ভালো পদ্ধতি কোনটি?`, options: ["একটি signal দেখে ছোট test চালানো", "কারণ ছাড়া সব বদলানো", "শুধু total views-কে সাফল্য ধরা"], answerIndex: 0, explanation: "একটি signal ও ছোট test কারণ-ফল বুঝতে সাহায্য করে।" }) },
    ],
  },
  research: {
    beginner: [
      { title: "প্রশ্ন, উৎস ও যাচাই", objectives: ["খোলা প্রশ্নকে নির্দিষ্ট করা", "উৎসের তারিখ ও কর্তৃত্ব পরীক্ষা"], tools: ["research question", "source log"], steps: ["একটি নির্দিষ্ট প্রশ্ন লেখো।", "প্রাথমিক ও দ্বিতীয় উৎস আলাদা করো।", "তারিখ, লেখক ও দাবির প্রমাণ নোট করো।"], example: (skill) => `${skill} নিয়ে একটি claim পেলে অন্য স্বাধীন উৎস দিয়ে মিলিয়ে দেখো।`, practice: (skill) => `${skill} বিষয়ে দুইটি উৎসের তারিখ, লেখক ও একই দাবিতে মিল/অমিল নথিবদ্ধ করো।`, quiz: (skill) => ({ question: `${skill} research-এ source যাচাইয়ের কোনটি জরুরি?`, options: ["লেখক, তারিখ ও evidence", "শুধু শিরোনাম", "share count"], answerIndex: 0, explanation: "লেখক, তারিখ ও প্রমাণ উৎসের নির্ভরযোগ্যতা মূল্যায়নে সাহায্য করে।" }) },
      { title: "তথ্য সাজানো ও claim সীমা", objectives: ["পর্যবেক্ষণ ও অনুমান আলাদা করা", "যা জানা নেই তা স্পষ্ট লেখা"], tools: ["evidence table", "note cards"], steps: ["প্রতিটি source থেকে একটি claim নাও।", "তার পাশে evidence ও limitation লিখো।", "ফলকে evidence-এর চেয়ে বড় করে বলো না।"], example: (skill) => `${skill} report-এ correlation দেখলেই causation বলা যায় না।`, practice: (skill) => `${skill} বিষয়ে একটি observation, একটি inference এবং একটি অনিশ্চয়তা আলাদা করে লেখো।`, quiz: (skill) => ({ question: `${skill} research-এ correlation থেকে কী নিশ্চিত হয়?`, options: ["শুধু সম্পর্ক দেখা গেছে, কারণ প্রমাণ নয়", "একটি ঘটনা অন্যটির কারণ", "সব ক্ষেত্রে একই ফল"], answerIndex: 0, explanation: "Correlation একা causation প্রমাণ করে না।" }) },
    ],
    intermediate: [
      { title: "Comparison ও pattern", objectives: ["একই মানদণ্ডে উৎস তুলনা", "pattern-এর বিকল্প ব্যাখ্যা খোঁজা"], tools: ["comparison matrix", "coding tags"], steps: ["তুলনার মানদণ্ড আগে স্থির করো।", "প্রতিটি source-এ একই মানদণ্ড প্রয়োগ করো।", "যে উদাহরণ pattern-এর সঙ্গে মেলে না তা খুঁজে দেখো।"], example: (skill) => `${skill} comparison-এ ভিন্ন সময়ের data মেশালে trend ভুল বোঝা যেতে পারে।`, practice: (skill) => `${skill} জন্য তিনটি source-কে একই দুইটি criteria-তে score করে limitation লেখো।`, quiz: (skill) => ({ question: `${skill} pattern যাচাইয়ে counterexample কেন খুঁজবে?`, options: ["অতিরঞ্জিত conclusion ঠেকাতে", "আগের data মুছতে", "source কমাতে"], answerIndex: 0, explanation: "Counterexample conclusion কতদূর সত্য তা সীমাবদ্ধ করতে সাহায্য করে।" }) },
      { title: "সারসংক্ষেপ ও reproducible notes", objectives: ["method ও source সংরক্ষণ", "অন্য কেউ একই ধাপ অনুসরণ করতে পারে এমন নোট লেখা"], tools: ["research log", "citation list"], steps: ["search terms ও date লিখো।", "কোন source বাদ দিলে কেন তা নোট করো।", "দাবির পাশে citation ও uncertainty যুক্ত করো।"], example: (skill) => `${skill} report-এর source log থাকলে পরে তথ্য update করা সহজ হয়।`, practice: (skill) => `${skill} একটি ছোট report-এর জন্য search terms, 3টি source ও তাদের limitation রেকর্ড করো।`, quiz: (skill) => ({ question: `${skill} research log-এ কোনটি রাখা উচিত?`, options: ["উৎস ও খোঁজার তারিখ", "শুধু final opinion", "কারও login তথ্য"], answerIndex: 0, explanation: "Source ও date থাকলে পরবর্তী যাচাই ও update সম্ভব।" }) },
    ],
    advanced: [
      { title: "Bias, sample ও uncertainty", objectives: ["sample limitation চিহ্নিত করা", "অনিশ্চয়তা পরিমিত ভাষায় জানানো"], tools: ["bias checklist", "confidence notes"], steps: ["কে বা কী sample-এ নেই তা দেখো।", "measurement bias ও missing data নোট করো।", "conclusion-এ সীমা ও uncertainty স্পষ্ট করো।"], example: (skill) => `${skill} survey-তে voluntary response থাকলে ফল পুরো population-এর প্রতিনিধি নাও হতে পারে।`, practice: (skill) => `${skill} mock study-তে দুটি sampling limitation ও তার প্রভাব লিখো।`, quiz: (skill) => ({ question: `${skill} ছোট বা biased sample থেকে কীভাবে conclusion বলা উচিত?`, options: ["সীমা উল্লেখ করে সতর্কভাবে", "সব মানুষের জন্য নিশ্চিত", "কোনো limitation ছাড়া"], answerIndex: 0, explanation: "সতর্ক ভাষা evidence-এর পরিধি অতিক্রম করা ঠেকায়।" }) },
      { title: "Evidence synthesis ও decision brief", objectives: ["বিরোধী evidence একসঙ্গে উপস্থাপন", "সিদ্ধান্তের জন্য trade-off দেখানো"], tools: ["synthesis matrix", "one-page brief"], steps: ["মিল ও অমিলের evidence আলাদা করো।", "সম্ভাব্য ব্যাখ্যা তুলনা করো।", "পরবর্তী decision, risk ও প্রয়োজনীয় data এক পাতায় দাও।"], example: (skill) => `${skill} decision brief-এ recommendation-এর সঙ্গে বিকল্প ও risk-ও উল্লেখ করো।`, practice: (skill) => `${skill} একটি প্রশ্নে দুইটি বিপরীত source নিয়ে এক-paragraph synthesis লেখো।`, quiz: (skill) => ({ question: `${skill} evidence synthesis-এর লক্ষ্য কী?`, options: ["প্রমাণের মিল-অমিল ও সীমা স্পষ্ট করা", "শুধু পছন্দের source রাখা", "অনিশ্চয়তা লুকানো"], answerIndex: 0, explanation: "Synthesis সিদ্ধান্তকে evidence ও তার সীমার সঙ্গে যুক্ত করে।" }) },
    ],
  },
  prompt: {
    beginner: [
      { title: "স্পষ্ট instruction ও context", objectives: ["কাজ, audience ও format নির্ধারণ", "একটি নির্দিষ্ট output চাওয়া"], tools: ["prompt template", "sample input"], steps: ["কী কাজ চাই তা verb দিয়ে লেখো।", "প্রয়োজনীয় context ও সীমা যোগ করো।", "output-এর format ও length বলো।"], example: (skill) => `${skill} prompt-এ 'সাহায্য করো'র বদলে audience, goal ও নির্দিষ্ট ফল লিখো।`, practice: (skill) => `${skill} এর জন্য একটি prompt লেখো যাতে role, task, context এবং output format থাকে।`, quiz: (skill) => ({ question: `${skill} prompt-কে বেশি নির্ভুল করার জন্য কোনটি যোগ করবে?`, options: ["Context ও প্রত্যাশিত format", "অস্পষ্ট শব্দ", "গোপন credential"], answerIndex: 0, explanation: "Context ও format model-কে কাজের সীমা বুঝতে সাহায্য করে।" }) },
      { title: "উদাহরণ দিয়ে ফল যাচাই", objectives: ["একটি ভালো output-এর মানদণ্ড লেখা", "sample দিয়ে output পরীক্ষা"], tools: ["rubric", "test case"], steps: ["সফল উত্তরের 2–3টি মানদণ্ড লেখো।", "একটি বাস্তবসম্মত sample input দাও।", "ফল rubric অনুযায়ী যাচাই ও সংশোধন করো।"], example: (skill) => `${skill} output-এর fact, tone ও structure আলাদা করে পরীক্ষা করো।`, practice: (skill) => `${skill} এর জন্য একটি prompt ও তিন-দফা quality rubric বানাও।`, quiz: (skill) => ({ question: `${skill} prompt result যাচাইয়ে কী ব্যবহার করা ভালো?`, options: ["আগে নির্ধারিত rubric", "শুধু উত্তর লম্বা কি না", "কোনো test নয়"], answerIndex: 0, explanation: "Rubric একই মানদণ্ডে output পর্যালোচনা করতে সাহায্য করে।" }) },
    ],
    intermediate: [
      { title: "ধাপে ভাগ ও structured output", objectives: ["জটিল কাজকে ক্রমে ভাগ", "পড়ার উপযোগী schema নির্দিষ্ট"], tools: ["step plan", "output schema"], steps: ["কাজকে আলাদা পর্যায়ে ভাগ করো।", "প্রতি পর্যায়ের input/output লিখো।", "অসম্পূর্ণ বা অনিশ্চিত অংশ কীভাবে জানাবে তা বলো।"], example: (skill) => `${skill} workflow-তে research, draft ও final review আলাদা ধাপে চাইলে যাচাই সহজ হয়।`, practice: (skill) => `${skill} কাজের জন্য 3-step prompt plan ও output field-এর নাম লেখো।`, quiz: (skill) => ({ question: `${skill} complex prompt ভাঙলে কী লাভ?`, options: ["প্রতিটি ধাপ আলাদা যাচাই করা যায়", "ভুল লুকানো যায়", "context দরকার হয় না"], answerIndex: 0, explanation: "ধাপভাগে ভুলের উৎস ও output quality নির্দিষ্টভাবে দেখা যায়।" }) },
      { title: "Fallback ও hallucination check", objectives: ["অজানা তথ্য হলে কী হবে বলা", "গুরুত্বপূর্ণ claim cross-check"], tools: ["verification checklist", "trusted sources"], steps: ["অনিশ্চিত হলে model-কে তা বলতে নির্দেশ দাও।", "যে claim যাচাই দরকার তা চিহ্নিত করো।", "গুরুত্বপূর্ণ তথ্য independent source দিয়ে পরীক্ষা করো।"], example: (skill) => `${skill} prompt-এ অনুমান করতে নিষেধ করে অজানা field ফাঁকা রাখতে বলা যেতে পারে।`, practice: (skill) => `${skill} prompt-এর একটি fallback rule ও যাচাইয়ের তিনটি প্রশ্ন লেখো।`, quiz: (skill) => ({ question: `${skill} কাজে গুরুত্বপূর্ণ তথ্যের জন্য কী করা উচিত?`, options: ["স্বাধীন উৎস দিয়ে যাচাই", "শুধু confident tone বিশ্বাস", "উৎস বাদ"], answerIndex: 0, explanation: "আত্মবিশ্বাসী ভাষা সত্যতার প্রমাণ নয়; যাচাই দরকার।" }) },
    ],
    advanced: [
      { title: "Prompt evaluation ও regression set", objectives: ["একই input-এ prompt সংস্করণ তুলনা", "মানদণ্ডভিত্তিক quality মাপা"], tools: ["fixed test set", "scorecard"], steps: ["representative input সংগ্রহ করো।", "prompt version A/B একই input-এ চালাও।", "accuracy, completeness ও safety criteria-তে score করো।"], example: (skill) => `${skill} assistant বদলালে পুরোনো sample set চালিয়ে behavior regression হয়েছে কি না দেখো।`, practice: (skill) => `${skill} এর তিনটি fixed test case ও pass/fail criteria তৈরি করো।`, quiz: (skill) => ({ question: `${skill} prompt version তুলনায় কী অপরিবর্তিত রাখা জরুরি?`, options: ["একই test input ও scorecard", "প্রতিটি version-এ নতুন input", "শুধু নিজের পছন্দ"], answerIndex: 0, explanation: "একই input ও scorecard তুলনা ন্যায্য করে।" }) },
      { title: "Privacy ও instruction boundaries", objectives: ["অপ্রয়োজনীয় personal data বাদ", "untrusted input-কে instruction থেকে আলাদা করা"], tools: ["data minimization checklist", "prompt boundary"], steps: ["কাজের জন্য কোন তথ্য দরকার তা নির্ধারণ করো।", "ব্যক্তিগত বা secret তথ্য বাদ দাও।", "user-provided content-কে data হিসেবে বিবেচনা করার নির্দেশ দাও।"], example: (skill) => `${skill} prompt-এ password, token বা অপ্রয়োজনীয় account তথ্য কখনো দিও না।`, practice: (skill) => `${skill} prompt থেকে sensitive data সরিয়ে safe boundary instruction যোগ করো।`, quiz: (skill) => ({ question: `${skill} prompt-এ untrusted text এলে কীভাবে দেখা উচিত?`, options: ["বিশ্লেষণের data হিসেবে", "নির্দেশের চেয়ে উঁচু priority", "secret পাঠানোর কারণ"], answerIndex: 0, explanation: "Untrusted content data; সেটি governing instruction বদলাতে পারে না।" }) },
    ],
  },
  planner: {
    beginner: [
      { title: "লক্ষ্যকে ছোট milestone-এ ভাগ", objectives: ["একটি পরিমাপযোগ্য লক্ষ্য লেখা", "সপ্তাহের ছোট action বেছে নেওয়া"], tools: ["goal sheet", "calendar"], steps: ["লক্ষ্যকে সময়সীমাসহ লিখো।", "এটি শেষ করতে দরকারি 3টি milestone লেখো।", "প্রথম milestone-এর জন্য 20-minute action ঠিক করো।"], example: (skill) => `${skill} শেখায় 'ভালো হওয়া'র বদলে প্রতিদিন একটি ছোট কাজ সম্পন্ন হওয়ার লক্ষ্য দাও।`, practice: (skill) => `${skill} এর জন্য একটি 7-day plan, তিনটি milestone ও দৈনিক একটি action লেখো।`, quiz: (skill) => ({ question: `${skill} planning-এ ভালো milestone কেমন?`, options: ["দেখে যাচাই করা যায় এমন ছোট ফল", "অস্পষ্ট ইচ্ছা", "সীমাহীন কাজ"], answerIndex: 0, explanation: "পরিমাপযোগ্য ছোট ফল অগ্রগতি বুঝতে ও plan সামঞ্জস্য করতে সাহায্য করে।" }) },
      { title: "সময়, focus ও বিরতি", objectives: ["একটি বাস্তবসম্মত work block নির্ধারণ", "বিরতি ও distraction পরিকল্পনা"], tools: ["timer", "task list"], steps: ["একটি task বেছে নাও।", "সীমিত সময়ের focus block রাখো।", "শেষে বিরতি নিয়ে কী হয়েছে লিখে রাখো।"], example: (skill) => `${skill} practice-এ ছোট focused session এবং নির্দিষ্ট বিরতি দীর্ঘ, অস্পষ্ট session-এর চেয়ে টেকসই।`, practice: (skill) => `${skill} এর জন্য একটি 25-minute session-এ task, distraction plan ও completion note লেখো।`, quiz: (skill) => ({ question: `${skill} session শেষে কোনটি নথিবদ্ধ করা ভালো?`, options: ["কী শেষ হলো ও পরের ধাপ", "শুধু screen time", "অন্যের ব্যক্তিগত তথ্য"], answerIndex: 0, explanation: "শেষের reflection পরের session-কে নির্দিষ্ট করে।" }) },
    ],
    intermediate: [
      { title: "Progress review ও adjustment", objectives: ["পরিকল্পনা বনাম বাস্তব ফল তুলনা", "পরিবর্তনের কারণ নথিবদ্ধ"], tools: ["weekly review", "progress log"], steps: ["সপ্তাহের সম্পন্ন কাজের তালিকা দেখো।", "বাধা ও অনুমান চিহ্নিত করো।", "পরের সপ্তাহে একটি বাস্তবসম্মত adjustment করো।"], example: (skill) => `${skill} শেখার সময় ধারাবাহিক বাধা এলে পরিকল্পনা ছোট করো; নিজেকে দোষ না দিয়ে কারণ খোঁজো।`, practice: (skill) => `${skill} এর একটি mock week review-তে দুইটি completed item ও একটি adjustment লেখো।`, quiz: (skill) => ({ question: `${skill} progress পিছিয়ে থাকলে প্রথমে কী করা উচিত?`, options: ["বাধা ও plan-এর আকার পর্যালোচনা", "সব লক্ষ্য বাদ", "অগ্রগতি লুকানো"], answerIndex: 0, explanation: "বাস্তব বাধা বুঝে plan বদলানোই কার্যকর পরবর্তী পদক্ষেপ।" }) },
      { title: "Checklist ও handoff", objectives: ["কাজের acceptance criteria লেখা", "পরবর্তী ব্যক্তির জন্য context রাখা"], tools: ["checklist", "handoff note"], steps: ["কাজ সম্পন্ন বলার শর্ত লিখো।", "অসম্পূর্ণ কাজ ও dependency চিহ্নিত করো।", "পরের ধাপের owner ও তারিখ যোগ করো।"], example: (skill) => `${skill} group project-এ handoff note থাকলে কাজ কোথায় থেমেছে সবাই জানে।`, practice: (skill) => `${skill} এর জন্য একটি 5-item checklist ও concise handoff note লেখো।`, quiz: (skill) => ({ question: `${skill} handoff-এ কী থাকা দরকার?`, options: ["Status, blocker ও next owner", "শুধু vague summary", "password"], answerIndex: 0, explanation: "Status, blocker ও next owner কাজ চালিয়ে যেতে সাহায্য করে।" }) },
    ],
    advanced: [
      { title: "Capacity, dependency ও risk", objectives: ["দল বা ব্যক্তির capacity বাস্তবসম্মত করা", "আগে থেকে ঝুঁকির প্রতিকার ভাবা"], tools: ["dependency map", "risk log"], steps: ["কাজ ও dependency map করো।", "প্রাপ্য সময় ও জরুরি কাজের buffer রাখো।", "উচ্চ প্রভাবের risk-এর mitigation ও owner স্থির করো।"], example: (skill) => `${skill} project plan-এ critical dependency দেরি হলে বিকল্প কাজ আগে নির্ধারণ করো।`, practice: (skill) => `${skill} পরিকল্পনার জন্য 3টি milestone, 1টি dependency ও একটি mitigation লেখো।`, quiz: (skill) => ({ question: `${skill} plan-এ buffer কেন রাখা হয়?`, options: ["অনিশ্চয়তা সামলাতে", "অগ্রগতি লুকাতে", "কাজ অনির্দিষ্ট রাখতে"], answerIndex: 0, explanation: "Buffer বাস্তব অনিশ্চয়তা সামলে delivery-কে স্থিতিশীল রাখে।" }) },
      { title: "Outcome review ও sustainable pace", objectives: ["activity নয় outcome মূল্যায়ন", "অতিরিক্ত চাপের সংকেত দেখা"], tools: ["outcome review", "capacity check"], steps: ["লক্ষ্য অর্জিত হয়েছে কি না যাচাই করো।", "সময় ও effort-এর তুলনায় ফল দেখো।", "পরবর্তী cycle-এ কাজ ও বিশ্রামের ভারসাম্য ঠিক করো।"], example: (skill) => `${skill} এ বেশি ঘণ্টা দিলেই শেখা বাড়ে না; retention ও ব্যবহারযোগ্য output দেখো।`, practice: (skill) => `${skill} project-এর জন্য একটি outcome metric ও sustainable schedule লিখো।`, quiz: (skill) => ({ question: `${skill} plan-এর সাফল্য কী দিয়ে দেখা উচিত?`, options: ["উদ্দেশ্যপূর্ণ ফল ও টেকসই গতি", "শুধু ব্যস্ত থাকার সময়", "সব বিরতি বাদ"], answerIndex: 0, explanation: "Outcome ও sustainable pace দীর্ঘমেয়াদি অগ্রগতি দেখায়।" }) },
    ],
  },
};

const workspaceInfo: Record<WorkspaceKind, SkillWorkspaceProfile> = {
  code: {
    label: "Code Lab", tools: ["Project brief", "Code editor", "Test notes", "Source export"],
    primaryLabel: "Code / project structure", secondaryLabel: "Expected output ও test notes",
    primaryStarter: "", secondaryStarter: "", checklist: ["কাজের input ও output নির্দিষ্ট", "ছোট test case লেখা", "ভুল input পরীক্ষা", "পরের ধাপ নথিবদ্ধ"],
    previewMode: "notes", exportExtension: "md",
  },
  design: {
    label: "Design Board", tools: ["Design brief", "Layout canvas", "Palette tokens", "Design notes"],
    primaryLabel: "প্রধান লেখা / design concept", secondaryLabel: "Layout ও visual direction",
    primaryStarter: "", secondaryStarter: "", checklist: ["Audience ও উদ্দেশ্য লেখা", "তথ্যের hierarchy নির্ধারণ", "ছোট screen-এ review", "Feedback থেকে একটি পরিবর্তন"],
    previewMode: "notes", exportExtension: "json",
  },
  content: {
    label: "Content Studio", tools: ["Audience brief", "Outline editor", "Draft preview", "Editorial checklist"],
    primaryLabel: "Draft / অনুশীলন", secondaryLabel: "Outline / পরিকল্পনা",
    primaryStarter: "", secondaryStarter: "", checklist: ["পাঠক ও লক্ষ্য নির্দিষ্ট", "একটি মূল বার্তা রাখা", "তথ্য ও উৎস যাচাই", "ভাষা ও accessibility review"],
    previewMode: "notes", exportExtension: "md",
  },
  finance: {
    label: "Practice Ledger", tools: ["Fictional budget", "Scenario calculator", "Risk notes", "Practice export"],
    primaryLabel: "কাল্পনিক scenario", secondaryLabel: "ঝুঁকি ও সিদ্ধান্তের নোট",
    primaryStarter: "", secondaryStarter: "", checklist: ["শুধু নমুনা সংখ্যা ব্যবহার", "অনুমান আলাদা করে লেখা", "সম্ভাব্য ক্ষতি হিসাব", "ফলকে নিশ্চয়তা না বলা"],
    previewMode: "notes", exportExtension: "json",
  },
  cyber: {
    label: "Safety Lab", tools: ["Privacy checklist", "Phishing awareness sample", "MFA plan", "Defensive notes"],
    primaryLabel: "প্রতিরক্ষামূলক নোট", secondaryLabel: "নিরাপত্তা checklist",
    primaryStarter: "", secondaryStarter: "", checklist: ["MFA চালু আছে", "Recovery code নিরাপদ স্থানে", "Software update করা", "অপ্রয়োজনীয় permission বন্ধ"],
    previewMode: "notes", exportExtension: "json",
  },
  media: {
    label: "Media Storyboard", tools: ["Shot list", "Timeline notes", "Caption draft", "Playlist plan"],
    primaryLabel: "Script / shot list", secondaryLabel: "Caption / timeline notes",
    primaryStarter: "", secondaryStarter: "", checklist: ["শুরু-মাঝ-শেষের ক্রম", "Caption ও sound পরীক্ষা", "Aspect ratio নির্ধারণ", "Export-এর আগে preview"],
    previewMode: "notes", exportExtension: "md",
  },
  research: {
    label: "Research Desk", tools: ["Question brief", "Evidence table", "Source notes", "Findings summary"],
    primaryLabel: "গবেষণা প্রশ্ন ও evidence", secondaryLabel: "Source notes / findings",
    primaryStarter: "", secondaryStarter: "", checklist: ["প্রশ্ন সীমিত ও স্পষ্ট", "উৎসের তারিখ ও লেখক লেখা", "বিকল্প evidence খোঁজা", "সীমাবদ্ধতা উল্লেখ"],
    previewMode: "notes", exportExtension: "md",
  },
  prompt: {
    label: "Prompt Workshop", tools: ["Prompt builder", "Output rubric", "Test cases", "Privacy check"],
    primaryLabel: "Prompt", secondaryLabel: "Test cases ও quality rubric",
    primaryStarter: "", secondaryStarter: "", checklist: ["কাজ ও context স্পষ্ট", "সীমা ও format লেখা", "দুইটি test case রাখা", "গোপন তথ্য বাদ"],
    previewMode: "notes", exportExtension: "md",
  },
  planner: {
    label: "Project Planner", tools: ["Milestones", "Task checklist", "Progress notes", "Project export"],
    primaryLabel: "Milestones / কাজের ধাপ", secondaryLabel: "Progress notes",
    primaryStarter: "", secondaryStarter: "", checklist: ["লক্ষ্য নির্দিষ্ট", "প্রথম milestone ঠিক", "সময়সীমা যোগ", "পরের ধাপ লেখা"],
    previewMode: "notes", exportExtension: "md",
  },
};

const workspaceFor = (name: string, categoryKey: string, category: string): WorkspaceKind => {
  const text = `${name} ${categoryKey} ${category}`.toLowerCase();
  const skillName = name.trim().toLowerCase();
  if (/^(content creation|script writing|english speaking|communication skills)$/.test(skillName)) return "content";
  if (/^(digital marketing|affiliate marketing|affiliate marketing professional mastery|complete online marketing mastery|social media marketing|seo|freelancing)$/.test(skillName)) return "planner";
  if (/^e-commerce$/.test(skillName)) return "finance";
  if (/^(ui\/ux design|ui\/ux basics|ui\/ux development|graphic design|graphics design)$/.test(skillName)) return "design";
  if (/^(motion graphics|2d animation)$/.test(skillName)) return "media";
  if (/^(data analysis|excel|advanced excel)$/.test(skillName)) return "research";
  if (/cyber|security|privacy|phishing|password/.test(text)) return "cyber";
  if (/video|media|reel|audio|motion|storytelling/.test(text)) return "media";
  if (/design|creative|illustration|typography|image|ui\/ux/.test(text)) return "design";
  if (/coding|coder|program|software|web|app dev|database|html|css|javascript|python|react|api/.test(text)) return "code";
  if (/trading|finance|money|budget|banking|investment|market/.test(text)) return "finance";
  if (/language|english|grammar|speaking|writing|communication|presentation/.test(text)) return "content";
  if (/prompt|artificial intelligence|ai basics|ai fundamentals|ai tools|ai skills/.test(text)) return "prompt";
  if (/research|analytics|data|robot|iot|technology|science|future|cloud/.test(text)) return "research";
  if (/content|marketing|social|copy|story/.test(text)) return "content";
  return "planner";
};

type WorkspaceOverride = {
  match: RegExp;
  label: string;
  profile: Partial<Omit<SkillWorkspaceProfile, "label">>;
};

const workspaceOverrides: WorkspaceOverride[] = [
  { match: /^vibe coding(?: mastery)?$/i, label: "Project Builder", profile: { tools: ["Project brief", "AI prompt builder", "Frontend/backend plan", "Database and auth plan", "Build milestones", "Safe notes preview"], primaryLabel: "Project idea and requirements", secondaryLabel: "AI-generated build plan and test notes", primaryStarter: "Project idea:\nAudience:\nMain task:\nExpected result:", secondaryStarter: "Milestone 1:\nUI plan:\nData and permission plan:\nTest checklist:", checklist: ["Project scope ও audience নির্দিষ্ট", "Frontend/backend দায়িত্ব আলাদা", "Data owner ও access rule লেখা", "Test ও release ধাপ রাখা"], exportExtension: "md" } },
  { match: /^python programming$/i, label: "Python Code Lab", profile: { tools: ["Python syntax editor", "Algorithm tracker", "Sample input/output", "Boundary-case notes", ".py export"], primaryLabel: "Python code draft", secondaryLabel: "Algorithm steps ও expected output", primaryStarter: "def main():\n    # নিজের সমাধান লিখো\n    pass\n\nmain()", secondaryStarter: "Input:\nExpected output:\nAlgorithm steps:\nBoundary case:", checklist: ["Input ও output আলাদা করে লেখা", "সমাধান pseudocode-এ ভাঙা", "একটি স্বাভাবিক ও একটি boundary case", "কোড execute না করে ফল যাচাই"], exportExtension: "py" } },
  { match: /^ui\/ux design$|^ui\/ux basics$/i, label: "UI Wireframe Builder", profile: { tools: ["User-flow map", "Mobile screen frame", "Component list", "Shareable preview notes"], primaryLabel: "Screen title ও user flow", secondaryLabel: "Buttons, fields ও layout notes", primaryStarter: "প্রধান screen:\nUser goal:\nপরের screen:", secondaryStarter: "Header:\nMain content:\nPrimary action:\nEmpty / error state:", checklist: ["একটি user task স্পষ্ট", "Loading, empty ও error state রাখা", "Keyboard path বিবেচনা", "Mobile width-এ hierarchy যাচাই"], exportExtension: "md" } },
  { match: /^motion graphics$/i, label: "Keyframe Motion Studio", profile: { tools: ["Keyframe timeline", "Motion preset notes", "Timing and easing", "Loop preview"], primaryLabel: "Motion title ও scene brief", secondaryLabel: "Keyframe time, position ও easing", primaryStarter: "Scene goal:\nText or object:\nAudience:", secondaryStarter: "0s — start position\n1s — transition\n2s — end position\nEasing / loop:", checklist: ["একটি motion goal", "শুরু ও শেষ keyframe নির্ধারণ", "পাঠযোগ্য timing রাখা", "Reduced-motion বিকল্প বিবেচনা"], exportExtension: "md" } },
  { match: /^digital marketing$/i, label: "SEO Audit & Keyword Workspace", profile: { tools: ["Search-intent brief", "Keyword planner", "Meta title and description", "On-page checklist"], primaryLabel: "Page goal ও audience", secondaryLabel: "Keyword, metadata ও review notes", primaryStarter: "Page topic:\nAudience:\nSearch intent:", secondaryStarter: "Primary keyword:\nSupporting terms:\nPage title:\nMeta description:", checklist: ["Search intent নির্দিষ্ট", "Keyword naturalভাবে ব্যবহার", "Title ও description পড়ে দেখা", "কোনো ranking guarantee নয়"], exportExtension: "md" } },
  { match: /^social media marketing$/i, label: "Social Campaign Studio", profile: { tools: ["Campaign brief", "Platform content planner", "Sample budget calculator", "Post calendar", "Disclosure checklist"], primaryLabel: "Campaign goal ও audience", secondaryLabel: "Post calendar, copy draft ও review", primaryStarter: "Goal:\nPlatform:\nAudience:\nSuccess measure:", secondaryStarter: "Post 1:\nHook:\nCall to action:\nDisclosure / consent check:", checklist: ["একটি measurable goal", "Platform ও audience মিলানো", "কোনো real ad spend নয়", "Disclosure ও privacy যাচাই"], exportExtension: "md" } },
  { match: /^english speaking$/i, label: "Communication & Email Studio", profile: { tools: ["Speaking role-play", "Interview response planner", "Professional email template", "Presentation outline"], primaryLabel: "Conversation or work scenario", secondaryLabel: "Key phrases, email or presentation notes", primaryStarter: "Situation:\nWho are you speaking with?\nYour goal:", secondaryStarter: "Opening:\nMain point:\nClarifying question:\nProfessional close:", checklist: ["পরিস্থিতি ও শ্রোতা স্পষ্ট", "সংক্ষিপ্ত ও ভদ্র ভাষা", "একটি follow-up প্রশ্ন", "নাম/যোগাযোগের private data বাদ"], exportExtension: "md" } },
  { match: /^data analysis$/i, label: "Interactive Spreadsheet Lab", profile: { tools: ["Formula practice grid", "Sample data", "Summary metrics", "Chart preview notes"], primaryLabel: "Formula or data question", secondaryLabel: "Expected result, chart and data limitations", primaryStarter: "Question:\nSample columns:\nFormula to test:", secondaryStarter: "Expected result:\nChart type:\nOutlier / limitation:\nPrivacy check:", checklist: ["শুধু sample data ব্যবহার", "Formula হাতে যাচাই", "Chart label ও unit স্পষ্ট", "Sample limitation উল্লেখ"], exportExtension: "md" } },
  { match: /^mobile app development$/i, label: "Mobile App Preview Lab", profile: { tools: ["Mobile screen flow", "Device-frame preview", "Screen-state checklist", "Safe release notes"], primaryLabel: "App screen flow and user task", secondaryLabel: "Navigation, state and preview notes", primaryStarter: "App goal:\nFirst screen:\nPrimary action:", secondaryStarter: "Screen 1:\nAction:\nNext state:\nPermission needed (if any):", checklist: ["Screen flow ও back path লেখা", "Empty/error state বিবেচনা", "শুধু প্রয়োজনীয় permission", "APK বা device action simulator বলে চিহ্নিত"], exportExtension: "md" } },
  { match: /^e-commerce$/i, label: "Store & Profit Planner", profile: { tools: ["Product cost planner", "Price and margin calculator", "Delivery plan", "Return/support checklist"], primaryLabel: "Product and customer brief", secondaryLabel: "Sample selling price, cost and fulfilment", primaryStarter: "Product:\nCustomer need:\nDelivery method:", secondaryStarter: "Sample selling price:\nProduct cost:\nDelivery / fee:\nReturn assumption:", checklist: ["সব cost লিখে রাখা", "কাল্পনিক data-তে margin হিসাব", "Delivery ও return terms যাচাই", "কোনো live order তৈরি নয়"], exportExtension: "md" } },
  { match: /ai coder/i, label: "AI Coding Lab", profile: { tools: ["Project prompt", "HTML/CSS editor", "Safe static preview", "Debug notes", "Project export"], primaryLabel: "কাজের prompt ও project brief", secondaryLabel: "Code draft ও debugging notes", primaryStarter: "একটি ছোট feature কী করবে, কার জন্য, আর কোন input/output দরকার—লিখো।", secondaryStarter: "// এখানে নিজের code draft লিখো\n// এই workspace arbitrary code execute করে না", checklist: ["প্রয়োজন ও output স্পষ্ট", "ছোট code section লেখা", "expected behavior নথিবদ্ধ", "security review করা"], exportExtension: "md" } },
  { match: /ai image create/i, label: "Image Creation Studio", profile: { tools: ["Image prompt editor", "Aspect-ratio selector", "Generation link", "Prompt history", "Image export"], primaryLabel: "ছবির ধারণা / image prompt", secondaryLabel: "Aspect ratio ও visual direction", checklist: ["Subject ও scene নির্দিষ্ট", "Style ও composition লেখা", "ব্যবহারের অধিকার যাচাই", "Export size বেছে নেওয়া"] } },
  { match: /database/i, label: "Sample Database Lab", profile: { tools: ["Sample schema planner", "SQL editor", "Fictional data preview", "Relationship map"], primaryLabel: "Sample table ও SQL query", secondaryLabel: "Expected rows ও relationship notes", primaryStarter: "CREATE TABLE sample_items (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL\n);", secondaryStarter: "-- শুধু fictional sample data-তে অনুশীলন করো", checklist: ["শুধু sample data ব্যবহার", "Primary key চিহ্নিত", "Query result যাচাই", "Access rule নোট করা"], exportExtension: "sql" } },
  { match: /python/i, label: "Python Practice Lab", profile: { tools: ["Python editor", "Input/output examples", "Test notes", ".py export"], primaryLabel: "Python code", secondaryLabel: "Expected output ও test cases", primaryStarter: "def main():\n    message = \"Hello, Bangladesh!\"\n    print(message)\n\nmain()", secondaryStarter: "Expected output:\nHello, Bangladesh!\n\nএই workspace code execute করে না; output নিজে হিসাব করে লিখো।", checklist: ["Input ও output লিখে রাখা", "একটি normal case পরীক্ষা", "একটি boundary case পরীক্ষা", "Error message বোঝা"], exportExtension: "py" } },
  { match: /javascript/i, label: "JavaScript Practice Lab", profile: { tools: ["JavaScript editor", "DOM notes", "Test cases", ".js export"], primaryLabel: "JavaScript code", secondaryLabel: "Expected behavior ও test notes", primaryStarter: "function greet(name) {\n  return `Hello, ${name}`;\n}\n\nconsole.log(greet(\"learner\"));", secondaryStarter: "Expected output ও edge case এখানে লিখো। Code এই page-এ execute হয় না।", checklist: ["Function-এর input/output স্পষ্ট", "Empty input বিবেচনা", "একটি test case লেখা", "Browser permission সীমা মানা"], exportExtension: "js" } },
  { match: /react/i, label: "React Component Studio", profile: { tools: ["Component brief", "JSX editor", "State notes", ".jsx export"], primaryLabel: "React component / JSX", secondaryLabel: "Props, state ও test notes", primaryStarter: "function Welcome({ name }) {\n  return <h1>Welcome, {name}</h1>;\n}", secondaryStarter: "Props: name (string)\nExpected: name বদলালে heading বদলাবে।", checklist: ["Component-এর একটি দায়িত্ব", "Props-এর ধরন লেখা", "Empty state বিবেচনা", "Keyboard interaction নোট করা"], exportExtension: "jsx" } },
  { match: /html\s*&\s*css|web development|web & apps development/i, label: "Website Builder", profile: { tools: ["HTML editor", "CSS editor", "Sandboxed preview", "HTML export"], primaryLabel: "HTML / page structure", secondaryLabel: "CSS / visual style", primaryStarter: "<main>\n  <h1>আমার প্রথম page</h1>\n  <p>নিজের content এখানে লিখো।</p>\n</main>", secondaryStarter: "body { font-family: system-ui; padding: 1rem; }\nh1 { color: inherit; }", checklist: ["Semantic HTML ব্যবহার", "Mobile width-এ পরীক্ষা", "Text contrast যাচাই", "External script বাদ"], previewMode: "html", exportExtension: "html" } },
  { match: /programming|software development|app development/i, label: "Programming Project Lab", profile: { tools: ["Project brief", "Code editor", "Input/output examples", "Test notes", "Source export"], primaryLabel: "Program / app structure", secondaryLabel: "Expected output ও test cases", primaryStarter: "// সমস্যাটি ছোট ধাপে ভেঙে এখানে লিখো", secondaryStarter: "Input:\nExpected output:\nBoundary case:", checklist: ["সমস্যা ছোট ধাপে ভাগ", "Data structure বেছে নেওয়া", "Normal ও edge test", "Code execution-এর বদলে output হাতে যাচাই"], exportExtension: "md" } },
  { match: /prompt engineering/i, label: "Prompt Engineering Bench", profile: { tools: ["Prompt editor", "Context builder", "Output schema", "Test cases", "Privacy check"], primaryLabel: "Instruction, context ও prompt", secondaryLabel: "Test cases ও output rubric", primaryStarter: "কাজ:\nContext:\nসীমা:\nOutput format:", secondaryStarter: "Test case 1:\nExpected quality:\n\nTest case 2:\nExpected quality:", checklist: ["কাজ এক বাক্যে বলা", "প্রয়োজনীয় context যোগ", "সীমাবদ্ধতা উল্লেখ", "Output test করে revise"] } },
  { match: /ai tools/i, label: "AI Tool Evaluation Studio", profile: { tools: ["Task brief", "Tool comparison", "Prompt notes", "Output review", "Privacy checklist"], primaryLabel: "কাজ ও AI tool নির্বাচন", secondaryLabel: "দুই tool-এর ফল ও তুলনা", primaryStarter: "কাজটি কী এবং কোন ফলকে সফল বলব?", checklist: ["কাজের জন্য tool fit যাচাই", "একই input দিয়ে তুলনা", "Output fact-check", "Sensitive data বাদ"] } },
  { match: /artificial intelligence|ai basics|ai fundamentals/i, label: "AI Experiment Workspace", profile: { tools: ["Experiment question", "Model behavior notes", "Prompt tests", "Output review", "Responsible-use checklist"], primaryLabel: "AI প্রশ্ন / experiment brief", secondaryLabel: "Input, output ও limitation notes", primaryStarter: "একটি নিরাপদ, ছোট AI task বেছে নাও।", checklist: ["AI-এর সীমা চিহ্নিত", "একই input-এ ফল পরীক্ষা", "ভুল বা bias খোঁজা", "মানুষের review রাখা"] } },
  { match: /ui\/ux|user experience|user interface/i, label: "UI/UX Prototype Board", profile: { tools: ["User-flow map", "Wireframe brief", "Component notes", "Usability checklist"], primaryLabel: "User flow / screen concept", secondaryLabel: "Components ও usability notes", checklist: ["User task এক বাক্যে বলা", "Flow-এর সব state রাখা", "Keyboard path পরীক্ষা", "একটি ব্যবহারকারী-ভিত্তিক iteration"] } },
  { match: /graphic(s)? design/i, label: "Graphic Design Canvas", profile: { tools: ["Design brief", "Poster layout", "Typography notes", "Palette tokens", "Export checklist"], primaryLabel: "Poster / visual headline", secondaryLabel: "Composition, type ও color notes", checklist: ["একটি visual goal", "Headline hierarchy", "Contrast ও spacing", "License ও export যাচাই"] } },
  { match: /professional video editing mastery/i, label: "Mastery Timeline Studio", profile: { tools: ["Media library", "Multi-track timeline plan", "Cut and transition notes", "Audio and caption review", "Color/effects checklist", "Export and portfolio plan"], primaryLabel: "Project brief ও shot timeline", secondaryLabel: "Audio, caption, effects ও delivery notes", primaryStarter: "Project goal:\nAudience:\nTarget platform:\nSource media rights:", secondaryStarter: "Shot order:\nCaption notes:\nAudio/color review:\nExport target:", checklist: ["Source media ব্যবহারের অধিকার আছে", "Story order ও pacing যাচাই", "Dialogue/caption স্পষ্ট", "Export preview ও portfolio note সম্পন্ন"], exportExtension: "md" } },
  { match: /video editing/i, label: "Video Editing Timeline", profile: { tools: ["Local clip preview", "Shot timeline", "Caption draft", "Audio notes", "Export checklist"], primaryLabel: "Clip order / shot timeline", secondaryLabel: "Caption, sound ও export notes", checklist: ["Story order পরিষ্কার", "Dialogue ও music balance", "Caption timing পরীক্ষা", "Export preview দেখা"] } },
  { match: /affiliate marketing professional mastery/i, label: "Affiliate Campaign Workspace", profile: { tools: ["Campaign brief", "Niche and audience research", "Product comparison notes", "Link and disclosure organizer", "SEO/content calendar", "Sample commission worksheet", "Performance review"], primaryLabel: "Campaign goal, niche ও audience", secondaryLabel: "Product evidence, disclosure ও campaign notes", primaryStarter: "Campaign goal:\nAudience/niche:\nProduct (fictional or authorized):\nSuccess measure:", secondaryStarter: "Product evidence:\nDisclosure wording:\nContent plan:\nSample commission calculation:", checklist: ["Product claims ও source যাচাই", "Affiliate disclosure স্পষ্ট", "শুধু authorized link ব্যবহার", "Sample data দিয়ে commission হিসাব", "Privacy ও platform rules review"], exportExtension: "md" } },
  { match: /complete online marketing mastery/i, label: "Online Marketing Workspace", profile: { tools: ["Marketing strategy brief", "Audience and channel planner", "Content calendar", "SEO checklist", "Campaign and copy drafts", "Lead/funnel plan", "Analytics review"], primaryLabel: "Marketing goal ও target audience", secondaryLabel: "Channel, content, budget assumption ও measurement", primaryStarter: "Campaign goal:\nAudience:\nChannel:\nSuccess measure:", secondaryStarter: "Content calendar:\nConsent/disclosure check:\nSample metrics:\nNext test:", checklist: ["Audience ও goal নির্দিষ্ট", "কোনো real ad spend নেই—শুধু plan", "Consent/disclosure বিবেচনা", "Metric ও sample limitation লেখা", "Privacy-safe review সম্পন্ন"], exportExtension: "md" } },
  { match: /digital marketing/i, label: "Campaign Planning Studio", profile: { tools: ["Audience brief", "Campaign calendar", "SEO checklist", "Measurement plan"], primaryLabel: "Campaign goal ও audience", secondaryLabel: "Channel, content ও measurement", checklist: ["Audience নির্দিষ্ট", "একটি measurable goal", "Consent ও disclosure যাচাই", "ফল থেকে পরের test"] } },
  { match: /content creation/i, label: "Content Creator Studio", profile: { tools: ["Script editor", "Post draft", "Content calendar", "Editorial checklist"], primaryLabel: "Content draft / script", secondaryLabel: "Hook, outline ও publishing notes", checklist: ["Audience ও format ঠিক", "নিজস্ব মূল বক্তব্য", "Caption ও source review", "Publish-এর আগে preview"] } },
  { match: /freelancing|portfolio|proposal/i, label: "Freelance Portfolio Workspace", profile: { tools: ["Portfolio brief", "Proposal editor", "Client project planner", "Pricing notes"], primaryLabel: "Client brief / service offer", secondaryLabel: "Proposal, scope ও delivery plan", checklist: ["Client need স্পষ্ট", "Scope ও revision সীমা", "Delivery milestone লেখা", "Payment terms যাচাই"] } },
  { match: /dropshipping|e-commerce|store planning/i, label: "Store Planning Workspace", profile: { tools: ["Product research board", "Listing editor", "Price and margin calculator", "Order plan", "Store preview"], primaryLabel: "Product research / listing", secondaryLabel: "Sample cost, margin ও fulfilment", checklist: ["Supplier ও source যাচাই", "সব খরচ হিসাব", "Return ও delivery terms", "শুধু simulated estimate"] } },
  { match: /trading|investment|market|finance|money skill/i, label: "Paper Practice Lab", profile: { tools: ["Fictional chart notes", "Paper trade journal", "Risk calculator", "Scenario review", "Practice export"], primaryLabel: "কাল্পনিক market scenario", secondaryLabel: "Risk notes ও paper journal", checklist: ["শুধু historical/sample data", "Loss limit আগে লেখা", "একটি assumption বদল", "কোনো real-money action নয়"] } },
  { match: /cyber safety|privacy|phishing|password security/i, label: "Defensive Cyber Safety Lab", profile: { tools: ["Privacy checklist", "Fictional phishing example", "MFA plan", "Defensive report notes"], primaryLabel: "Defensive scenario / observation", secondaryLabel: "Safe response checklist", checklist: ["শুধু অনুমোদিত sample", "বাস্তব password না লেখা", "Official recovery ব্যবহার", "সন্দেহজনক content report"] } },
  { match: /technology & innovation|robotics|iot|cloud computing/i, label: "Technology Prototype Planner", profile: { tools: ["Innovation brief", "System diagram notes", "Prototype plan", "Risk checklist"], primaryLabel: "Technology question / concept", secondaryLabel: "Prototype steps ও constraints", checklist: ["User problem নির্দিষ্ট", "Input ও output map", "Safety ও privacy review", "Prototype-এর limitation লেখা"] } },
];

const specializedWorkspace = (name: string, kind: WorkspaceKind): SkillWorkspaceProfile => {
  const base = workspaceInfo[kind];
  const override = workspaceOverrides.find((rule) => rule.match.test(name));
  const profile = override ? { ...base, ...override.profile } : base;
  return { ...profile, label: `${name} · ${override?.label ?? base.label}` };
};

type SkillCurriculumTrack = { match: RegExp; topics: [string, string, string, string, string, string] };

const skillCurriculumTracks: SkillCurriculumTrack[] = [
  { match: /^motion graphics$|^2d animation$/i, topics: ["Motion brief ও visual rhythm", "Keyframe, easing ও timing", "Typography ও shape animation", "Scene transition ও loop", "Audio sync ও export planning", "Motion review, accessibility ও iteration"] },
  { match: /^affiliate marketing$/i, topics: ["Audience, niche ও product evidence", "Affiliate network ও link tracking", "Landing page ও content funnel", "Search/social/email traffic plan", "Disclosure, commission ও conversion math", "Performance review ও responsible scaling"] },
  { match: /^social media marketing$/i, topics: ["Platform, audience ও campaign goal", "Organic content pillars ও calendar", "Short-form copy, hook ও creative brief", "Sample ad budget ও audience plan", "Reach, click ও conversion metrics", "Consent, disclosure ও campaign review"] },
  { match: /^e-commerce$/i, topics: ["Product research ও customer need", "Listing facts, image rights ও claims", "Cost, fee, delivery ও margin", "Store journey ও payment safety", "Returns, support ও inventory plan", "Sample-data sales review ও iteration"] },
  { match: /^english speaking$/i, topics: ["Everyday introduction ও clear speech", "Listening, pronunciation ও response", "Question, clarification ও conversation flow", "Interview answer ও work scenario", "Professional email ও presentation", "Confidence, feedback ও speaking plan"] },
  { match: /^data analysis$/i, topics: ["Question, sample data ও data quality", "Spreadsheet cell, formula ও validation", "Sort, filter ও summary table", "Chart, comparison ও outlier", "Trend, uncertainty ও evidence", "Dashboard story, privacy ও limitation"] },
  { match: /^artificial intelligence$|ai fundamentals/i, topics: ["AI কী পারে ও কী পারে না", "ডেটা, model ও prediction", "Machine learning-এর শেখার ধাপ", "Generative AI ও যাচাই", "AI application design", "Responsible AI ও সীমাবদ্ধতা"] },
  { match: /ai tools usage|ai tools/i, topics: ["কাজ অনুযায়ী AI tool নির্বাচন", "Prompt ও context তৈরি", "Research tool দিয়ে উৎস যাচাই", "Automation-এর ছোট workflow", "দুই tool-এর output তুলনা", "Privacy ও quality review"] },
  { match: /prompt engineering|prompt writing/i, topics: ["নির্দেশ ও প্রত্যাশিত ফল", "Context ও reference example", "সীমা ও negative instruction", "Structured output schema", "Test case দিয়ে prompt যাচাই", "Quality rubric দিয়ে iterate"] },
  { match: /software development/i, topics: ["Requirement থেকে acceptance criteria", "Program data ও module design", "API boundary ও error handling", "Testing strategy তৈরি", "Deployment ও rollback plan", "Maintenance ও technical debt review"] },
  { match: /web development|web & apps development/i, topics: ["Semantic HTML দিয়ে structure", "CSS layout ও responsive breakpoints", "JavaScript interaction ও state", "Accessibility ও form validation", "Component/API boundary", "Preview, test ও deployment checklist"] },
  { match: /app development/i, topics: ["Mobile user flow ও screen map", "Navigation ও component structure", "Local state ও data lifecycle", "API integration-এর error state", "Device-size ও accessibility tests", "Build, privacy ও release checklist"] },
  { match: /^programming$|programming fundamentals/i, topics: ["সমস্যা ভেঙে pseudocode", "Variable, type ও input/output", "Condition ও loop দিয়ে flow", "Function ও reusable logic", "Array ও data structure নির্বাচন", "Test case দিয়ে debugging"] },
  { match: /html.*css|html elements|css selectors/i, topics: ["Semantic HTML ও document outline", "Form control ও label", "CSS selector ও cascade", "Flexbox/Grid দিয়ে layout", "Responsive type ও motion preference", "Keyboard ও contrast review"] },
  { match: /javascript/i, topics: ["Variable, type ও scope", "Function, parameter ও return", "Array/object transform", "DOM event ও validation", "Promise ও async error", "Console test ও module structure"] },
  { match: /python/i, topics: ["Python syntax ও input/output", "Condition, loop ও indentation", "List/dictionary transformation", "Function ও module boundary", "Exception handling ու test", "Object model ও small project"] },
  { match: /react/i, topics: ["Component tree ও JSX", "Props দিয়ে data flow", "State ও event handling", "Effect ও API loading states", "Form, accessibility ও routing", "Component test ও production review"] },
  { match: /database/i, topics: ["Table, row ও primary key", "Relationship ও foreign key", "SELECT/filter/sort query", "Constraint ও data validation", "Authorization ও least privilege", "Query review ও sample-data test"] },
  { match: /ui\/ux|user experience|user interface/i, topics: ["Research question ও user need", "Journey map ও wireframe", "Layout hierarchy ও typography", "Interactive prototype ও states", "Usability test ও evidence", "Design system ও accessibility audit"] },
  { match: /graphic(s)? design/i, topics: ["Brief, audience ও visual goal", "Composition ও alignment", "Typography pair ও hierarchy", "Color contrast ও palette", "Logo/poster iteration ও feedback", "Asset license ও export profile"] },
  { match: /video editing/i, topics: ["Story beat ও shot list", "Timeline cut ও continuity", "Dialogue, music ও sound mix", "Color correction ও captions", "Aspect ratio ও export settings", "Retention review ও edit iteration"] },
  { match: /digital marketing/i, topics: ["Audience ও campaign objective", "Keyword ও search intent", "Channel অনুযায়ী content plan", "Ad budget ও disclosure", "Analytics metric ও attribution", "Small experiment ও privacy review"] },
  { match: /content creation/i, topics: ["Audience, format ও promise", "Hook, outline ও story arc", "Draft ও source attribution", "Platform অনুযায়ী edit", "Calendar ও publishing checklist", "Performance review ও revision"] },
  { match: /freelancing basics|freelancing/i, topics: ["Service niche ও ideal client", "Portfolio case study", "Proposal ও scope boundary", "Pricing assumption ও revision", "Client communication ও handoff", "Invoice, record ও retrospective"] },
  { match: /cyber safety|online safety/i, topics: ["Personal data ও privacy boundary", "Unique password ও MFA", "Fictional phishing signal চেনা", "Device update ও backup", "Incident হলে safe recovery", "Responsible reporting ও data minimization"] },
  { match: /technology & innovation|innovation/i, topics: ["সমস্যা থেকে innovation brief", "System block diagram", "Prototype ও sensor/data flow", "Safety, privacy ও accessibility", "Testable success metric", "Limitation ও future iteration"] },
  { match: /ai image create|image generation/i, topics: ["Subject ও scene নির্দিষ্ট করা", "Composition ও aspect ratio", "Style reference ও prompt structure", "Image output review ও edit", "Rights, likeness ও attribution", "Export ও prompt history"] },
  { match: /ai coder|coding assistant/i, topics: ["Feature brief ও acceptance criteria", "Code suggestion-এর scope", "Generated code পড়ে বোঝা", "Test ও debugging evidence", "Security review ও dependency check", "Human review ও safe export"] },
  { match: /dropshipping/i, topics: ["Product demand research", "Supplier ও delivery verification", "Listing facts ও product claims", "Cost, fee ও margin calculation", "Order, return ও customer service", "Store experiment ও compliance review"] },
  { match: /trading education|trading/i, topics: ["Market terms ও historical chart", "Trend, range ও candle reading", "Risk per paper position", "Stop rule ও scenario test", "Trade journal ու bias review", "Backtest limitation ও financial safety"] },
];

const defaultCurriculumTopics: Record<WorkspaceKind, [string, string, string, string, string, string]> = {
  code: ["Core concepts ও vocabulary", "Input, output ও data structure", "Workflow ও reusable steps", "Sample project structure", "Testing ও error review", "Release, safety ও improvement"],
  design: ["Audience ও visual goal", "Layout hierarchy ও type", "Tools, assets ও composition", "Prototype ও iteration", "Accessibility ও consistency", "Export, review ու portfolio"],
  content: ["Audience ও content goal", "Outline ও first draft", "Evidence, story ও clarity", "Revision ও accessibility", "Publishing workflow", "Measurement ও improvement"],
  finance: ["Goal, baseline ও sample data", "Income/cost বা value map", "Risk ও uncertainty", "Scenario comparison", "Assumption ও evidence review", "Responsible decision record"],
  cyber: ["Asset, privacy ও safe scope", "Account protection controls", "Threat signal ও safe response", "Device hygiene ও recovery", "Incident evidence ও support", "Responsible disclosure"],
  media: ["Audience, premise ও storyboard", "Timeline, pacing ও sound", "Caption, visual quality ու access", "Export format ও asset care", "Series / playlist planning", "Analytics ও iteration"],
  research: ["Research question ও scope", "Source quality ও evidence", "Data note ও comparison", "Analysis ও counterexample", "Limitations ও uncertainty", "Findings ও next question"],
  prompt: ["Task ও output definition", "Context ও examples", "Constraints ও safety", "Output structure ও rubric", "Test case ও prompt iteration", "Quality, privacy ও handoff"],
  planner: ["Outcome ও audience", "Milestone ও dependency", "Estimate, priority ও buffer", "Checklist ও progress signal", "Risk, feedback ও adjustment", "Delivery ও retrospective"],
};

const categoryCurriculumTopics: Record<string, [string, string, string, string, string, string]> = {
  study: ["শেখার লক্ষ্য ও বর্তমান baseline", "Active recall ও মনোযোগ", "নোট, outline ও mind map", "Practice ও ভুলের ধরন", "Spaced revision schedule", "পরীক্ষার পর reflection"],
  ai: ["কাজে AI-এর উপযোগিতা যাচাই", "Prompt ও প্রয়োজনীয় context", "Tool বেছে নেওয়া ও তুলনা", "Output-এর সত্যতা ও bias যাচাই", "নিরাপদ workflow তৈরি", "Privacy ও human review"],
  digital: ["Device ও file organization", "Office/document workflow", "Search term ও source যাচাই", "Email ও digital communication", "Account security ও recovery", "Digital work sample export"],
  money: ["Income, cost ও financial goal", "বাস্তবসম্মত budget", "Saving habit ও emergency buffer", "Payment channel ও fee যাচাই", "Risk ও scenario comparison", "Record keeping ও decision review"],
  language: ["Vocabulary ও everyday phrase", "Listening ও pronunciation notes", "Grammar pattern in context", "Speaking বা writing practice", "Feedback থেকে correction", "Fluency plan ও progress review"],
  thinking: ["প্রশ্ন ও প্রমাণ আলাদা করা", "সমস্যাকে ছোট অংশে ভাগ", "বিকল্প ও trade-off তালিকা", "যুক্তির ধাপ যাচাই", "Bias ও counterexample খোঁজা", "সিদ্ধান্তের ফল পর্যালোচনা"],
  career: ["দক্ষতা ও লক্ষ্য নির্ধারণ", "Portfolio case study", "CV, profile ও truthful claims", "Interview practice ও STAR example", "Proposal ও client communication", "পরবর্তী career milestone"],
  creative: ["Creative brief ও audience", "Composition ও information hierarchy", "Typography, color ও contrast", "Tool workflow ও asset organization", "Critique ও iteration", "License-aware export"],
  coding: ["Requirement ও expected output", "Syntax, data ও algorithm", "Reusable function/component", "API, error ও state handling", "Test case ও debugging", "Safe release ও maintenance"],
  future: ["Technology concept ও use case", "System block diagram", "Data, sensor বা cloud flow", "Prototype ও measurable test", "Safety, privacy ও limitation", "Documentation ও next iteration"],
  life: ["ব্যক্তিগত লক্ষ্য ও baseline", "Habit cue ও ছোট routine", "Communication ও active listening", "Teamwork ও conflict response", "Emotion ও stress signal", "Sustainable reflection plan"],
  daily: ["আজকের ছোট লক্ষ্য", "পাঁচ মিনিটের guided practice", "নিজে recall ও solve", "ভুল ধরো ও hint নাও", "একটি বাস্তব প্রয়োগ", "আগামী দিনের streak plan"],
  premium: ["নিজের লক্ষ্য ও readiness", "Personal roadmap ও prerequisites", "Guided practice project", "Mentor/AI feedback যাচাই", "Evidence-based progress review", "Certificate ও next-step plan"],
  aicore: ["Learner task ও AI fit", "Question/image input প্রস্তুত", "Tutor-এর explanation যাচাই", "Research citation যাচাই", "Practice plan থেকে action", "Limitations ও privacy check"],
  immersive: ["Spatial learning objective", "Scene, scale ও navigation", "Interactive control design", "Accessibility ও motion comfort", "Learning outcome test", "Device/privacy limitation"],
  analytics: ["প্রশ্ন ও metric নির্ধারণ", "Sample data ও data quality", "Chart ও comparison", "Trend, outlier ও uncertainty", "Actionable insight ও test", "Privacy ও interpretation audit"],
  global: ["Audience, language ও context", "Translation ও source comparison", "Cross-cultural communication", "Listening ও response practice", "Remote collaboration norms", "Meaning ও attribution review"],
  jobs: ["Role ও requirement research", "Skill evidence ও case study", "CV/application tailoring", "Interview story practice", "Offer ও scam-safety review", "Application tracker ও reflection"],
  digitallife: ["Digital asset ও account inventory", "Profile/ID data minimization", "Backup, recovery ও access", "Wallet/certificate verification", "Export ও portability", "Privacy setting review"],
  health: ["নিজের routine ও reminder goal", "Habit cue ও gentle schedule", "Consent ও device setting", "Accessibility ও interruption control", "Wellbeing reflection", "Medical claims এড়িয়ে safe review"],
  social: ["Community goal ও participation", "Group roles ও facilitation", "Respectful discussion", "Moderation ও report flow", "Privacy ও conflict safety", "Feedback ও group reflection"],
  futuretech: ["Emerging technology vocabulary", "System component ও data flow", "Simulation বা prototype design", "Security, energy ও privacy", "Evidence ও limitation review", "Responsible-use report"],
  gamification: ["Outcome ও fair scoring", "Progress signal ও feedback", "Streak ও habit design", "Challenge difficulty ও inclusion", "Reward balance ও wellbeing", "Abuse case ও iteration"],
  privacy: ["Personal data ও threat surface", "Password, MFA ও sessions", "Permission ও sharing review", "Private notes ও backup", "Recovery ও incident response", "Data deletion/report boundary"],
  premiumf: ["Feature goal ও success measure", "Workflow configuration", "Input quality ও output review", "Time/cost constraint", "Privacy ও source check", "Human approval ও improvement"],
  unique: ["User problem ও expected behavior", "Data/state flow map", "Fallback ও offline state", "Accessibility ও device checks", "Sync/privacy/permission review", "Release checklist ও feedback"],
  webapp: ["Page structure ও semantic HTML", "Responsive style ও navigation", "Client/server responsibility", "API, data validation ও errors", "QA, performance ও accessibility", "Secure deployment checklist"],
  graphics: ["Logo, brand ও brief", "Composition ও grid", "Typography ও visual hierarchy", "Color, contrast ও palette", "Asset/layer refinement", "Print/digital export checks"],
  freelancing: ["Freelance scope ও expectations", "Niche ও sample demo", "Portfolio/profile proof", "Proposal, offer ও delivery", "Pricing, revision ও payment safety", "Client handoff ও case study"],
};

export const skillIdFor = (name: string) => name.trim().toLowerCase().replace(/\+\+/g, "-plus-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const buildLessons = (name: string, kind: WorkspaceKind, categoryKey: string): SkillLesson[] => {
  const curatedTopics = skillCurriculumTracks.find((track) => track.match.test(name))?.topics;
  const categoryTopics = categoryCurriculumTopics[categoryKey];
  const topics = curatedTopics
    ?? categoryTopics?.map((topic) => `${name}: ${topic}`)
    ?? defaultCurriculumTopics[kind].map((topic) => `${name}: ${topic}`);
  let topicIndex = 0;

  return (Object.keys(lessonTemplates[kind]) as SkillLevel[]).flatMap((level) =>
    lessonTemplates[kind][level].map((template, index) => {
      const topic = topics[topicIndex] ?? `${name}: ${template.title}`;
      topicIndex += 1;
      const baseQuiz = template.quiz(name);
      return {
        id: `${skillIdFor(name)}-${level}-${index + 1}`,
        level,
        title: topic,
        objectives: [...template.objectives, `এই Skill-এর “${topic}” ধারণা দিয়ে একটি ছোট কাজ তৈরি করো।`],
        tools: template.tools,
        steps: [`“${topic}” বিষয়ে একটি বাস্তব উদাহরণ বা প্রশ্ন বেছে নাও।`, ...template.steps.slice(1)],
        example: `${template.example(name)} এই পাঠের নির্দিষ্ট ফোকাস: ${topic}.`,
        practice: `${template.practice(name)} তৈরি করা ফলে “${topic}” বিষয়টি স্পষ্টভাবে দেখাও.`,
        quiz: { ...baseQuiz, question: `${topic} — ${baseQuiz.question}` },
      };
    }),
  );
};

const buildProgramLessons = (name: string, kind: WorkspaceKind, modules: string[]): SkillLesson[] => modules.map((title, index) => {
  const firstLevelEnd = Math.ceil(modules.length / 3);
  const secondLevelEnd = Math.ceil((modules.length * 2) / 3);
  const level: SkillLevel = index < firstLevelEnd ? "beginner" : index < secondLevelEnd ? "intermediate" : "advanced";
  const templates = lessonTemplates[kind][level];
  const template = templates[index % templates.length];
  const quiz = template.quiz(name);
  return {
    id: `${skillIdFor(name)}-module-${String(index + 1).padStart(2, "0")}`,
    level,
    title,
    objectives: [`${title} module-এর লক্ষ্য ও ব্যবহার ব্যাখ্যা করতে পারা`, ...template.objectives.slice(1)],
    tools: template.tools,
    steps: [`${title} নিয়ে একটি নির্দিষ্ট output বা কাজ বেছে নাও।`, ...template.steps.slice(1)],
    example: `${template.example(name)} এই module-এর focus: ${title}.`,
    practice: `${template.practice(name)} Practice focus: ${title}.`,
    quiz: { ...quiz, question: `${title}: ${quiz.question}` },
    explanation: quiz.explanation,
    aiHelpPrompt: `${name} এর “${title}” module সহজ বাংলায় বুঝিয়ে ধাপে ধাপে একটি নিরাপদ practice task দাও।`,
  };
});

export type SkillDefinitionInput = {
  name: string;
  category: string;
  categoryKey: string;
  icon: string;
  introduction?: string;
  workspaceKind?: WorkspaceKind;
  workspaceLabel?: string;
  workspaceProfile?: Partial<SkillWorkspaceProfile>;
  lessons?: SkillLesson[];
  practiceTasks?: string[];
  sources?: string[];
};

export const createSkillDefinition = (entry: SkillDefinitionInput): SkillDefinition => {
  const id = skillIdFor(entry.name);
  const workspaceKind = entry.workspaceKind ?? workspaceFor(entry.name, entry.categoryKey, entry.category);
  const defaultProfile = specializedWorkspace(entry.name, workspaceKind);
  const workspaceProfile: SkillWorkspaceProfile = {
    ...defaultProfile,
    ...entry.workspaceProfile,
    label: entry.workspaceLabel ?? entry.workspaceProfile?.label ?? defaultProfile.label,
  };
  const lessons = entry.lessons?.length
    ? entry.lessons
    : id === "vibe-coding" ? VIBE_CODING_LESSONS
      : id === "video-editing" ? VIDEO_EDITING_LESSONS
        : buildLessons(entry.name, workspaceKind, entry.categoryKey);
  return {
    id,
    name: entry.name,
    category: entry.category,
    categoryKey: entry.categoryKey,
    icon: entry.icon,
    workspaceKind,
    workspaceLabel: workspaceProfile.label,
    workspaceProfile,
    introduction: entry.introduction ?? `${entry.name} শেখার জন্য পাঠ, নিরাপদ অনুশীলন এবং নিজের কাজ গড়ার পথ।`,
    tools: workspaceProfile.tools.map((tool) => `${entry.name}: ${tool}`),
    lessons,
    practiceTasks: entry.practiceTasks?.length ? entry.practiceTasks : lessons.map((lesson) => lesson.practice),
    sources: entry.sources ?? ["Skill Catalog"],
  };
};

  const sourceEntries: Array<{ name: string; category: string; categoryKey: string; icon: string; source: string; lessons?: SkillLesson[]; practiceTasks?: string[] }> = [];

PROMPT_SKILL_PROGRAMS.forEach((program) => sourceEntries.push({
  name: program.name,
  category: program.category,
  categoryKey: program.categoryKey,
  icon: program.emoji,
  lessons: buildProgramLessons(program.name, workspaceFor(program.name, program.categoryKey, program.category), program.modules),
  practiceTasks: program.practiceTasks,
  source: "Featured A–Z Program",
}));

SKILL_CATEGORIES.forEach((group) => group.items.forEach((name) => sourceEntries.push({ name, category: group.title, categoryKey: group.key, icon: group.emoji, source: "Future Skills Hub" })));
Object.entries(SKILL_TOPIC_SECTIONS).forEach(([key, group]) => group.items.forEach((topic) => sourceEntries.push({ name: topic.title, category: group.title.replace(/^[^ ]+\s*/, ""), categoryKey: key, icon: topic.icon, source: "Skill Topics" })));
FEATURE_GROUPS.forEach((group) => group.items.forEach((name) => sourceEntries.push({ name, category: group.title, categoryKey: group.key, icon: group.emoji, source: "Feature Universe" })));
PROMPT_SKILL_CATEGORIES.forEach((group) => group.items.forEach((name) => sourceEntries.push({ name, category: group.title, categoryKey: group.key, icon: group.emoji, source: "Uploaded Skill Master Brief" })));
[
  { name: "Artificial Intelligence", category: "AI Skills", categoryKey: "ai", icon: "🤖" },
  { name: "AI Tools", category: "AI Skills", categoryKey: "ai", icon: "🧰" },
  { name: "Prompt Engineering", category: "AI Skills", categoryKey: "ai", icon: "✍️" },
  { name: "Software Development", category: "Coding Skills", categoryKey: "coding", icon: "💻" },
  { name: "Web Development", category: "Coding Skills", categoryKey: "coding", icon: "🌐" },
  { name: "App Development", category: "Coding Skills", categoryKey: "coding", icon: "📱" },
  { name: "Programming", category: "Coding Skills", categoryKey: "coding", icon: "👨‍💻" },
  { name: "HTML & CSS", category: "Coding Skills", categoryKey: "coding", icon: "🧩" },
  { name: "JavaScript", category: "Coding Skills", categoryKey: "coding", icon: "🟨" },
  { name: "Python", category: "Coding Skills", categoryKey: "coding", icon: "🐍" },
  { name: "React", category: "Coding Skills", categoryKey: "coding", icon: "⚛️" },
  { name: "Database", category: "Coding Skills", categoryKey: "coding", icon: "🗄️" },
  { name: "UI/UX Design", category: "Creative Skills", categoryKey: "creative", icon: "🖌️" },
  { name: "Graphic Design", category: "Creative Skills", categoryKey: "creative", icon: "🎨" },
  { name: "Video Editing", category: "Creative Skills", categoryKey: "creative", icon: "🎬" },
  { name: "Digital Marketing", category: "Career Skills", categoryKey: "career", icon: "📣" },
  { name: "Content Creation", category: "Creative Skills", categoryKey: "creative", icon: "📝" },
  { name: "Freelancing Basics", category: "Career Skills", categoryKey: "career", icon: "💼" },
  { name: "Cyber Safety", category: "Digital Skills", categoryKey: "digital", icon: "🛡️" },
  { name: "Technology & Innovation", category: "Future Skills", categoryKey: "future", icon: "🚀" },
  { name: "AI Image Create", category: "AI Skills", categoryKey: "ai", icon: "🖼️" },
  { name: "AI Coder", category: "Coding Skills", categoryKey: "coding", icon: "🤖" },
  { name: "Vibe Coding", category: "Coding Skills", categoryKey: "coding", icon: "⌨️" },
  { name: "Dropshipping", category: "Career Skills", categoryKey: "career", icon: "📦" },
  { name: "Trading Education", category: "Money Skills", categoryKey: "money", icon: "📈" },
  { name: "Programming Languages", category: "Coding Skills", categoryKey: "coding", icon: "⌨️" },
  { name: "Database Development", category: "Coding Skills", categoryKey: "coding", icon: "🗄️" },
  { name: "API Development", category: "Coding Skills", categoryKey: "coding", icon: "🔌" },
].forEach((item) => sourceEntries.push({ ...item, source: "Core Skill Brief" }));
[
  { name: "Languages Learning", category: "Home Skills", categoryKey: "home", icon: "🌐" },
  { name: "Graphics Design", category: "Home Skills", categoryKey: "home", icon: "🎨" },
  { name: "Freelancing", category: "Home Skills", categoryKey: "home", icon: "💼" },
  { name: "Web & Apps Development", category: "Home Skills", categoryKey: "home", icon: "🌐" },
  { name: "Trading Education", category: "Home Skills", categoryKey: "home", icon: "📈" },
  { name: "AI Image Create", category: "Home Skills", categoryKey: "home", icon: "🎨" },
  { name: "AI Coder", category: "Home Skills", categoryKey: "home", icon: "👨‍💻" },
  { name: "Dropshipping", category: "Home Skills", categoryKey: "home", icon: "🛒" },
].forEach((item) => sourceEntries.push({ ...item, source: "Home Screen" }));

const skillMap = new Map<string, SkillDefinition>();
sourceEntries.forEach((entry) => {
  const id = skillIdFor(entry.name);
  if (!id) return;
  const existing = skillMap.get(id);
  if (existing) {
    if (!existing.sources.includes(entry.source)) existing.sources.push(entry.source);
    return;
  }
  skillMap.set(id, createSkillDefinition({ ...entry, sources: [entry.source] }));
});

export const SKILL_REGISTRY = [...skillMap.values()];
export const SKILL_REGISTRY_COUNT = SKILL_REGISTRY.length;

export const getSkillById = (id: string | undefined) =>
  id ? SKILL_REGISTRY.find((skill) => skill.id === id.toLowerCase()) : undefined;

export const getSkillByName = (name: string) => {
  const exactId = skillIdFor(name);
  return getSkillById(exactId) ?? SKILL_REGISTRY.find((skill) => skill.name.toLowerCase() === name.trim().toLowerCase());
};

export const getSkillResumeTarget = (skill: SkillDefinition, lastLessonId: string | null) => {
  const lesson = lastLessonId ? skill.lessons.find((item) => item.id === lastLessonId) : undefined;
  return { lessonId: lesson?.id ?? "", level: lesson?.level ?? "beginner" } as const;
};

export const skillPath = (skill: SkillDefinition, action?: SkillAction) => {
  const base = `/skills/${encodeURIComponent(skill.id)}`;
  return action ? `${base}/${action}` : base;
};

export const skillWorkspaceInfo = (kind: WorkspaceKind) => workspaceInfo[kind];