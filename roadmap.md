# বর্তমান Roadmap

## সম্পন্ন ও যাচাইকৃত
- [x] ২৪০টি বই প্রকাশিত; অ্যাপের bundle-এ ২৩৮টি সরকারি উৎসের রেকর্ড আছে। Cloud-এর বইয়ের সারিতে ১৩৮টি সরাসরি PDF/read URL এবং ১০১টি verification timestamp আছে।
- [x] ২১টি বইয়ের ২৪৯টি যাচাইকৃত অধ্যায় ও ২৬টি topic প্রকাশিত; বইয়ের পূর্ণ পাঠ কপি না করে কেবল যাচাইকৃত সূচি ও আলাদা AI নোট দিয়ে SSC Master AI PDF তৈরি হয়।
- [x] সুপার অ্যাডমিনের বই/অধ্যায় যোগ, সম্পাদনা, যাচাই ও reversible removal সুরক্ষিত পদ্ধতিতে; bulk import খসড়া হিসেবেই থাকে।
- [x] নতুন Voice call-এ নির্বাচিত persona-র পরিচিতি শোনায়, তারপর মাইক শোনে; minimized call ফের খুললে পরিচিতি পুনরাবৃত্তি হয় না। কণ্ঠের উত্তরনীতি সরাসরি প্রশ্নের উত্তর দিতে বলে।
- [x] Voice/chat function প্রকাশিত; preview-তে simulated speech ও microphone flow পাস; ১২৪টি test file-এর ৪৮৫টি পরীক্ষা পাস; সর্বশেষ build OK।
- [x] রিপোর্ট করা TypeScript ত্রুটি এই checkout-এ নেই: `src/routes/__root.tsx` নেই, `src/lib/utils.ts` ছয় লাইনের।

## বাকি কাজ
- [ ] বাকি ২১৯টি বইয়ের সরকারি সূচি ও গভীর topic যাচাই করে যোগ করা; শুধু খোলা যায় এমন সরকারি PDF-এর পৃষ্ঠা দেখে, কোনো অধ্যায় অনুমান না করে।
- [ ] আসল অনুমতিপ্রাপ্ত PDF Admin library-তে যোগ ও end-to-end পড়ে দেখা। বর্তমান Admin-uploaded PDF তালিকায় ০টি নথি; ব্যবহারকারীর আসল PDF আপলোডের অপেক্ষা। কপিরাইট/পুনঃপ্রকাশের অধিকার ছাড়া বই rehost নয়।
- [ ] আসল AI model-এ একটি নমুনা প্রশ্নের উত্তর যাচাই—একটি request project AI ব্যবহার করতে পারে, তাই ব্যবহারকারীর অনুমতি অপেক্ষমাণ।
- [ ] বাস্তব ফোনে microphone, speaker, heartbeat ও voice interruption পরীক্ষা; browser-এ কেবল simulated device ব্যবহার করা হয়েছে।
- [ ] সরকারি উৎস যাচাইয়ের পরে Madrasa-নির্দিষ্ট curriculum animation সম্পূর্ণ করা।
- [ ] Published UI ও বাইরের MCP client সংযোগ আলাদাভাবে যাচাই করা।