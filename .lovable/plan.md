# SSC Master AI — Natural AI and Adaptive Platform

## লক্ষ্য
বর্তমান account, AI models, credits, payment, Skill data ও নিরাপত্তা বজায় রেখে uploaded brief অনুযায়ী natural AI responses, cross-device chat history, device-specific layouts এবং Profile feature hub তৈরি করা। পাশাপাশি Theme Studio, Word Mining, real 3D learning, authorized music এবং Android APK preparation যোগ করা।

## কাজের ধাপ
1. **AI উত্তর ও পড়ার অভিজ্ঞতা:** server-side system prompts এবং model personas থেকে বাধ্যতামূলক ৩–৬/৪–৮ লাইনের সীমা, সব উত্তরে তিনটি follow-up ও prompt-template নির্দেশ সরানো। স্বাভাবিক উত্তরকে অযথা ছোট বা দীর্ঘ না করে প্রশ্নের ধরন অনুযায়ী লেখা; math, coding ও structured Skill Practice-এর নিজস্ব format রাখা। সব conversational response একই Markdown renderer-এ দেখানো; বাংলা/ইংরেজি font, paragraph spacing, heading, table, code, math, link ও streaming পরীক্ষা করা।
2. **Cross-device chat:** বর্তমান chat history browser-local; নতুন ও legacy conversation একই signed-in account-এর database-এ sync হবে। thread-এর নিজস্ব `/chat/:threadId` address, list/search/pin/archive/delete, reload restoration এবং local history নিরাপদে প্রথমবার sync করার পথ থাকবে। সব read/write owner-scoped হবে; AI model IDs, API, streaming এবং credit enforcement অপরিবর্তিত থাকবে।
3. **Mobile / Tablet / Desktop:** `AppLayout`-এ এক responsive shell তৈরি—mobile-এ drawer ও bottom navigation, tablet-এ compact/collapsible navigation, desktop-এ persistent sidebar ও wide workspace। একই route ও data ব্যবহার করে Home, Chat, Profile, Skills, Ranking, Coin এবং Video Studio-র মূল ব্যবহার পরীক্ষা করা হবে।
4. **Profile hub ও Home banner:** Nameplate-এর পর Master Coin, All-in-One AI, All Chat, Premium—এই ক্রমে cards; এরপর searchable, expandable feature directory। বিদ্যমান feature-গুলো তাদের প্রকৃত page-এ যাবে; অনুপস্থিত feature-কে কার্যকর বলে দেখানো হবে না। Home banner-কে বর্তমান square থেকে responsive, কম-উচ্চতার wide layout-এ নেওয়া হবে।
5. **UI Change Studio:** uploaded sheets-কে individual selectable gradient/color themes হিসেবে পুনর্গঠন; category, preview, Header/Footer/Screen আলাদা apply, Apply All, undo/reset এবং saved custom theme থাকবে। ব্যবহারকারীর পছন্দ existing private profile preferences-এ সংরক্ষণ হবে; Super Admin theme management protected থাকবে।
6. **Word Mining:** Basic ও Pro vocabulary, pronunciation/meaning/examples, search/filter, saved lists, practice/scoring/history এবং per-user progress-সহ dedicated Education page. AI modes existing chat endpoint ও daily credits ব্যবহার করবে. Grammar V1–V6-এ owner-এর সংজ্ঞা না পাওয়া পর্যন্ত কোনো form বানিয়ে দেখানো হবে না।
7. **Interactive 3D learning:** Subject → Chapter → Topic navigation এবং lazily loaded Three.js scenes; rotation, zoom, pan, play/pause/restart, speed, explanation ও WebGL fallback থাকবে। শুধু বাস্তবে কাজ করা topic-ই selectable হবে; simplified visuals-কে বৈজ্ঞানিক পরীক্ষার ফল বলা হবে না।
8. **Music:** persistent web mini-player ও library কেবল অনুমোদিত official links-এর জন্য। SPA navigation-এ playback state বজায় থাকবে; browser/Android background playback-এ platform সীমা স্পষ্ট থাকবে। গান বা track URL ছাড়া কোনো copyrighted audio যোগ হবে না।
9. **Android preparation:** Capacitor project/config, Android platform setup, back-button/keyboard behavior ও build নির্দেশনা প্রস্তুত করা হবে। Android SDK/build environment ও signing key অনুপস্থিত থাকলে signed APK তৈরি বা verified বলে দাবি করা হবে না; signing secret chat-এ চাওয়া হবে না।

## যাচাই
- Chat prompt tests: forced short format/follow-up নেই; greeting, math, coding, Bengali, Markdown এবং structured outputs অক্ষত।
- Authenticated chat-এ actual streamed response; দুইটি আলাদা thread-এ message পাঠিয়ে reload-এর পর history restore.
- Mobile, tablet ও desktop widths-এ navigation, Chat, Profile, Home banner, Theme Studio, Word Mining ও 3D canvas; keyboard/overflow/overlap checks.
- Theme preference save/reload; vocabulary search, save, self-practice scoring/history; 3D controls/fallback.
- Authorized music URL না পাওয়া পর্যন্ত track playback test স্থগিত; Capacitor/APK status শুধু বাস্তব build ফল অনুযায়ী জানানো হবে।

## প্রযুক্তিগত দিক
- Chat history-র জন্য owner-scoped database tables, explicit grants/RLS এবং UUID database IDs; local browser history migration সফল write-এর পরেই সম্পন্ন হবে।
- Existing `SafeMarkdown`-এর safe URL, GFM, math ও syntax highlighting বজায় রেখে AI Elements chat primitives ব্যবহার করা হবে।
- Theme preferences `profiles.preferences`-এ থাকবে; role checks server-verified Super Admin-only থাকবে।
- `src/lib/utils.ts` বর্তমানে ছয় লাইনের `cn` helper; উল্লেখিত line 8 error এখানে নেই। নতুন যাচাইয়ে error না এলে helper পরিবর্তন করা হবে না।

## অপেক্ষমাণ তথ্য ও সীমা
- Tanvir Evan/অন্যান্য শিল্পীর official বা authorized song/playlist link.
- Grammar V1–V6-এর project-specific form definitions.
- Release-signed APK-এর জন্য signing locally করতে হবে; private signing key কখনো project/chat-এ রাখা হবে না।