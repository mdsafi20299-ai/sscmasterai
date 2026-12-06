# SSC Master AI — পূর্ণাঙ্গ Master Plan

## লক্ষ্য ও যাচাইকৃত ভিত্তি
prompt-35/42/43/45, Skills brief, screenshots, আগের plans ও roadmap মিলিয়ে বর্তমান app ধাপে ধাপে উন্নত করা—পুনর্নির্মাণ নয়। `utils.ts` ছয় লাইনের `cn()` helper; line 8 নেই। `use-mobile.tsx` React import করে। প্রদত্ত TS error source-এ নেই; পুনরুৎপাদন ছাড়া কৃত্রিম fix নয়।

ইতিমধ্যে আছে: Class 6–10 profiles, 101 verified 2026 NCTB books, class-scoped access, desktop/five-nav shell, Terms/Privacy, Community image download, private Image Store/Android saver, Reels header, server billing/privacy। Security fixes: PDF escaping, banner URL 5-minute expiry, chat/voice user-last-turn guard, draft/removed Reel likes private। Roadmap-এ 68 test files/260 tests pass ও build OK। Gallery/mic/TTS real device-verified নয়; chat 402 credits exhausted, previous TTS 429.

## সব ধাপে মানতে হবে
- Server-verified `user_roles`, grants/RLS, owner-scoped private data/media; client role/balance নয়; password/hash/private key প্রকাশ/log নয়।
- Saved Class-ই content নির্ধারণ করবে; Class 6–8 Board প্রশ্ন নিষিদ্ধ; historical content verified, AI practice আলাদা, কিছু বানানো নয়।
- Chat 5 credits/message, Voice 10/session—atomic/deduplicated; package/৳/Admin pricing অপরিবর্তিত। সাধারণ feature free; Super Vision-সহ Premium model active server-verified subscription-এ।
- Voice unsolicited নয়; Surovi/Prova/Mera/Jackson/Zero, Safi নয়। Copyright audio host/scrape নয়; official video থাকবে; fake Follow নয়।

## ধাপ 1 — Home, desktop ও navigation
- প্রথম screenshot অনুসারে desktop header/sidebar/banner/filter/grid ও পাঁচ destination: Home / Exam & Question / AI All Chat / Premium / Profile। Desktop 6, laptop 4/3, tablet 2–3 columns; mobile অক্ষত, no overflow/overlap/crop.
- Brief-এর 15 premium banner—AI Voice, Vibe Coding, Credits, AI Features, A–Z-সহ সব feature। দ্বিতীয় artwork Community-তে; “2,62,570+” যাচাইহীন claim নয়। Social/search metadata-তে approved absolute HTTPS URL চাই।
- Study timer ছোট করে Notification-এর নিচে; 30/60/120/180 ও সব option, start/stop/draggable bubble। Subject/Topic/Year/Board/Question/Revision filters Home থেকে Question page-এ বইয়ের ওপরে; verified content অনুযায়ী কাজ।

## ধাপ 2 — Education ও Learning Lab
- `Select Class`, `Roll Number` English; confirmed signup/login/readback। Class 6–10 বই/lesson/progress/questions/AI পৃথক।
- 101 বইয়ের source পেলে verified chapter/topic/question ও topic-specific 3D/animation; real scenes reuse, simplification label। Source না থাকলে অসম্পূর্ণ। Historical/AI practice আলাদা; Class 6–8 Board API/deep-link-এও বন্ধ; filters mobile/desktop-এ যাচাই।

## ধাপ 3 — Skills ecosystem: কোনো unique item বাদ নয়
- Existing shared registry (259 inventory, 54 published), Learn/Create, projects/progress preserve. Uploaded brief-এর 11 category ও 186 item—AI, Coding, Video/Content, Marketing/Business, Graphic/UI/UX, E-commerce, Game, Data/Technology, Freelance/Professional, Writing/Language, Future Technology—এবং দ্বিতীয় তালিকার সব 124 item reconcile; duplicate canonical ID/alias, unique skill বাদ নয়।
- চার featured A–Z: **Vibe Coding**—AI prompts, Lovable/Bolt/Replit/Cursor/VS Code, web languages/frameworks, sites/apps, auth/database/API/payment, debugging/PWA/APK/Git/deploy; **Video Editing**—mobile/desktop/CapCut, timeline/cuts/transitions/keyframes/speed/color/audio/captions, Reels/YouTube/AI/export/client; **Affiliate Marketing**—network/niche/product/audience, link/landing/SEO/content/social/email/analytics/disclosure/commission/scaling; **Online Marketing**—research/brand/social/SEO/ads/content/email/WhatsApp/influencer/affiliate/campaign/copy/leads/funnel/analytics/CRM/e-commerce/automation/AI। প্রত্যেকটির নিজস্ব workspace, practice, real project ও completion rules.
- “Explore Your Skills”: All/Popular/Trending/New/My/Continue/Completed/Future, search/category/progress, unique logo, Light/Dark, responsive layout। প্রতিটি skill: Learn with AI / AI Practice / Practice Yourself / Create Yourself; specific Beginner/Intermediate/Advanced (প্রয়োজনে Expert) lessons/examples/quizzes/projects/resources, Bangla+English Mentor, progress/history/assessment; configured শর্ত পূরণে তবেই certificate।
- Practice Studio: Easy/Medium/Hard/Professional, daily/real tasks, AI feedback/mistake/history. Idea Studio: AI/business/startup/content/app/site/marketing ideas, edit/save/goals, idea→project. Private skill-specific projects/workspaces/files/tasks/notes/resources, save/reopen/export/portfolio: editable graphics canvas; safe coding preview; browser-supported video timeline; marketing/affiliate planner; relevant Game/3D/Audio/Data/Freelance/Office tools—generic clone নয়।
- Future Skill Builder/“Create My Skill with AI”: name/category/description/level/goals/tools/modules/practice/project/workspace/resources/logo; preview/edit/approve, তারপর persist/auto-list। Student request review; Super Admin publish/edit/delete/audit; incomplete page draft। Sequence: inventory → shared progress → Graphics → safe Code → Web/App/UI/UX/Game/3D/Animation → Audio/Photo/Marketing/Data → Freelance/defensive Cybersecurity/Robotics → shared AI/Admin/security/accessibility/performance.

## ধাপ 4 — Chat, All Model, Image Store, Voice
- Image Store Chat three-line menu ও Image Create থেকে একই private collection; refresh/cross-device readback, retry-তে duplicate/charge নয়, Temporary/Incognito-তে explicit save। Android `Pictures/SSC Master AI`-তে permission deny/retry ও real Gallery readback; browser download Gallery নয়।
- “All Model”: policy-অনুমোদিত concurrent results/optional synthesis; single model হলে একটিই। Existing seven-model flow reuse; fake connection/latency নয়; Super Vision active subscription ছাড়া নয়।
- Persona image outline ছাড়া, floating screen/name intro explicit tap/test-এ; theme-matched screen, top color, audio-responsive smoke/orb, reduced-motion, mic/speaker cleanup ও shared transcript।

## ধাপ 5 — Reels & Community
- Long sequential feed; next Reel, নতুন না থাকলে পুরোনো replay; empty/error state। Reels/Friends/Inbox/Profile header ও five destinations overlap নয়।
- Likes/comments/share, post, inbox, profile, report/moderation/notifications persist; private media, short-lived URLs, visibility checks। Public post-এর আগে user image/recipient/approval লাগে। Follow কেবল real record/authorized API-তে।
- Owner choice ছাড়া signed-in Reels profile/follower/likes/avatar ও music album/singer visibility, বা device chat turns → server history বদল নয়; এতে Temporary/Incognito semantics প্রভাবিত হয়।

## ধাপ 6 — Song 🤫
- Keep player/logo; Popular → Bangla/Hindi/English/Korean/International → Trending/Romantic/Classical/Instrumental → A–Z; search, Admin reorder; লক্ষ্য 150 official verified tracks, Sad Fonk-এ verified source। SPA playback, video visible.
- Audio-only/background playback licensed provider সাপেক্ষ; scrape/host নয়। Android controls require APK/device.

## ধাপ 7 — Account, Admin, Premium, Security
- Confirm signup/login ও Terms/Privacy। Clarification ছাড়া Admin age 16 বনাম current 18+ (18+ বহাল), registration Date (জন্ম নাকি signup), ৳249 term, 100-character cap বনাম current limit, Staff roles, account deletion/retention বদল নয়।
- Confirmed allowlisted Super Admin দিয়ে dashboard/banner scheduling/analytics, catalog/progress, moderation, user security, payment/coin/audit end-to-end verify। 41 unavailable Chat actions audit; supported real actions only। Price-list info dismissed; other findings owner decision/change/formal dismissal ছাড়া close নয়।
- Licensed music, public Reel details, metadata URL ও domain বাহ্যিক dependencies।

## ধাপ 8 — Android ও সমাপ্তি যাচাই
- Capacitor Gallery/background audio/notifications/permission/back/keyboard needs Java + Android SDK/Studio, production build/signing, real phone। Gallery, mic/speaker/camera/capture/lifecycle ছাড়া verified নয়।
- প্রতি ধাপে rule/related tests, typecheck/build, authenticated readback, second-account privacy, phone/tablet/desktop, Light/Dark; roadmap Done/Partial/Blocked.

## অপেক্ষমাণ বিষয় ও Done criteria
NCTB sources; music/audio rights; Android SDK/signing/phone; AI credits/TTS; confirmed Super Admin. User choices: security visibility/chat storage, age/date/term/character limit, Staff/deletion, image URL, domain, public Reel details. সব unique skill entry, data, feature, privacy ও pricing preserve; shipped controls persist/access test pass; blockers placeholder দিয়ে complete নয়।
