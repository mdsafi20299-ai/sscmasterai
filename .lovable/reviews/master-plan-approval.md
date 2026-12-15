# SSC Master AI — Master Upgrade Plan

## লক্ষ্য

বইয়ের লোগো ও AI Chat-এর Bubble Assistant-কে আরও আকর্ষণীয় করা, সব প্রধান স্ক্রিনকে এক সামঞ্জস্যপূর্ণ নতুন চেহারা দেওয়া, নিরাপদ Admin ব্যবস্থার মধ্যেই থাকা, আসল প্রশ্নপত্র প্রকাশ করা, Voice Orb ও heartbeat উন্নত করা, এবং Publish-এর পর OAuth-সুরক্ষিত MCP সংযোগ সম্পন্ন করা। বিদ্যমান ছাত্র-তথ্য, ক্রেডিট, privacy, access rules ও কাজের ধারা অকারণে বদলানো হবে না।

## বর্তমান অবস্থা — যাচাই করা

- Chat-এর মাঝের Bubble logo প্রথম message পাঠালে header-এর পাশে উড়ে যাওয়ার animation আছে। বইয়ের লোগোও Class 6–10-এ ভিন্ন, তবে সেগুলো এখন code-drawn; নতুন image artwork এখনো তৈরি হয়নি।
- Admin Login ও Registration আছে। Super Admin অনুমতি server-এ যাচাই হয়; email নিশ্চিতকরণ, অনুমোদিত email তালিকা এবং বয়স ১৮+ দরকার। এই যাচাইয়ের code-এ পাঠানো স্থির email/password নেই।
- Test Paper পাতায় কেবল প্রকাশিত ও যাচাইকৃত উৎসের প্রশ্ন দেখানোর ব্যবস্থা আছে; আসল প্রশ্নপত্র না থাকলে পাতাটি বানানো বোর্ড-প্রশ্ন দেখায় না।
- Voice Orb-এ চলমান মেঘ ও audio-reactive heartbeat আছে, দৃশ্যমান status শব্দ নেই। উন্নত internal smoke layers এবং আসল ফোনে microphone/audio দিয়ে পরীক্ষা বাকি।
- MCP-তে নিজের বই, পরীক্ষার ফল ও AI Collection পড়ার তিনটি OAuth-সুরক্ষিত read-only tool আছে। প্রকাশিত app-এ বর্তমান MCP revision ও বাইরের client connection এখনো নিশ্চিত নয়।
- `src/lib/utils.ts`-এ ৬টি লাইন আছে; বলা line 8/type mismatch বর্তমান file-এ নেই। এই turn-এ নতুন build result-ও পাওয়া যায়নি।

## কাজের ধাপ

### ১. নিরাপদ Admin প্রবেশ

- বর্তমান email/password login, email confirmation, private allowlist এবং server-side Super Admin যাচাই বজায় রাখা।
- স্থির password, share করা account বা client-side face match দিয়ে Admin access তৈরি না করা; কোনো password code, document বা app data-তে রাখা হবে না।
- অনুরোধে উল্লেখ করা বয়স ১৬, বর্তমান Super Admin-এর ১৮+ নিয়ম পূরণ করে না। তাই ১৮+ অনুমোদিত ব্যক্তি ও তাঁর confirmed account ছাড়া Super Admin setup/publishing করা হবে না।
- “তিনবার laser face scan” বাস্তব identity/security check নয়। চাইলে পরে শুধু সাজসজ্জার scan animation করা যাবে; সেটি কোনোভাবেই login বা permission নির্ধারণ করবে না।

### ২. বইয়ের artwork ও AI Chat animation

- Class 6–10-এর প্রতিটি বইয়ের জন্য বিষয়, শ্রেণি ও নাম অনুযায়ী আলাদা, পরিষ্কার image-based cover/logo তৈরি করা; কোনো বই যেন আরেকটির সঙ্গে গুলিয়ে না যায়।
- আগে কয়েকটি representative বইয়ের preview, তারপর সব বইয়ে একই visual system প্রয়োগ ও mobile/desktop-এ যাচাই। বর্তমান code-drawn লোগো review না হওয়া পর্যন্ত বাদ যাবে না।
- Chat-এ প্রথম message-এর সময় Bubble Assistant-এর উড়ে যাওয়ার animation-কে মসৃণ করা; reduced-motion ও ছোট পর্দায়ও ব্যবহারযোগ্য রাখা।

### ৩. সব প্রধান স্ক্রিনের নতুন চেহারা

- আগে Home, Chat, Books/Test Paper, Voice, Profile এবং Admin-এর একটি সামঞ্জস্যপূর্ণ design direction নির্ধারণ।
- এরপর screens-গুলোকে Home/navigation, learning & exams, AI/chat & voice, profile/social/music, Admin—এই দলে নতুন করে সাজানো।
- এই ধাপে রং, বিন্যাস, navigation ও presentation বদলাবে; credit charging, student data, permissions, RLS এবং AI logic অপরিবর্তিত থাকবে—যদি আলাদা করে অনুমোদন না আসে।
- প্রতিটি দলের পর mobile ও desktop preview পরীক্ষা; লেখা কাটা, page overflow, ভাঙা navigation বা runtime error থাকলে ঠিক না করে পরের দলে যাওয়া হবে না।

### ৪. আসল Test Paper ও Model Test

- মালিকের দেওয়া ব্যবহার-অনুমোদিত আসল প্রশ্নপত্র সংগ্রহ; প্রতিটির Class, subject/book, board/source, year এবং answer key থাকলে তা আলাদা করে যাচাই।
- Admin-এর মাধ্যমে যাচাই ও প্রকাশের পর Test Paper পাতায় দেখানো। কোনো উৎস/বছর/প্রশ্ন বানিয়ে যোগ করা হবে না; AI অনুশীলনীকে আলাদা করে AI-generated practice বলা হবে।
- প্রকাশের পর source, filters, pagination, answer display এবং অনুমোদিত download পরীক্ষা।

### ৫. Voice Orb ও Heartbeat A–Z

- Orb-এর ভেতরে একাধিক নরম, বিপরীতমুখী cloud/smoke layer, ধীর idle motion, microphone-এ listening ripple, thinking-এ inward swirl এবং speaking-এ আলো/heartbeat pulse যোগ করা। smoke যেন horizontal band, কালো ring বা স্থির দাগ না হয়।
- আগের পছন্দ বজায় থাকবে: orb-এর নিচে status শব্দ নয়, calm heartbeat; নিচের speaker/repeat/Voice ON/Premium row ফিরবে না; +, input, mic ও close থাকবে।
- reduced-motion, performance, idle loop এবং test audio দিয়ে browser-এ পরীক্ষা; তারপর বাস্তব Android ফোনে microphone, speaker ও heartbeat sync হাতে পরীক্ষা। Haptic/স্পর্শ-প্রতিক্রিয়া কেবল native device-এ সম্ভব ও আলাদা যাচাই সাপেক্ষে যোগ হবে।

### ৬. MCP প্রকাশ ও সংযোগ

- বর্তমান read-only, caller-scoped OAuth tools বজায় রেখে OAuth/consent ও manifest readiness পরীক্ষা।
- Publish করার আগে প্রকাশ-পরীক্ষা দেখানো; Publish কেবল ব্যবহারকারীর আলাদা স্পষ্ট অনুমতির পর। এরপর বাইরের AI client-এ app connector যোগ করতে connection approval নেওয়া।
- MCP এখন বই, পরীক্ষার ফল ও AI Collection পড়তে পারে; এটি নিজে app-এর AI উত্তর তৈরি করে না এবং অন্য ছাত্রের private data দেখায় না। নতুন capability চাইলে তা আলাদা অনুমোদন ও privacy review পাবে।

### ৭. চূড়ান্ত যাচাই ও সমাপ্তি

- Typecheck/build ফল, প্রাসঙ্গিক test, 384px mobile এবং desktop browser-এ প্রধান flows যাচাই।
- বাস্তব ফোন, আসল প্রশ্নপত্র, ১৮+ অনুমোদিত Super Admin account, অথবা Publish/connector approval ছাড়া সেসব কাজ সম্পন্ন বলে দাবি করা হবে না।
- Roadmap-এ শুধু যাচাই করা সম্পন্ন কাজ চিহ্নিত হবে; অপেক্ষমাণ নির্ভরতা স্পষ্ট থাকবে।

## অনুমোদনের পরও যেগুলো আপনার কাছ থেকে লাগবে

- আসল, ব্যবহারের অনুমতিযুক্ত Test Paper/Model Test ফাইল এবং প্রতিটির Class/subject/board/year।
- Super Admin setup-এর জন্য ১৮+ অনুমোদিত ব্যক্তির confirmed account; কোনো password chat-এ পাঠাবেন না।
- MCP-কে বাইরে সংযোগ করার সময় Publish এবং connector connection-এর পৃথক অনুমতি।
- Voice sync-এর হাতে পরীক্ষা করার জন্য বাস্তব Android ফোন ও microphone/speaker access।

## অনুমোদনের সীমা

এই পরিকল্পনা অনুমোদন মানে কাজের ক্রম ও নিরাপত্তা-সীমা অনুমোদন; এটি স্থির password ব্যবহার, ১৬ বছর বয়সী account-কে Super Admin করা, ভুয়া face verification, প্রশ্ন বানিয়ে প্রকাশ, বা app Publish করার অনুমতি নয়।