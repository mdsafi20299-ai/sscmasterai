# SSC Master AI — System Recovery ও Upgrade Plan

## লক্ষ্য
আপলোড করা prompt-এর সব কাজকে ধাপে ভাগ করে বিদ্যমান SSC Master AI, ব্যবহারকারীর তথ্য, চার্জের নিয়ম, নিরাপত্তা ও যাচাই করা কনটেন্ট অক্ষত রেখে সম্পন্ন করা। একই feature বা memory store আবার তৈরি করা হবে না।

## ধাপসমূহ

1. **AI API ও Chat নির্ভরযোগ্যতা** — বিদ্যমান OpenAI সংযোগ, model, timeout, stream, error এবং request deduplication যাচাই; Connected/Healthy অবস্থা শুধু সফল বাস্তব পরীক্ষা হলে দেখানো। অন্য provider কেবল আগে থেকে সত্যিকারে configured থাকলে ব্যবহার; নতুন secret বা connector দরকার হলে আগে সেটআপ চাইতে হবে। 429/rate-limit বা অনিশ্চিত ব্যর্থতায় key ঘোরানো বা স্বয়ংক্রিয় replay নয়।
2. **Chat History, Memory ও Voice** — বর্তমান owner-scoped history, memory controls, privacy mode ও voice thread পুনর্ব্যবহার; recall, deletion এবং user isolation-এর অনুপস্থিত অংশ পরীক্ষা করে পূরণ। গোপন recording নয়।
3. **SSC Reels** — 9:16 viewing, smooth feed এবং প্রকৃত published Reels শেষ হলে একই viewing cycle-এ পুনরাবৃত্তি না করে আবার শুরু; block, follow, privacy ও private media নিয়ম অক্ষুণ্ণ রাখা। কোনো fake post নয়।
4. **Certificate achievement** — পুরোনো record না মুছে দুই আলাদা 100-achievement track (Education/Skills), যাচাইকৃত ও duplicate-বিহীন completion, progress, final certificate ID/date/name/verification; accreditation দাবি নয়।
5. **Question Engine ও Test Paper** — MCQ/CQ/SQ/model/chapter practice, generation history ও near-duplicate checks; AI practice-কে historical board question হিসেবে না দেখানো। Subject/board/year navigation কেবল যাচাই করা curriculum ও প্রশ্ন থাকলে চালু।
6. **22 Skills ও Music** — বর্তমান Skills registry-এর সাথে 22 নাম মেলানো, existing IDs/progress রেখে অনুপস্থিত পথ পূরণ; Music-এ কেবল বৈধ official embeds, audio download/rehost নয়।
7. **Question Paper Summary** — শুধু প্রকাশিত বা যাচাই করা paper থেকে পুনরাবৃত্ত বিষয় ও উৎস-সহ সারাংশ; source না থাকলে স্পষ্টভাবে unavailable দেখানো, সাল/প্রশ্ন বানানো নয়।
8. **Admin Control Center ও Security** — বর্তমান Admin pages সম্প্রসারণ, প্রতিটি সংবেদনশীল কাজ server-verified Super Admin ও audit log-সহ; অনুমোদিত Admin session ছাড়া live Admin পরিবর্তন পরীক্ষা নয়।
9. **Final verification** — API/Chat, owner-isolation, duplicate billing/request, published content, Reels visibility, certificates, responsive mobile/desktop এবং নির্বাচিত security findings-এর targeted tests; যা বাস্তবে সফলভাবে পরীক্ষা হয়নি তা অসম্পূর্ণ হিসেবে জানানো।

## এই turn-এ যাচাইকৃত অবস্থা
- `src/lib/utils.ts` ছয় লাইনের; দেখানো line 8/type mismatch বর্তমান কোডে নেই।
- একবারের বাস্তব AI Chat ও Prompt Generator অনুরোধ OpenAI `rate_limited`-এ ব্যর্থ হয়েছে। তাই কোনো live table answer তৈরি হয়নি।
- Prompt Generator-এ rate-limit বার্তা স্পষ্ট করা হয়েছে এবং duplicate auto-request একবারে সীমিত করা হয়েছে।
- কোনো উত্তর না-পাওয়া Chat request-এর জন্য server-side idempotent refund যোগ ও deploy করা হয়েছে; post-deploy একটি live 429 পরীক্ষা database-এ refunded হিসেবে পড়ে নিশ্চিত হয়েছে।
- কেবল UI যাচাইয়ের local test response-এ দুই screen-এর Markdown table, Prompt Card, Copy ও Share fallback দেখা হয়েছে; এটিকে live AI test বলা হচ্ছে না।

## কারিগরি সীমা
- বর্তমান React app ও authenticated chat function বজায় থাকবে; একই user data-র জন্য নতুন parallel history/memory store তৈরি হবে না।
- সফল chat-এর বর্তমান দাম/সীমা, Premium access, owner-scoped policies ও request deduplication অক্ষুণ্ণ থাকবে; কোনো উত্তর না-পাওয়া chat-এর charge একবারই ফেরত হবে, voice-session charge নয়।
- API failover শুধু স্বতন্ত্র, সত্যিকারের configured provider-এ; একই OpenAI quota-র key ঘুরিয়ে limit এড়ানো হবে না।
- যাচাইকৃত প্রশ্ন/পেপার, বাস্তব API capacity, confirmed Super Admin account বা আসল ডিভাইস না থাকলে সংশ্লিষ্ট end-to-end পরীক্ষা pending থাকবে।