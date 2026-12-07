# SSC Master AI — Consolidated Master Plan

এই পরিকল্পনাটি আপলোড করা Coin/Profile, Enterprise Security, Desktop–Mobile, AI Chat, Voice, Unique Question, PDF এবং Student Ranking নির্দেশনাগুলোকে এক ধারাবাহিক কাজে সাজায়। বিদ্যমান স্ক্রিন, ব্যবহারকারীর তথ্য ও কাজ করা সুবিধা অক্ষত থাকবে।

## বর্তমান অবস্থা
- Profile Name Plate-এর নিচে Master Coin ও AI Chat Credits-এর অ্যানিমেটেড কার্ড আগে থেকেই আছে; এগুলো বাস্তব ব্যবহারকারীভিত্তিক ব্যালেন্স দেখায়। নতুন ব্যালেন্স বা আলাদা wallet তৈরি করা হবে না।
- কয়েন ও credits-এর বর্তমান সার্ভার-নিয়ন্ত্রিত হিসাব/চার্জ নীতি অপরিবর্তিত থাকবে।
- `src/lib/utils.ts`-এ বর্তমানে ৬টি লাইন, দেখানো line 8 নেই; `oj typecheck -b --noEmit` সফল। এই নির্দিষ্ট TS2322 বর্তমান কোডে পুনরুৎপাদন হয়নি।
- আগের AI, voice, private storage, certificate ও responsive সুবিধা আগে যাচাই করে পুনর্ব্যবহার করা হবে; একই কাজের duplicate ব্যবস্থা যোগ হবে না।

## কাজের ধাপ

### ১. বর্তমান অবস্থা ও ত্রুটি পুনরুৎপাদন
- প্রতিটি brief-এর চাহিদাকে বিদ্যমান feature-এর সঙ্গে মিলিয়ে “আছে / আংশিক / নেই / বাইরের নির্ভরতা” হিসেবে চিহ্নিত করা।
- AI উত্তর না-আসার সমস্যা থাকলে লগ ও বাস্তব sign-in flow দিয়ে পুনরুৎপাদন করা; provider quota বা সংযোগের সমস্যা হলে UI-কে কোড ত্রুটি হিসেবে দেখানো হবে না।
- Security scanner-এর বর্তমান ফলাফল সংগ্রহ করা; prompt-এ বলা “৮টি সমস্যা” বাস্তব তালিকার সঙ্গে যাচাই না করে ধরে নেওয়া হবে না।

### ২. নিরাপত্তা আগে
- প্রতিটি প্রকৃত finding-এর কারণ ও প্রভাব নথিবদ্ধ করে secrets, authentication, server-validated Admin access, RLS/owner scope, Edge Functions, AI requests, coins/credits/payments, private uploads, rate limits, student privacy, audit logs, dependencies ও deployment settings পর্যায়ক্রমে ঠিক করা।
- যেসব warning তথ্যভিত্তিক বা app-এর ইচ্ছাকৃত privacy choice, সেগুলো লুকানো বা dismiss না করে কারণ ও ঝুঁকি জানানো।
- কোনো user data মুছে না ফেলে এবং existing feature বন্ধ না করে targeted tests ও পুনরায় security scan চালানো।

### ৩. Coin/Profile দৃশ্যমানতা পরিমার্জন
- বর্তমান coin art ও দুই balance card-কে আপলোডের reference-এর সঙ্গে তুলনা করে কেবল প্রয়োজনীয় visual gap ঠিক করা; নতুন artwork দরকার হলে পুরোনো balance logic অপরিবর্তিত রাখা।
- Coin-এর motion, light/dark mode, reduced-motion ও ছোট পর্দায় পাঠযোগ্যতা যাচাই করা; credits ও coins-এর আলাদা পরিচয় বজায় রাখা।

### ৪. নির্ভরযোগ্য AI Chat ও সমৃদ্ধ উত্তর
- বিদ্যমান AI model/provider routing ব্যবহার করে উত্তর ব্যর্থতার কারণ আলাদা করা; timeout, quota, retry ও ব্যবহারকারীর উপযোগী error state যাচাই করা।
- নিরাপদ Markdown, code, document/form, শিক্ষামূলক table এবং প্রাসঙ্গিক copy/download actions-এর reusable rendering যোগ বা ঘাটতি পূরণ করা।
- Streaming-এ অসম্পূর্ণ table/code-কে সম্পূর্ণ ফল হিসেবে না দেখিয়ে, উত্তর শেষ হলে যথাযথভাবে render করা; কোনো ভুয়া button বা ভুয়া board-claim নয়।

### ৫. Voice ও Desktop–Mobile সক্ষমতা
- বর্তমান responsive layout বজায় রেখে Desktop ও Mobile-এর উপযোগী control যাচাই করা; একটির আকার অন্যটিতে জোর করে ব্যবহার করা হবে না।
- Voice animation বাস্তব microphone audio level-এর সঙ্গে যুক্ত হবে; prerecorded বা কৃত্রিম activity দেখানো হবে না।
- Microphone, camera ও screen share কেবল ব্যবহারকারীর স্পষ্ট অনুমতিতে চালু হবে। Web-এ যা সম্ভব নয়, তা দাবি করা হবে না; native-only Android কাজ Capacitor/Android integration-এ সীমাবদ্ধ থাকবে।
- Voice history বিদ্যমান authenticated, owner-scoped chat history-তেই থাকবে—দ্বিতীয় transcript store তৈরি হবে না।

### ৬. প্রশ্নের বৈচিত্র্য ও যাচাই
- Class, subject ও chapter অনুযায়ী প্রশ্ন তৈরি/বাছাই; প্রকাশিত Admin content-কে অগ্রাধিকার; পূর্বের প্রশ্নের সঙ্গে duplicate ও similarity check; বৈধ variation এবং প্রশ্নের মান যাচাই।
- MCQ option order এলোমেলো হলেও সঠিক উত্তর অক্ষত রাখা; answer key ও grading server-side রাখা; Admin question management যুক্ত করা।
- প্রকৃত duplicate check ছাড়া কোনো প্রশ্নকে “নিশ্চিত unique” বলা হবে না, এবং syllabus-এর বাইরের বিষয় নীরবে যোগ হবে না।

### ৭. PDF ও Ranking
- Certificate/PDF typography, spacing ও print/download output উন্নত করা—মূল প্রশ্ন, উত্তর বা প্রয়োজনীয় তথ্য বাদ না দিয়ে।
- Ranking-এ কেবল বাস্তব অর্জিত ও যাচাইযোগ্য certificate/achievement দেখানো; public profile details-এর opt-in ও বিদ্যমান privacy rules বজায় রাখা।

### ৮. যাচাই ও সমাপ্তি প্রতিবেদন
- সংশ্লিষ্ট নিয়মের focused tests, typecheck, security rescan এবং sign-in করা ব্যবহারকারীর end-to-end flow চালানো।
- ফোন, tablet ও desktop-এ overflow, readability, dark/light mode এবং permissions যাচাই করা; Android device/APK পরীক্ষা কেবল বাস্তব build ও device পাওয়া গেলে সম্পন্ন হিসেবে চিহ্নিত করা।
- শেষে সম্পন্ন কাজ, অবশিষ্ট ঝুঁকি এবং AI quota, Super Admin account বা Android device-এর মতো বাইরের blocker আলাদা করে জানানো; ১০০% নিরাপত্তার দাবি করা হবে না।

## প্রযুক্তিগত সিদ্ধান্ত
- Coin/credit balance ও charge-এর একমাত্র কর্তৃত্ব থাকবে বিদ্যমান server-side ব্যবস্থা; client কেবল প্রদর্শন ও refresh করবে।
- Role যাচাই server-side থাকবে; private files owner-scoped থাকবে; কোনো secret browser-এ যাবে না।
- বিদ্যমান certificate grading, AI provider policy, Profile cards, AppLayout ও Capacitor shell পুনর্ব্যবহার করা হবে; নতুন database object শুধু প্রকৃত ঘাটতি প্রমাণিত হলে যোগ হবে।
- Native phone control, গোপন screen capture, silent permission grant বা বাস্তবে নেই এমন AI/device capability তৈরি বা অনুকরণ করা হবে না।