// Content for the SSC Master AI PDF guide. List only features that exist in the app.
export type GuideSection = {
  id: string;
  icon: "info" | "books" | "guide" | "board" | "ai" | "mcp" | "skills" | "certificate" | "student" | "steps" | "founder" | "projects";
  title: string;
  intro: string;
  items: Array<{ name: string; detail: string }>;
};

export const APP_GUIDE_SECTIONS: GuideSection[] = [
  { id: "about", icon: "info", title: "About SSC Master AI", intro: "SSC Master AI বাংলাদেশের Class 1–10 (School ও Madrasa) এবং SSC শিক্ষার্থীদের জন্য একটি AI শিক্ষা প্ল্যাটফর্ম — পড়া, অনুশীলন, দক্ষতা শেখা ও সার্টিফিকেট এক জায়গায়।", items: [
    { name: "উদ্দেশ্য", detail: "নিজের Class, School বা Madrasa অনুযায়ী সহজ বাংলায় শেখা ও পরীক্ষার প্রস্তুতি।" },
    { name: "শেখার সুযোগ", detail: "বই, প্রশ্ন, মডেল টেস্ট, AI শিক্ষক ও ভবিষ্যতের Skill।" },
    { name: "সুবিধা", detail: "নিজের গতিতে শেখা, ভুল ট্র্যাক করা ও অগ্রগতি দেখা।" },
  ] },
  { id: "education", icon: "books", title: "Books & Education", intro: "পাঠ্যবই থেকে পরীক্ষা পর্যন্ত শেখার টুল।", items: [
    { name: "All Books", detail: "নিজের Class-এর প্রকাশিত School বা Madrasa বই একসাথে।" },
    { name: "Chapter ও Topic", detail: "Admin-প্রকাশিত ও যাচাইকৃত অধ্যায় ও টপিক ধরে পড়া; অনুপলব্ধ পাঠ বানিয়ে দেখানো হয় না।" },
    { name: "MCQ, CQ ও Model Test", detail: "প্রকাশিত প্রশ্ন ও AI-তৈরি অনুশীলন আলাদাভাবে চিহ্নিত।" },
    { name: "3D Learning Lab", detail: "বিষয়ভিত্তিক পাঠ ও উপলভ্য 3D মডেল দেখে শেখা।" },
    { name: "AI Question Solver", detail: "লিখে বা ছবি দিয়ে প্রশ্নের ধাপে ধাপে সমাধান।" },
  ] },
  { id: "guides", icon: "guide", title: "Class 1–9 Guides", intro: "Class 1–9-এ Test Paper-এর জায়গায় Made Easy, Panjeree, Lecture ও Anupam গাইড বেছে নেওয়া যায়।", items: [
    { name: "Company → Subject", detail: "প্রথমে গাইড কোম্পানি, তারপর নিজের Class-এর বিষয় নির্বাচন।" },
    { name: "অনুমোদিত PDF", detail: "Super Admin আসল ফাইল, উৎস ও প্রকাশের অনুমতি যাচাই করে PDF প্রকাশ করলে সেটি খোলা ও ডাউনলোড করা যায়।" },
    { name: "AI পাঠ-সহায়তা", detail: "নির্বাচিত বিষয়ে স্বাধীন AI ব্যাখ্যা; এটি প্রকাশকের মূল গাইডের কপি নয়।" },
  ] },
  { id: "board", icon: "board", title: "Class 10 Board Papers", intro: "Class 10-এ ঢাকা, কুমিল্লা, রাজশাহীসহ বোর্ডের যাচাইকৃত বিগত বছরের প্রশ্নপত্রের জন্য আলাদা ব্যবস্থা।", items: [
    { name: "বোর্ড ও বছর", detail: "প্রকাশিত উৎস থেকে বোর্ড, বছর ও প্রশ্নপত্র নির্বাচন।" },
    { name: "প্রশ্ন ও সমীকরণ", detail: "যাচাইকৃত text question, answer, explanation, ছবির বিকল্প উৎস এবং LaTeX সমীকরণ সাজানো দেখায়।" },
    { name: "আসল PDF", detail: "অনুমোদন ও যাচাই সম্পন্ন uploaded board paper PDF খোলা বা ডাউনলোড করা যায়।" },
  ] },
  { id: "ai", icon: "ai", title: "AI Learning Features", intro: "পড়াশোনা ও কাজে AI সহায়তা।", items: [
    { name: "Fast First Answer", detail: "অনুরোধ সঙ্গে সঙ্গে শুরু হয় এবং উত্তরের প্রথম লেখা আসামাত্র দেখানো হয়; তার আগ পর্যন্ত শুধু Thinking দেখা যায়। সময় ইন্টারনেট ও AI সেবার ওপর নির্ভর করে।" },
    { name: "AI Chat ও Voice", detail: "লিখে বা কথা বলে বাংলায় উত্তর; ব্যবহারকারীর অনুরোধ ছাড়া voice নিজে থেকে কথা বলে না।" },
    { name: "LaTeX ও ছবি", detail: "সমীকরণ KaTeX-এ সাজে এবং ছবি দিয়ে প্রশ্ন বিশ্লেষণ করা যায়।" },
    { name: "AI Collection", detail: "Like, Save বা Download করা উত্তর Profile-এ নিজের collection-এ থাকে।" },
  ] },
  { id: "mcp", icon: "mcp", title: "MCP & Plugins", intro: "AI Chat-এর three-line menu এবং Ask Bar & Tools থেকে MCP & Plugins খোলা যায়।", items: [
    { name: "আমার বই ও পরীক্ষার ফল", detail: "External assistant OAuth অনুমোদনের পর নিজের বই ও practice exam result পড়তে পারে।" },
    { name: "AI Collection", detail: "নিজের Like, Save বা Download করা উত্তর read-only আকারে পাওয়া যায়।" },
    { name: "Certificates", detail: "নিজের server-issued certificate-এর code, বিষয়, ফল ও valid/revoked status পড়া যায়।" },
    { name: "সুরক্ষা", detail: "প্রতিটি tool read-only এবং account-scoped; অন্য শিক্ষার্থীর তথ্য দেখা যায় না।" },
  ] },
  { id: "skills", icon: "skills", title: "Skill Development", intro: "Learn, AI Practice, Practice ও Create — একই Skill registry থেকে চারটি পথ।", items: [
    { name: "Vibe Coding Mastery", detail: "AI দিয়ে ওয়েবসাইট ও অ্যাপ তৈরির curriculum; project workspace arbitrary code চালায় না।" },
    { name: "Video Editing", detail: "আলাদা editor studio ও private owner-prefixed media storage।" },
    { name: "Marketing ও Freelancing", detail: "Affiliate, Online Marketing এবং অন্যান্য approved Skill path।" },
    { name: "আরও Skill", detail: "Web ও App Development, Graphics Design, Language Learning এবং 22 approved Master Skills।" },
  ] },
  { id: "certificate", icon: "certificate", title: "Certificate System", intro: "Server-graded পরীক্ষায় পাস করে যাচাইযোগ্য সার্টিফিকেট।", items: [
    { name: "Educational ও Skill Certificate", detail: "বিষয় বা Skill বেছে নিয়ে server-issued পরীক্ষা।" },
    { name: "৪০ MCQ · ৩০ মিনিট", detail: "প্রতিটি সঠিকে ১ নম্বর; বর্তমান প্রকাশিত pass rule Certificate Center-এ দেখা যায়।" },
    { name: "Result ও Grade", detail: "সার্ভারে যাচাই করা নম্বর; client নিজে score ঠিক করতে পারে না।" },
    { name: "QR Verification", detail: "অনন্য Certificate ID ও QR; revoked certificate export আটকে দেওয়া হয়।" },
  ] },
  { id: "student", icon: "student", title: "Student Features", intro: "নিজের অগ্রগতি ও অর্জন।", items: [
    { name: "Student Ranking", detail: "XP অনুযায়ী Rank ও My Certificates।" },
    { name: "Profile", detail: "Class, School/Madrasa, Roll ও ব্যক্তিগত তথ্য।" },
    { name: "History ও Tracker", detail: "পরীক্ষার ইতিহাস, ভুল ও অগ্রগতি।" },
    { name: "Master Coin ও Credits", detail: "Server-recorded balance; client নিজে balance দিতে বা কাটতে পারে না।" },
  ] },
  { id: "how", icon: "steps", title: "How to Use SSC Master AI", intro: "নতুন শিক্ষার্থীর জন্য ধাপে ধাপে।", items: [
    { name: "১. Registration", detail: "Email দিয়ে account খোলো ও Class দাও; account তৈরির পর School/Madrasa একবার বেছে নাও।" },
    { name: "২. পড়ো", detail: "All Books, Guide বা Test Paper থেকে নিজের বিষয় নির্বাচন করো।" },
    { name: "৩. AI ব্যবহার করো", detail: "AI Chat, Voice বা Question Solver দিয়ে প্রশ্ন বুঝে নাও।" },
    { name: "৪. Skill ও পরীক্ষা", detail: "Skill Center থেকে Learn ও Practice করো; Model Test দিয়ে প্রস্তুতি যাচাই করো।" },
    { name: "৫. Certificate নাও", detail: "Certificate Center-এর server-graded পরীক্ষায় পাস করে সার্টিফিকেট নাও।" },
  ] },
  { id: "founder", icon: "founder", title: "Meet Our Founder · Safi Shekh", intro: "সাফি শেখ SSC Master AI-এর Founder & Creator; Founder • Developer • Innovator। Noakhali, Bangladesh-এর একজন young Technology Enthusiast।", items: [
    { name: "পরিচিতি", detail: "Artificial Intelligence, Software Development, Web Development ও digital innovation-এ আগ্রহী; লক্ষ্য প্রযুক্তিতে শিক্ষাকে সহজ ও সহজলভ্য করা।" },
    { name: "Vision", detail: "To make education and digital experiences smarter and more accessible through Artificial Intelligence." },
    { name: "Mission", detail: "Develop useful AI products, modern software and accessible educational technology." },
    { name: "Journey notes", detail: "Owner-supplied: Lovable AI · 210 Credits · Estimated Value ৳6,500 · 7–9 Months · EdTech & AI।" },
  ] },
  { id: "projects", icon: "projects", title: "Founder Projects & Interests", intro: "SSC Master AI live product; অন্যান্য নামগুলো concept বা creative project হিসেবে আলাদা চিহ্নিত।", items: [
    { name: "SHEKH PRO · OMNEX · ZERO.AII", detail: "Browser extension, AI assistant ও personal AI assistant-এর concept descriptions।" },
    { name: "AGENT BUILD AI", detail: "AI Agent building এবং automation concept।" },
    { name: "DEAD ZONE X · TITAN ARENA", detail: "Gaming-related creative projects; launched product দাবি নয়।" },
    { name: "Interests", detail: "AI, Machine Learning, Software Engineering, Web & App Development, Prompt Engineering, UI/UX, Automation ও Entrepreneurship — আগ্রহ হিসেবে, certification হিসেবে নয়।" },
  ] },
];
