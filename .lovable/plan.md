# SSC Master AI Skill and Admin Completion Plan

## লক্ষ্য
বর্তমান ১৫০+ Skill-এর Learn/Create অভিজ্ঞতাকে বাস্তব ও Skill-উপযোগী করা, Admin প্রবেশপথ যাচাই করা, এবং আপলোডে থাকা আগে থেকেই বানানো অংশগুলো পরীক্ষা করা। রিপোর্ট করা `src/lib/utils.ts(8,7)` ত্রুটি বর্তমান ফাইলে নেই; পুরো TypeScript যাচাই পাস করেছে।

## কাজ
1. **পূর্ণ Skill তালিকা:** Home, Skill Topics, Future Skills Hub ও Feature Universe থেকে প্রতিটি Skill মিলিয়ে বর্তমান Registry-র পূর্ণ inventory তৈরি; duplicate ও route coverage যাচাই।
2. **Skill-নির্দিষ্ট Learn:** একই পাঠ বারবার ব্যবহারের বদলে প্রতিটি Skill-এর উদ্দেশ্য অনুযায়ী Beginner, Intermediate ও Advanced পাঠ, উদাহরণ, অনুশীলন, কুইজ ও পরবর্তী ধাপ সাজানো; progress/history সংরক্ষণ আগের owner-only নিয়মে রাখা।
3. **Skill-নির্দিষ্ট Create:** বর্তমান workspace archetype-গুলো উন্নত করে প্রতিটি Skill-এর উপযোগী tool, editor/preview, save/export এবং project controls যুক্ত করা। Browser-এ নিরাপদে সম্ভব নয় এমন code execution, real-money trading বা অপ্রাপ্য বাইরের integration-কে চালু বলে দেখানো হবে না।
4. **Admin sign-in:** `/admin` sign-in থেকে role যাচাই পর্যন্ত বর্তমান প্রবাহ পরীক্ষা; প্রমাণিত ত্রুটি থাকলে ঠিক করা। Super Admin অনুমতি শুধু server-verified role থেকে আসবে; client state বা অনিশ্চিত account-এ role দেওয়া হবে না।
5. **১৬তম Admin বিভাগ:** বর্তমান ১৫টির সঙ্গে Coin Operations যোগ করে বিদ্যমান নিরাপদ coin-sending screen-এ নেওয়া; ব্যক্তিগত Reels ফাইলের গোপনীয়তা অক্ষুণ্ণ রাখা।
6. **আগের অনুরোধ যাচাই:** Aurora login loading, Reels upload/mind map/playlist, coin balance/notifications ও Admin coin flow—যা ইতিমধ্যে আছে তা পুনরায় নকল না করে কাজ করছে কি না পরীক্ষা।
7. **যাচাই ও রিপোর্ট:** Registry ও business-rule tests, typecheck, প্রধান Learn/Create/Admin প্রবাহ এবং phone/desktop layout পরীক্ষা; মোট Skill, সম্পূর্ণ/অসম্পূর্ণ অংশ ও বাস্তব blocker-এর রিপোর্ট।

## নিরাপত্তা ও সংরক্ষণ
- ব্যবহারকারীর lesson progress ও project-এ existing owner-only access বজায় থাকবে।
- Admin data/action-এ server-side Super Admin authorization থাকবে; settled payments, coin transfers, permissions ও settings অপরিবর্তিত থাকবে।
- Skill-শেখার palette হবে সাদা, sky blue, deep blue ও cyan।
