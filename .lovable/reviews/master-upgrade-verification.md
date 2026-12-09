# মাস্টার আপগ্রেড: বাস্তব যাচাই

- Useful: ২,০০০; Advanced: ৫,০০০। Duplicate নেই, সব অর্থে বাংলা আছে; প্রচলন অনুযায়ী সাজানো। মূল অভিধান GPL-2.0, JSON conversion MIT; আলাদা editable JSON ও উৎস/লাইসেন্স রাখা হয়েছে। সাধারণ function-word-এর কিছু ভুল অর্থ সংশোধিত। প্রতিটি অনুবাদের পূর্ণ সম্পাদকীয় যাচাই দাবি নয়; Advanced-কে certified IELTS তালিকা বলা হয়নি।
- Grammar: ৩৪টি পাঠ, ৫টি বিভাগ, সঠিক Go রূপ, উত্তর মিলিয়ে অনুশীলন। Home-এর একই Rules পাতা ফোন ও ডেস্কটপে খুলেছে।
- কণ্ঠের crash পুনরুৎপাদিত: source-tag-এর hyphen Three-এর property lookup-এ ঢুকছিল। DOM tag ছাড়া scene primitive দিয়ে সংশোধিত। canvas দেখা গেছে, ৩ সেকেন্ড ব্যবধানে pixel difference আছে, runtime error নেই। পরিচয় শুনতে checkbox-এর স্পষ্ট সম্মতি লাগে; শুধু খোলা বা নীরব Select-এ speech নেই।
- শব্দ audio: device-first, English → বাংলা, stop/cancel, fallback/error পরীক্ষিত; বাস্তব স্পিকার/মাইক্রোফোন শোনা হয়নি।
- Social: দুই disposable identity-তে public=200, nonfollower=404, follower=200, blocked=404; owner=200। দর্শকের owner-profile edit শূন্য row; blocked feed/profile শূন্য row। দর্শকের direct storage signing প্রত্যাখ্যাত। actual photo browser-এ লোড হয়েছে, blocked অবস্থায় পুরো Reels পাতা খুলে ছবি নেই। hidden post প্রত্যাখ্যাত; test records ও files পরিষ্কার। আগে ডাউনলোড হওয়া bytes প্রত্যাহার অসম্ভব; পুরোনো লিংক সর্বোচ্চ আগের পাঁচ মিনিট পর্যন্ত থাকতে পারে।
- Crafted image request: ৮০,০০০ spaces-সহ পরীক্ষা পাস; quadratic regex বাদ।
- ১৪ ফাইল/৬৩ test এবং আরও ৬ ফাইল/২৬ regression test পাস (কিছু overlap আছে)। মোবাইল ৩৮৪×৬৩৬ ও ডেস্কটপ ১৪৪০×১০০০-এ পাঠ ও অনুশীলন verified, page horizontal overflow নেই।
- সর্বশেষ build OK। Hook-এর reported injected বাক্য source-এ নেই; mobile regression পাস।
- নিরাপত্তা: দুই নতুন finding সত্যিকার fix-এর পরে fixed; Admin-এর নিজের দাম/নিজের certificate-এর দুই warning এখনও active, প্রশ্নের উত্তর দরকার। নতুন signup confirmation-email delivery এবং বাস্তব Super Admin readback পরীক্ষা হয়নি।
- পুরোনো AI formatting ও Skill registry/workspace logic-এর regression পাস; live paid inference এবং সব ১৮টি workspace-এর পূর্ণ ব্যবহারকারী-পরীক্ষা দাবি নয়। Rate-limit bypass করা হয়নি, কোনো provider limit বা credit rule বদলানো হয়নি।
