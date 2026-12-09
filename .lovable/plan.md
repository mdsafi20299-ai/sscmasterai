# SSC Master AI — নিরাপত্তা, AI Chat, Voice ও Learning Master Plan

**এখনকার ধাপ: শুধু এই পরিকল্পনা।** অনুমোদন না হওয়া পর্যন্ত অ্যাপের কোড, database, account, API key, মূল্য, সার্টিফিকেটের নিয়ম বা voice settings বদলানো হবে না।

## পরিদর্শনে যা পাওয়া গেছে

- দেখানো `src/lib/utils.ts(8,7)` ত্রুটিটি বর্তমান ফাইলে নেই: ফাইলটিতে মাত্র ৪টি লাইন, এবং কোনো সংখ্যা-থেকে-স্ট্রিং assignment নেই। তাই এই বার্তার জন্য কোড পরিবর্তন করা হবে না।
- সর্বশেষ security scan সম্পূর্ণ এবং এতে ঠিক ২টি `Warning` আছে; দুটিই নিচে আলাদা করে চিহ্নিত।
- AI Chat `chat` ও `parallel-chat` function দিয়ে streaming OpenAI সংযোগ ব্যবহার করে। সার্ভারে ১৫টি key slot আছে; key-গুলো browser-এ দেওয়া হয় না। কেবল credential failure বা স্পষ্ট `insufficient_quota`-তে পরের key পরীক্ষা হয়। সাধারণ `429 rate_limited`-এ key ঘোরানো বা একই request আবার চালানো হয় না। ছবির বার্তাটি provider-এর rate limit; Premium/“Unlimited” credit এটি সরাতে পারে না।
- উত্তরের জন্য renderer এবং Copy/Share কাজ আছে; Copy ও Share এখন প্রতিটি উত্তরের “More” menu-তে। পরিকল্পনায় সফল উত্তরের জন্য এগুলো সহজে পাওয়া যায় কি না যাচাই হবে।
- Voice Orb ইতিমধ্যেই Three.js shader-এ cloud/smoke flow চালায়। মাইক্রোফোনের level আসল `AnalyserNode` থেকে আসে; server TTS-এর audio element-ও মাপা হয়। Device `speechSynthesis` fallback-এর আসল output level বর্তমানে মাপা হয় না—সেখানে নকল audio reaction যোগ করা হবে না।
- Voice persona নির্বাচন, মাইক চালু করা এবং Hands-free আলাদা control-এ আছে। বর্তমান orb state `idle/listening/thinking/speaking/blocked`; `paused/error` আলাদা state নয়। হালকা theme-এ কালো দাগটি asset-এর ভেতর নাকি CSS-এ, তা implementation-এর আগে নির্দিষ্ট করে দেখা হবে।
- আগের roadmap অনুযায়ী Test Paper/Question Engine আছে, কিন্তু প্রকাশিত ও যাচাইকৃত বোর্ড প্রশ্নপত্র নেই। Admin-এর Certificate Management page-ও ইতিমধ্যে আছে; নতুন duplicate page বানানো হবে না।

## Security scan-এর ২টি অবশিষ্ট finding

### ১. Admin নিজের credit-purchase মূল্য কমাতে পারেন

- **Finding:** `Any super administrator can cut their credit-purchase price`
- **ID:** `lov_finding_481e22b10b86c80d`
- **Severity:** Warning
- **স্থান:** `public.admin_set_credit_coin_price(int4,int4)`, `drizzle/migrations/0008_credit_prices_music_catalog.sql`, `src/components/admin/AdminCreditPriceEditor.tsx`.
- **কারণ:** function Super Admin যাচাই করে, কিন্তু বিদ্যমান package-এর coin price ১–১০০,০০০-এর মধ্যে Admin নিজেই বদলাতে পারেন। একই প্রকাশিত মূল্য `redeem_coin_credits`-এ তার নিজের কেনাকাটাতেও লাগে; audit log পরিবর্তনটি নথিভুক্ত করে, বাধা দেয় না।
- **প্রস্তাবিত সুরক্ষা:** দাম কমানোর পরিবর্তনটি database-এ pending রাখুন, অন্য একজন Super Admin-এর আলাদা অনুমোদন ছাড়া কার্যকর করবেন না; অনুরোধকারী নিজে অনুমোদন করতে পারবেন না। অনুমোদিত বর্তমান প্রকাশিত মূল্য সব ক্রেতার জন্য একই থাকবে; Admin-এর নিজের কেনাকাটায় দ্বিতীয় অনুমোদন লাগবে না। একাধিক Admin না থাকলে মূল্য-কমানো অনুরোধ pending-ই থাকবে।

### ২. Super Admin নিজের বাতিল certificate আবার বৈধ করতে পারেন

- **Finding:** `Any super administrator can restore their own certificate`
- **ID:** `lov_finding_e32f3896e73bac7a`
- **Severity:** Warning
- **স্থান:** `public.admin_set_certificate_status(uuid,text)`, `drizzle/migrations/0017_audit_certificate_status_changes.sql`, `src/pages/admin/AdminCertificatesPage.tsx`.
- **কারণ:** function Super Admin ও `valid/revoked` status যাচাই করে, কিন্তু certificate-এর owner ও পরিবর্তনকারী একই কি না দেখে না। Public verification-এ সেই status-ই দেখানো হয়।
- **প্রস্তাবিত সুরক্ষা:** server-side function-এ Admin নিজের certificate-কে `valid` করতে না পারা enforce করুন; অন্য Super Admin-ই restore করতে পারবেন, এবং status change-গুলো audit log-এ থাকবে।
- **আগের সিদ্ধান্তের সঙ্গে সংঘাত:** 2026-12-09-এ আপনি Super Admin-কে নিজের certificate দ্বিতীয় Admin ছাড়াই restore করার অনুমতি দিয়েছিলেন। এই finding সরাতে সেই নিয়ম বদলাতে হবে। আপনার স্পষ্ট অনুমোদন ছাড়া এটি বদলানো হবে না; পুরোনো নিয়ম বহাল থাকলে finding-টিকে fixed বলা যাবে না।

## ধাপে ধাপে বাস্তবায়ন

### ধাপ ১ — Baseline ও নিরাপদ পরীক্ষা

- বর্তমান scan, build, সংশ্লিষ্ট tests ও server logs সংরক্ষণ করে একই request-এর baseline নিন।
- `utils.ts`-এর কাল্পনিক line-8 error-কে আলাদা bug হিসেবে ধরবেন না।
- কোনো গোপন key পড়া, chat transcript log করা, user data মুছে ফেলা বা test-এর নামে বাস্তব credit খরচ করা হবে না।

### ধাপ ২ — দুই Security finding

- প্রথমে price-decrease approval এবং নিজের certificate restore-এর ওপরের policy অনুমোদন নিশ্চিত করুন।
- অনুমোদিত policy database function-এ enforce করুন; client-only hide/disable যথেষ্ট নয়। RLS/GRANT, actor-versus-approver checks ও audit log যাচাই করুন।
- বর্তমান Admin Certificate Management page-এই পরিবর্তনগুলো পরীক্ষা করুন; দ্বিতীয় page বা নতুন ক্ষমতা যোগ করবেন না।
- আলাদা test-এ সাধারণ ব্যবহারকারী, অননুমোদিত Admin, অনুরোধকারী-নিজে অনুমোদনের চেষ্টা, অন্য Admin-এর অনুমোদন, self-restore, অন্যের certificate restore এবং public verification ফল পরীক্ষা করুন।
- fresh security scan-এ ওই দুই finding বাস্তবে না সরলে থামুন; finding dismiss, scanner বন্ধ বা ভুলভাবে fixed mark করবেন না।

### ধাপ ৩ — AI Chat, error handling ও History/Memory

- 429-এর আসল ধরন আলাদা করুন: rate limit, quota শেষ, credential error, policy denial ও অনিশ্চিত network failure।
- একই OpenAI quota ঘোরানো key দিয়ে এড়ানোর চেষ্টা করবেন না; `rate_limited`-এ automatic retry/rotation নয়। কেবল ইতিমধ্যে অনুমোদিত provider বা contract-সম্মত credential/quota fallback ব্যবহার করা যাবে; নতুন provider নীরবে যোগ করা হবে না।
- real response stream সম্পূর্ণ হওয়া, empty/partial failure, loading state, duplicate submit, draft পুনরুদ্ধার, এবং failure-এ যথাযথ credit refund—এসব পরীক্ষা করুন। “বাস্তব AI উত্তর” না এলে সফল উত্তর হিসেবে দেখাবেন না।
- Completed assistant answer-এ Copy/Share সহজে ব্যবহারযোগ্য করুন; browser-এ Share না থাকলে Copy fallback দিন। `MessageActions` ও `AIMessageRenderer`-এর বিদ্যমান কাজ পুনর্ব্যবহার করুন।
- Chat History/Live Memory-তে owner-only read, Temporary/Incognito mode-এ recall বন্ধ, user-approved memory এবং untrusted prior message filtering বজায় রেখে কেবল ঘাটতি পূরণ করুন।
- Bengali, English, শিক্ষামূলক প্রশ্ন, code, follow-up ও history-readback পরীক্ষা করুন। Provider capacity 429-এ থাকলে real inference একবারও জোর করে চালাবেন না; unit/UI test আর live test আলাদা করে রিপোর্ট করুন।

### ধাপ ৪ — Voice Assistant ও audio-reactive Orb

- পাঁচটি নির্ধারিত persona, তাদের স্বতন্ত্র tone/voice mapping এবং বর্তমান artwork অক্ষত রাখুন; প্রতিটি voice sample user-initiated test-এ শুনুন।
- Persona নির্বাচন আর Voice ON আলাদা রাখুন। মাইক্রোফোন কেবল ব্যবহারকারীর স্পষ্ট Voice ON/tap ও browser permission-এর পর চালু হবে; OFF/close/unmount-এ track, animation frame ও `AudioContext` বন্ধ হবে। নির্বাচন নিজে থেকে কথা বলবে না।
- বিদ্যমান real microphone RMS এবং TTS audio analyser-কে orb state-এর সঙ্গে যুক্ত রাখুন; idle/thinking/paused/error-এ শালীন motion, listening/speaking-এ শুধু আসল audio level ব্যবহার করুন। Reduced Motion সম্মান করুন।
- Light/Dark theme-এ কালো ring-এর প্রকৃত উৎস asset নাকি style নির্ধারণ করে কেবল সেটি সরান; artwork বদলাবেন না, নতুন border/shadow দেবেন না।
- Low-end/mobile performance, state transitions, microphone denial, playback interruption, cleanup এবং desktop/mobile screenshots পরীক্ষা করুন। বাস্তব মাইক/স্পিকারের চূড়ান্ত পরীক্ষা physical device-এ আলাদা করে করতে হবে।

### ধাপ ৫ — বাস্তব learning ও পরীক্ষা, AI inference ছাড়া

- প্রকাশিত ও যাচাইকৃত প্রশ্নপত্রের source না থাকায় board/year-সহ “আসল” প্রশ্ন বানিয়ে দেখাবেন না। Admin-approved source file না পাওয়া পর্যন্ত authentic-paper readback বন্ধ থাকবে; verified question bank-এ source, board, year, publication status ও answer-key provenance সংরক্ষণ করুন।
- AI rate-limit এড়াতে নয়, AI inference ছাড়াই চালানো যায় এমন server-verified exam flow বানান: যাচাইকৃত question bank থেকে paper তৈরি, server-side grading, answer key client-এ না পাঠানো, এবং owner-scoped progress।
- প্রত্যেক অনুমোদিত Master Skill-এর স্বাধীন paper/test bank ও scoring configuration তৈরি হবে; কোনো প্রশ্নকে past-paper বলে দাবি করতে হলে তার source যাচাই করতে হবে।
- Education ও Skills-এর ১০০+১০০ track আলাদা থাকবে। কাজের প্রাথমিক নিয়ম হিসেবে published lesson completion **এবং** সংশ্লিষ্ট test pass—দুটিই server record-এ যাচাই হবে; duplicate claim বা client-edited score গণনা হবে না।
- বিদ্যমান vocabulary/Grammar content গণনা করে কেবল অনুপস্থিত verified item যোগ করুন; duplicate নয়। Grammar Rules screen-এ header-এর নিচে অতিরিক্ত button না রেখে “English 2nd Paper · All Rules · Step by Step” বিন্যাস পরীক্ষা করুন।

### ধাপ ৬ — Account verification ও final checks

- Super Admin email verification কেবল owner-accessible বাস্তব inbox/account দিয়ে পরীক্ষা করা যাবে। Inbox বা অনুমোদিত test account না থাকলে account creation/sign-in verification pending থাকবে।
- Email verification ব্যর্থ হলে certificate verification বন্ধ করা যাবে না; mail/auth error ঠিক করুন এবং verification security চালু রাখুন।
- দুই theme, mobile/desktop, database permissions, owner isolation, real content source, stream/error paths এবং regression tests পুনরায় চালান।
- শেষ প্রতিবেদনে প্রতিটি অংশকে **পাস**, **ব্যর্থ**, বা **বাইরের নির্ভরতা বাকি** হিসেবে আলাদা করুন; বাস্তব AI, inbox, board-paper বা physical audio পরীক্ষা না হলে সেগুলো পাস বলে লিখবেন না।

## অনুমোদনের আগে স্পষ্ট সীমা

- এই পরিকল্পনা একা কোনো price, certificate, auth, key, credit, database বা content পরিবর্তন অনুমোদন করে না।
- 429 key rotation দিয়ে এড়ানো, secrets দেখানো, fake AI/board answers, certificate validation নিষ্ক্রিয় করা, বা নিজের inbox-এ অননুমোদিতভাবে account তৈরি করা হবে না।
- Certificate self-restore policy-তে আপনার আগের অনুমতির সঙ্গে security finding-এর সংঘাত আছে; implementation শুরু করার আগে এই policy-র অনুমোদন দরকার।
