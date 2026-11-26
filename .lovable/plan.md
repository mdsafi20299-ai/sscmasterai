কাজের scope অনেক বড় — তাই আমি ৪টা phase-এ ভাগ করে করবো। প্রতি phase শেষে preview দেখে পরের phase শুরু করবো।

## Phase 1 — Feature Logos (এই turn-এ)
নতুন Flat 3D গোল gradient লোগো বানাবো (transparent PNG):
1. Model Test (📝 পরীক্ষা প্যাড)
2. Question Bank (📚 প্রশ্ন স্ট্যাক)
3. Daily Quiz (🧠 কুইজ বাল্ব)
4. Performance (📊 চার্ট/গ্রাফ)
5. Freelancing (💼 ল্যাপটপ + ডলার)
6. Graphics Design (🎨 প্যালেট/পেন)
7. Continue Learning (📖 বুকমার্ক বই)
8. Board Questions (🏛️ বোর্ড সিল)
9. Revision (🔄 রিভিশন আইকন)
10. Video Class (🎥 প্লে বাটন)
11. Study Planner (📅 ক্যালেন্ডার + AI)
12. Leaderboard (🏆 ট্রফি)
13. Premium (👑 ক্রাউন)
14. AI Tutor (🤖 রোবট হেড)

ফাইল: `src/assets/features/*.png`, একটা `featureIcons.ts` index।

## Phase 2 — Home Page সম্পূর্ণ Rebuild
আপনার দেওয়া structure অনুযায়ী section-by-section:
- Top Header (Logo + SSC MASTER AI + Notification + Profile)
- Smart Search Bar
- Welcome + Daily Goal + Exam Countdown
- AI Assistant বড় কার্ড (Ask/Scan/Voice/Quick Solve)
- Feature Grid: Model Test, Question Bank, Daily Quiz, Performance, Freelancing, Graphics — সবগুলো ছোট ঘর হিসেবে (নতুন লোগো সহ)
- Continue Learning
- Board Questions, Revision, Video & PDF, Study Planner, Leaderboard, Premium banner

Graphics/Freelancing-এর বড় hero সরিয়ে ছোট grid টাইলে আনবো।

## Phase 3 — Page wiring
- /model-test, /daily-quiz, /performance, /freelancing, /graphics, /board-questions, /revision, /planner, /leaderboard route stubs (basic UI, পরে detail expand করবো)
- Bottom Nav update: Home / AI Tutor / Questions / Exams / Profile

## Phase 4 — AI Update
- supabase/functions/chat — system prompt আরও SSC-specific করা, বাংলা explanation default
- Voice + Scan flows refine
- Admin AI auto-reply tighten

## এই turn (Phase 1 শুরু)
শুধু ১৪টা feature লোগো generate করে index file বানাবো — Home rebuild পরের turn-এ।

Confirm করলে শুরু করি? নাকি Phase 2-ও একই turn-এ চান?