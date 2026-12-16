// Content for the SSC Master AI PDF guide. List only features that exist in the app.
export type GuideSection = { id: string; letter: string; title: string; intro: string; items: Array<{ name: string; detail: string }> };

export const APP_GUIDE_SECTIONS: GuideSection[] = [
  { id: "about", letter: "A", title: "About SSC Master AI", intro: "SSC Master AI বাংলাদেশের Class 1–10 (School ও Madrasa) এবং SSC শিক্ষার্থীদের জন্য একটি AI শিক্ষা প্ল্যাটফর্ম — পড়া, অনুশীলন, দক্ষতা শেখা ও সার্টিফিকেট এক জায়গায়।", items: [
    { name: "উদ্দেশ্য", detail: "নিজের Class অনুযায়ী সহজ বাংলায় শেখা ও পরীক্ষার প্রস্তুতি।" },
    { name: "শেখার সুযোগ", detail: "বই, প্রশ্ন, মডেল টেস্ট, AI শিক্ষক ও ভবিষ্যতের Skill।" },
    { name: "সুবিধা", detail: "নিজের গতিতে শেখা, ভুল ট্র্যাক করা ও অগ্রগতি দেখা।" },
  ] },
  { id: "education", letter: "B", title: "Education Features", intro: "পাঠ্যবই থেকে পরীক্ষা পর্যন্ত সব পড়াশোনার টুল।", items: [
    { name: "All Books", detail: "নিজের Class-এর সব বিষয়ের বই একসাথে।" },
    { name: "Subject ও Chapter-wise Learning", detail: "বিষয় ও অধ্যায় ধরে পড়া ও অনুশীলন।" },
    { name: "Question Bank ও Board Questions", detail: "বিষয়ভিত্তিক প্রশ্ন; Board প্রশ্ন Class 9–10-এর জন্য।" },
    { name: "MCQ ও CQ", detail: "বহুনির্বাচনী ও সৃজনশীল প্রশ্নের অনুশীলন।" },
    { name: "Model Test ও Exam & Quiz", detail: "সময় ধরে পরীক্ষা ও দৈনিক কুইজ।" },
    { name: "3D Learning Lab", detail: "বিষয়ভিত্তিক পাঠ ও 3D মডেল দেখে শেখা।" },
    { name: "AI Question Solver", detail: "লিখে বা ছবি দিয়ে প্রশ্নের ধাপে ধাপে সমাধান।" },
  ] },
  { id: "ai", letter: "C", title: "AI Features", intro: "পড়াশোনা ও কাজে AI সহায়তা।", items: [
    { name: "AI Chat", detail: "যেকোনো প্রশ্নে বাংলায় উত্তর ও ব্যাখ্যা।" },
    { name: "AI Voice Assistant", detail: "কথা বলে AI-এর সঙ্গে শেখা।" },
    { name: "AI Image Create", detail: "AI দিয়ে ছবি তৈরি ও Image Store-এ রাখা।" },
    { name: "AI Coder", detail: "কোড লেখা ও প্রোগ্রামিং শেখায় সহায়তা।" },
    { name: "AI Memory", detail: "অনুমতি দিলে তোমার পছন্দ মনে রেখে উত্তর।" },
  ] },
  { id: "skills", letter: "D", title: "Skill Development", intro: "চারটি সম্পূর্ণ A–Z Skill Program সহ অনেক Skill — Learn, AI Practice, Practice ও Create।", items: [
    { name: "Vibe Coding Mastery", detail: "AI দিয়ে ওয়েবসাইট ও অ্যাপ তৈরি — ৩৪টি মডিউল।" },
    { name: "Professional Video Editing", detail: "CapCut থেকে Cinematic Editing — ৩৬টি মডিউল।" },
    { name: "Affiliate Marketing", detail: "নৈতিক Affiliate ব্যবসা — ৩৪টি মডিউল।" },
    { name: "Complete Online Marketing", detail: "Social, SEO, Ads ও Analytics — ৩৭টি মডিউল।" },
    { name: "আরও Skill", detail: "Web ও App Development, Graphics Design, Freelancing, Trading, Dropshipping ইত্যাদি।" },
  ] },
  { id: "certificate", letter: "E", title: "Certificate System", intro: "পরীক্ষায় পাস করে যাচাইযোগ্য সার্টিফিকেট।", items: [
    { name: "Educational ও Skill Certificate", detail: "বিষয় বা Skill বেছে নিয়ে পরীক্ষা।" },
    { name: "৪০ MCQ · ৩০ মিনিট", detail: "Hard প্রশ্ন, প্রতিটি সঠিকে ১ নম্বর, পাস ১৫।" },
    { name: "Result ও Grade", detail: "A+ থেকে D পর্যন্ত গ্রেড; সার্ভারে যাচাই করা নম্বর।" },
    { name: "Certificate ও QR Verification", detail: "অনন্য Certificate ID ও QR দিয়ে যে কেউ যাচাই করতে পারে।" },
  ] },
  { id: "student", letter: "F", title: "Student Features", intro: "নিজের অগ্রগতি ও অর্জন।", items: [
    { name: "Student Ranking", detail: "XP অনুযায়ী Rank ও My Certificates।" },
    { name: "Profile", detail: "Class, Roll ও ব্যক্তিগত তথ্য।" },
    { name: "Learning History ও Tracker", detail: "পরীক্ষার ইতিহাস, ভুল ও অগ্রগতি।" },
    { name: "Master Coin", detail: "পড়ে Coin অর্জন ও Credit কেনা।" },
  ] },
  { id: "how", letter: "G", title: "How to Use SSC Master AI", intro: "নতুন শিক্ষার্থীর জন্য ধাপে ধাপে।", items: [
    { name: "১. Registration", detail: "Email বা Google দিয়ে অ্যাকাউন্ট খোলো।" },
    { name: "২. Class বেছে নাও", detail: "Profile-এ Class ও Roll দাও — সব কনটেন্ট সেই Class অনুযায়ী আসবে।" },
    { name: "৩. পড়ো", detail: "All Books ও Question Bank থেকে বিষয় ধরে পড়ো।" },
    { name: "৪. AI ব্যবহার করো", detail: "AI Chat, Voice বা Question Solver দিয়ে প্রশ্ন বুঝে নাও।" },
    { name: "৫. Skill শেখো", detail: "Skill Center থেকে Program বেছে Learn ও Practice করো।" },
    { name: "৬. পরীক্ষা দাও", detail: "Model Test ও Quiz দিয়ে প্রস্তুতি যাচাই করো।" },
    { name: "৭. Certificate নাও", detail: "Certificate Center-এ ৪০ MCQ পরীক্ষায় পাস করে সার্টিফিকেট নাও।" },
  ] },
];
