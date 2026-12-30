import type { LucideIcon } from "lucide-react";
import { LogIn, Home, MessageCircle, Mic, UserRound, BookOpen, LibraryBig, ClipboardList, GraduationCap, Brain, Award, Plug, Trophy, Code2, User } from "lucide-react";

export type AppScreenGuide = {
  id: string;
  title: string;
  icon: LucideIcon;
  route: string;
  summary: string;
  details: Array<{ heading: string; body: string }>;
};

export const APP_SCREEN_GUIDE: AppScreenGuide[] = [
  { id: "login", title: "Login & Registration Screen", icon: LogIn, route: "/login", summary: "অ্যাকাউন্ট তৈরি, সাইন ইন এবং নিরাপদে অ্যাপে প্রবেশের প্রাথমিক স্ক্রিন।", details: [
    { heading: "এই স্ক্রিনে কী আছে", body: "Email ও password দিয়ে account তৈরি বা sign in করার ব্যবস্থা এবং প্রয়োজন হলে password recovery flow।" },
    { heading: "কীভাবে ব্যবহার করবে", body: "নিজের email দিয়ে registration সম্পন্ন করো, email verification বা sign-in নির্দেশনা অনুসরণ করো এবং নিজের account ব্যবহার করো।" },
    { heading: "নিরাপত্তা", body: "নিজের password কাউকে দেবে না। Admin বা অন্য কারও পরিচয়ে password চাইলে তা শেয়ার করবে না।" },
  ] },
  { id: "home", title: "Home Screen", icon: Home, route: "/", summary: "অ্যাপের প্রধান ড্যাশবোর্ড; এখান থেকে শিক্ষা, AI, স্কিল ও অন্যান্য ফিচারে যাওয়া যায়।", details: [
    { heading: "Header ও পরিচিতি", body: "SSC Master AI logo, account পরিচিতি, notification এবং study timer দেখা যায়।" },
    { heading: "Search ও Feature Cards", body: "Search দিয়ে প্রকাশিত feature খুঁজে নাও। Education, Certificate, Skill ও Other বিভাগে সাজানো feature card থেকে প্রয়োজনীয় screen খোলো।" },
    { heading: "Desktop ও Mobile", body: "বড় স্ক্রিনে sidebar-সহ Desktop Home এবং ছোট স্ক্রিনে mobile-friendly Home layout ব্যবহৃত হয়।" },
  ] },
  { id: "chat", title: "AI Chat Screen", icon: MessageCircle, route: "/chat?mode=ask", summary: "লিখে প্রশ্ন করা, উত্তর পড়া এবং AI-এর সঙ্গে শেখার মূল জায়গা।", details: [
    { heading: "প্রশ্ন ও উত্তর", body: "বাংলা বা ইংরেজিতে প্রশ্ন লিখে পাঠাও। বিষয়ভিত্তিক ব্যাখ্যা, ধাপে ধাপে সমাধান ও শেখার সহায়তা চাইতে পারো।" },
    { heading: "ছবি ও সমীকরণ", body: "সমর্থিত chat flow-তে ছবি দিয়ে প্রশ্ন বোঝাতে পারো; গণিতের সমীকরণ সমর্থিত হলে সাজানোভাবে দেখায়।" },
    { heading: "Answer Collection", body: "সমর্থিত উত্তরের Like, Save ও Download action ব্যবহার করে নিজের AI Collection-এ রাখতে পারো।" },
  ] },
  { id: "voice", title: "Voice Assistant Screen", icon: Mic, route: "/chat?mode=ask&action=voice", summary: "কথা বলে AI-এর সঙ্গে যোগাযোগ এবং voice response শোনার ব্যবস্থা।", details: [
    { heading: "Voice Session", body: "Voice mode চালু করে microphone permission দিলে কথা বলো। Permission না দিলে text chat ব্যবহার করা যাবে।" },
    { heading: "Voice Personas", body: "Cat, Prova, Mera, Jackson ও Zero-সহ উপলভ্য persona নির্বাচন করা যায়; প্রতিটির voice identity ও presentation আলাদা।" },
    { heading: "Smoke Speed", body: "Voice Assistant-এর three-dot menu থেকে সমর্থিত Smoke Speed control ব্যবহার করে orb animation-এর গতি ঠিক করা যায়। এটি কথার audio playback speed-এর সমার্থক নয়।" },
    { heading: "Controls ও Privacy", body: "কথা শেষ হলে session-এর stop বা close control ব্যবহার করো। Microphone access কেবল প্রয়োজনের সময় অনুমতি দাও।" },
  ] },
  { id: "books", title: "Books Screen", icon: BookOpen, route: "/all-books", summary: "নিজের Class এবং School/Madrasa অনুযায়ী পাঠ্যবই খোঁজা ও খোলার জায়গা।", details: [
    { heading: "Book Selection", body: "All Books থেকে নিজের শ্রেণি ও শিক্ষাপ্রতিষ্ঠানের ধরন অনুযায়ী বই নির্বাচন করো।" },
    { heading: "Chapter & Topic", body: "যে বইয়ে অধ্যায় ও topic প্রকাশিত আছে, সেগুলো ধারাবাহিকভাবে খোলো।" },
    { heading: "Book PDF", body: "অনুমোদিত ও প্রকাশিত বইয়ের PDF-এ উপলভ্য Save, Download বা Share control ব্যবহার করো।" },
  ] },
  { id: "guides", title: "Guide Screen", icon: LibraryBig, route: "/group-select?next=guide", summary: "উপলভ্য Guide brand ও subject ধরে পড়ার উপকরণ খোঁজার ব্যবস্থা।", details: [
    { heading: "Guide Brand", body: "অ্যাপে প্রকাশিত Made Easy, Panjeree, Lecture ও Anupam-এর মতো উপলভ্য brand থেকে বেছে নাও।" },
    { heading: "Subject & PDF", body: "Class ও subject নির্বাচন করে কেবল অনুমোদিত এবং প্রকাশিত PDF খোলো।" },
    { heading: "AI Learning Help", body: "প্রকাশকের বইয়ের কপি নয়—AI-এর কাছে আলাদা ব্যাখ্যা বা topic বুঝতে সাহায্য চাইতে পারো।" },
  ] },
  { id: "test-paper", title: "Test Paper Screen", icon: ClipboardList, route: "/test-paper", summary: "পরীক্ষার প্রস্তুতির জন্য Test Paper নির্বাচন, preview এবং অনুমোদিত PDF export।", details: [
    { heading: "Paper Selection", body: "উপলভ্য Class, subject ও প্রকাশিত paper থেকে নির্বাচন করো।" },
    { heading: "Branded PDF", body: "PDF preview-তে SSC Master AI letterhead, topic/title ও page number-সহ পৃষ্ঠা সাজানো থাকে।" },
    { heading: "Download Permission", body: "শুধু downloadAllowed অনুমোদন true থাকা paper-এর PDF download করা যায়।" },
  ] },
  { id: "questions", title: "Question Bank & Exam", icon: GraduationCap, route: "/questions", summary: "প্রশ্ন অনুশীলন, পরীক্ষা ও নিজের প্রস্তুতি যাচাই করার বিভাগ।", details: [
    { heading: "Question Bank", body: "বিষয় ও উপলভ্য filter অনুযায়ী প্রকাশিত প্রশ্ন খুঁজে অনুশীলন করো।" },
    { heading: "Exam & Quiz", body: "উপলভ্য পরীক্ষা বা quiz নির্বাচন করে নির্দেশনা মেনে অংশ নাও।" },
    { heading: "Result & History", body: "নিজের account-এ সংরক্ষিত পরীক্ষার ফল ও history দেখো। AI-generated practice-কে verified board question মনে করবে না।" },
  ] },
  { id: "learning-lab", title: "3D Learning Lab", icon: Brain, route: "/learning-lab/curriculum", summary: "পাঠ ও উপলভ্য interactive 3D model দেখে ধারণা শেখার জায়গা।", details: [
    { heading: "Subject & Chapter", body: "উপলভ্য subject, chapter এবং topic নির্বাচন করো।" },
    { heading: "Interactive Models", body: "যে topic-এ 3D model প্রকাশিত আছে, সেটি খুলে control দিয়ে পর্যবেক্ষণ করো।" },
    { heading: "Learning Support", body: "Model দেখে নিজের ভাষায় ধারণা বোঝার চেষ্টা করো; প্রয়োজনে AI Chat-এ প্রশ্ন করো।" },
  ] },
  { id: "skills", title: "Skills Hub", icon: Code2, route: "/skills-hub", summary: "প্রযুক্তি ও অন্যান্য দক্ষতা শেখা, অনুশীলন ও project তৈরি করার বিভাগ।", details: [
    { heading: "Learn & Practice", body: "প্রকাশিত Skill থেকে lesson পড়ো, AI Practice বা নিজের Practice করো।" },
    { heading: "Create", body: "সমর্থিত skill workspace-এ project তৈরি করো; app-এর নিরাপত্তা সীমা মেনে কাজ করো।" },
    { heading: "Skill Progress", body: "নিজের অগ্রগতি Profile-এর সংশ্লিষ্ট অংশে দেখো।" },
  ] },
  { id: "certificates", title: "Certificate Screen", icon: Award, route: "/certificates/center", summary: "Educational ও Skill certificate পরীক্ষা, ফল এবং নিজের certificate দেখার বিভাগ।", details: [
    { heading: "Certificate Center", body: "উপলভ্য Educational বা Skill subject নির্বাচন করে পরীক্ষার নিয়ম পড়ো।" },
    { heading: "Exam & Result", body: "Server-graded exam সম্পন্ন হলে নিজের result ও grade দেখো।" },
    { heading: "Verification", body: "প্রকাশিত certificate-এর unique ID ও QR verification তথ্য ব্যবহার করে status যাচাই করা যায়।" },
  ] },
  { id: "plugins", title: "MCP & Plugins Screen", icon: Plug, route: "/mcp-plugins", summary: "অনুমোদিত external assistant integration এবং read-only tools সম্পর্কে তথ্য।", details: [
    { heading: "Connection", body: "সমর্থিত integration-এর জন্য অনুমোদন ও connection flow অনুসরণ করো।" },
    { heading: "Available Data", body: "অনুমোদিত tool নিজের বই, certificate বা practice result-এর মতো account-scoped তথ্য read-only ভাবে দিতে পারে।" },
    { heading: "Account Safety", body: "কোনো অচেনা app-কে password বা verification code দেবে না।" },
  ] },
  { id: "ranking", title: "Student Ranking Screen", icon: Trophy, route: "/ranking", summary: "শিক্ষার্থীদের প্রকাশিত ranking ও নিজের অবস্থান দেখার বিভাগ।", details: [
    { heading: "Ranking", body: "অ্যাপে প্রকাশিত ranking তথ্য ও উপলভ্য category দেখো।" },
    { heading: "Progress", body: "নিজের learning activity এবং eligible progress অনুযায়ী প্রদর্শিত তথ্য বোঝো।" },
    { heading: "Privacy", body: "অন্য শিক্ষার্থীর private account তথ্য এই screen-এ প্রকাশ করা হয় না।" },
  ] },
  { id: "profile", title: "Profile & Settings Screen", icon: UserRound, route: "/profile", summary: "নিজের account, learning progress এবং app settings পরিচালনার জায়গা।", details: [
    { heading: "Profile", body: "নিজের account information এবং Class বা education preference দেখো ও উপলভ্য হলে update করো।" },
    { heading: "History & Progress", body: "Exam history, AI Collection, performance ও learning progress-এর screen খোলো।" },
    { heading: "Settings", body: "UI Change, language ও account settings-এর উপলভ্য control ব্যবহার করো।" },
  ] },
  { id: "owner-founder", title: "Owner / Founder Details — Safi Shekh", icon: User, route: "/founder", summary: "SSC Master AI-এর creator ও founder-এর পরিচিতি, কাজের ক্ষেত্র, project এবং vision।", details: [
    { heading: "পরিচিতি", body: "Safi Shekh SSC Master AI-এর Founder ও Creator। তাঁর ব্যবহৃত পরিচিতি: Founder • Developer • Innovator।" },
    { heading: "কাজের ক্ষেত্র", body: "Software, Web ও App Development, AI assistant ও chatbot, AI model integration, UI/UX এবং prompt engineering নিয়ে কাজ ও project development-এ আগ্রহী।" },
    { heading: "Project", body: "SSC Master AI তাঁর তৈরি শিক্ষা-কেন্দ্রিক AI platform। অন্যান্য পরিচিত project/concept-এর মধ্যে Agent Build AI, Zero.aii, SHEKH PRO, OMNEX Vampire, DEAD ZONE X এবং Titan Arena রয়েছে; সবগুলোকে released product বলা হচ্ছে না।" },
    { heading: "আগ্রহ ও লক্ষ্য", body: "AI, software engineering, digital product building, automation, game development ও শিক্ষাকে প্রযুক্তির মাধ্যমে সহজ করার বিষয়ে আগ্রহী।" },
    { heading: "Development Journey", body: "Owner-provided notes অনুযায়ী SSC Master AI তৈরিতে Lovable AI-এর 210 credits ব্যবহার করা হয়েছিল এবং development-এ আনুমানিক 7–9 মাস সময় লেগেছিল। ৳6,500 হলো user-provided estimated value, audited cost নয়।" },
    { heading: "ব্যক্তিগত তথ্য", body: "বয়সসহ ব্যক্তিগত তথ্য এখানে প্রকাশ করা হয়নি। Public profile-এ কেবল কাজ ও project-সম্পর্কিত তথ্য রাখা হয়েছে।" },
  ] },
];
