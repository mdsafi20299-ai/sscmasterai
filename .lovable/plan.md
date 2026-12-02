# SSC Master AI — prompt-46

## লক্ষ্য
প্রথমে বর্তমান ত্রুটি ও বিদ্যমান ফিচার মিলিয়ে, পুরোনো student data ও privacy rules অক্ষত রেখে prompt-46-এর media, voice, ranking ও Skill Center কাজ শেষ করা। `src/lib/utils.ts`-এ বর্তমানে ৬টি লাইন; অনুপস্থিত ৮ নম্বর লাইনের জন্য কৃত্রিম পরিবর্তন করা হবে না।

## কাজ
1. Home/মেনুতে duplicate Song & Media entry সরিয়ে Music screen-এর নাম ও প্রথম “Internet Famous Viral All Songs” অংশ ঠিক করা; artist নাম ও song rows স্পষ্ট করা, কিন্তু কেবল যাচাইকৃত official playable sources রাখা।
2. SSC Reels-এর profile-first entry, Name/User Name/Batch দিয়ে ID তৈরি, feed navigation ও Profile shortcut অবস্থান যাচাই/সমন্বয় করা; private media, block/report ও owner-scoped inbox অক্ষত রাখা।
3. Ask Bar-এ (+), Model, input, microphone ও send দৃশ্যমান রাখা; অন্য tools (+)-এ রাখা এবং Ask Bar-এর RGB glow বন্ধ করা। Registration থেকে “নিজের সম্পর্কে (ঐচ্ছিক)” ঘর সরানো।
4. Bubble AI-তে ব্যবহারকারী বন্ধ না করা পর্যন্ত continuous microphone session ও উত্তরের voice playback করা; male/female ও language settings-এর বিদ্যমান provider ব্যবহার করা। Screen Share-এ স্পষ্ট browser permission নিয়ে দৃশ্যের একটি frame AI-কে পাঠানো; unsupported browser বা permission denial স্পষ্টভাবে দেখানো।
5. Student Ranking-কে compact name plates ও “My Ranking” সারাংশে সাজানো। বিদ্যমান verified XP-ই ব্যবহার করা; batch/period filters, real identity fields ও previous rank কেবল database-এ থাকলে দেখানো, অপর্যাপ্ত data-তে “available participants” বলা।
6. দেওয়া AI/Technology, Digital Marketing, Creative/Media, Business ও Professional তালিকা shared Skill registry-তে যোগ করা; প্রতিটি Skill-এ Learn, AI Practice, Self Practice ও Workspace-এর আলাদা কাজ এবং ব্যক্তিগত progress রাখা। Existing Graphics/Video tools অক্ষত রেখে browser-safe Coding/Marketing workspace যোগ করা।
7. Published Skill/course/lesson/task/workspace ও ranking-rule content database-backed এবং Super Admin-managed করা; owner progress private রাখা, Admin পরিবর্তনে server-side role check/audit রাখা, এবং completion-যাচাই ছাড়া certificate বা rank না দেওয়া।
8. Focused rules tests, project checks, signed-in learner flow এবং mobile/desktop preview যাচাই করে roadmap আপডেট করা।

## কারিগরি সিদ্ধান্ত
- বিদ্যমান Skill registry-কে shared contract হিসেবে রাখব; প্রকাশিত database content তার Admin-managed data source হবে, আর private progress/projects বর্তমান owner-scoped storage-এই থাকবে।
- Ranking-এর source হবে server-verified XP events; AI practice score, client input, hardcoded user বা অনুমানভিত্তিক national rank যোগ হবে না।
- Voice-এর জন্য বিদ্যমান AI/TTS provider এবং browser speech API ব্যবহার হবে; browser-এর অনুমতি/ভয়েস-সমর্থন ছাড়া native Gemini/ChatGPT live audio বা সব ডিভাইসে নির্দিষ্ট কণ্ঠের নিশ্চয়তা দেওয়া হবে না। Screen Share একবারে অনুমোদিত frame বিশ্লেষণ করবে, নীরবে বা অবিরাম capture নয়।
- নতুন public tables/functions লাগলে Lovable Cloud migration, explicit grants/RLS এবং Super Admin যাচাই ব্যবহার করব; existing records মুছব না।

## যাচাই ও সীমা
- Registration, category/menu links, Reels ID setup, learning progress, workspace save/reopen, real ranking filters এবং official song playback end-to-end পরীক্ষা।
- Browser screen capture ও voice-কে অনুমতি-সমর্থিত অবস্থায় পরীক্ষা; Admin UI-এর role-gated flow কেবল confirmed Super Admin account থাকলে সরাসরি পরীক্ষা করা সম্ভব।