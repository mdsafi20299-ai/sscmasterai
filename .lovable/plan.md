# SSC Master AI — Personal Memory and App Intelligence Upgrade

## লক্ষ্য
সংযুক্ত নির্দেশনার নিরাপদ, বাস্তবায়নযোগ্য অংশগুলো বর্তমান অ্যাপের বিদ্যমান account, chat, skill, music ও Reels ব্যবস্থার ওপর তৈরি করা। রিপোর্ট করা `src/lib/utils.ts`-এর line 8 বর্তমান ফাইলে নেই; তাই সেই নির্দিষ্ট TypeScript ত্রুটি এই checkout-এ পুনরুৎপাদনযোগ্য নয়।

## কাজের ধাপ
1. **Memory ও history:** বিদ্যমান owner-scoped profile/chat history পুনর্ব্যবহার; শুধু ব্যবহারকারী স্পষ্টভাবে চাইলে memory সংরক্ষণ, দেখা, সম্পাদনা ও মুছতে পারা; আগের chat খোঁজার সময় সত্যিকারের status দেখানো। Temporary/Incognito chat memory বা history-তে যাবে না।
2. **Update request:** Chat-এ সম্পাদনাযোগ্য প্রস্তাবের panel, submission, review ও audit history যোগ করা। নিজের account-এর অনুমোদিত profile/preferences পরিবর্তনই সরাসরি apply হবে; অ্যাপ-জুড়ে পরিবর্তনে Super Admin অনুমোদন লাগবে। AI-তৈরি arbitrary code চালানো বা সরাসরি অ্যাপের source বদলানো হবে না।
3. **Credits:** Free chat message-এ 5 credits এবং একটি Voice Assistant session-এ 10 credits একবার—একই session-এর পরের turn-এ আর নয়। Server-side idempotency, session lifecycle, insufficient-credit response ও Super Admin settings বজায় থাকবে; বিদ্যমান Premium ছাড় ও দৈনিক 10-message সীমা অক্ষত থাকবে।
4. **Creator ও Vibe Coding:** কেবল ব্যবহারকারীর দেওয়া Safi Shekh তথ্য সরাসরি প্রশ্নে প্রকাশ; কোনো অতিরিক্ত পরিচয় বা achievement নয়। Shared Skill registry-তে 10-level Bangla curriculum এবং বিদ্যমান owner-scoped progress/project save ব্যবহার করে “Create Yourself” workspace যোগ করা হবে; code স্বয়ংক্রিয়ভাবে চালানো হবে না।
5. **Home পরিচিতি:** একই logo পুনর্ব্যবহৃত Home tile-গুলোকে আলাদা custom SVG চিহ্নে বদলানো; অন্য tile, নাম, অবস্থান বা navigation redesign নয়।
6. **Song ও Reels:** কেবল যাচাইযোগ্য official music link ব্যবহার। YouTube-এর video-কে লুকিয়ে audio-only player বানানো হবে না; official embed দৃশ্যমান থাকবে। 150টি verified track পাওয়া না গেলে অনিরীক্ষিত link বানানো হবে না। Reels-এর photo post ব্যবহারকারীর দেওয়া ছবি ও official track attribution নিতে পারবে; ছবি ছাড়া কোনো বাস্তব post তৈরি হবে না।

## নিরাপত্তা ও সীমা
- Password, auth token, API key বা অন্যের account data কখনো AI memory-তে যাবে না। Email/phone/account ID শুধু প্রয়োজনীয় account boundary-তে থাকবে, model prompt-এ নয়।
- User data owner-scoped; global settings ও billing শুধু server-verified Super Admin বদলাতে পারবেন।
- Public Reels post কেবল সরবরাহ করা ছবির সঙ্গে তৈরি হবে; কোনো post স্বয়ংক্রিয়ভাবে প্রকাশের আগে final preview থাকবে।

## কারিগরি দিক
- Chat retrieval-এর জন্য বর্তমান `chat_threads`/`chat_messages` এবং profile preferences ব্যবহার; voice-session billing ও update requests-এর জন্য প্রয়োজনমতো additive database changes, explicit grants/RLS এবং audited server procedures।
- Chat ও parallel-chat Edge Functions একই server-side rates/session validation ব্যবহার করবে; Admin-এর বিদ্যমান AI settings screen-এ 5/10 defaults ও billing controls থাকবে।
- Vibe Coding shared Skill registry/learning/project paths-এ থাকবে, যাতে progress account-scoped থাকে।

## যাচাই
- 5-credit message, 10-credit voice session, duplicate request, failed start, privacy modes, memory owner isolation, update permissions, 10-level curriculum ও unique Home icons-এর focused tests।
- প্রিভিউ build status, focused test run এবং phone/desktop UI flow যাচাই। বাস্তব microphone audio এবং Super Admin-এর live price save কেবল উপযুক্ত device/authorized account থাকলে নিশ্চিত করা হবে; ছবিভিত্তিক Reels post-এর জন্য ব্যবহারকারীর upload অপেক্ষা করবে।