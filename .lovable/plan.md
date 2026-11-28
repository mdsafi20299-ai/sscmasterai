# Skill Creation Ecosystem — Phase 2: Graphics Design Studio

## Phase 0 নিরীক্ষা

- তালিকায় ২৫৯টি Skill আছে। প্রতিটিতে Learn/Create পথ, ছয়টি পাঠ, এবং workspace profile রয়েছে।
- Learn-এ তিনটি স্তর, পাঠের লক্ষ্য ও ধাপ, অনুশীলন, কুইজ, অগ্রগতি ও ইতিহাস আছে। Create-এর প্রকল্প বিদ্যমান `skill_projects` টেবিলে সংরক্ষণ, খোলা ও export করা যায়।
- Create-এ এখন নয় ধরনের সাধারণ workspace আছে। Design workspace-টি শুধু লেখা ও রঙের নমুনা; সম্পাদনাযোগ্য canvas, image সংরক্ষণ, layer বা PNG export নেই।
- `skill_progress` ও `skill_projects`-এ RLS এবং মালিক-সীমিত নীতি সক্রিয়। Phase 2-এ নতুন database table দরকার নেই।
- `src/lib/utils.ts`-এ ছয়টি লাইন; রিপোর্ট করা আট নম্বর লাইন নেই। `oj typecheck -b --noEmit` পাস করেছে; Skill registry-এর ৭টি পরীক্ষাও পাস করেছে।
- shared `cn` helper-এর ১৯৮টি ব্যবহার ৪৪টি UI ফাইলে রয়েছে: `NavLink.tsx` এবং `src/components/ui/`-এর accordion, alert-dialog, alert, avatar, badge, breadcrumb, button, calendar, card, carousel, chart, checkbox, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input-otp, input, label, menubar, navigation-menu, pagination, popover, progress, radio-group, resizable, scroll-area, select, separator, sheet, sidebar, skeleton, slider, switch, table, tabs, textarea, toast, toggle-group, toggle, tooltip। পুরো প্রকল্পের TypeScript যাচাই সবগুলো ব্যবহার পাস করেছে।
- এই helper কোনো background job, Edge Function বা database function-এ ব্যবহৃত হয় না; তাই ওই স্তরগুলোতে একই class-string নিয়ম প্রযোজ্য নয়। বর্তমান code-এ সংশোধনের মতো TypeScript mismatch নেই।
- পরীক্ষামূলক সাইন-ইন দিয়ে Learn ও Create খোলা হয়েছে। অগ্রগতি-লোড HTTP 200 দিয়েছে এবং খোলা পাঠ সংরক্ষিত হয়েছে; browser-এ uncaught exception দেখা যায়নি। এটি ব্যবহারকারীর নিজের account ছিল না।
- Phase 0-তে app বা database বদলানো হয়নি। Graphics Studio-র জন্য paid API লাগে না; canvas library ও image-এর ব্যক্তিগত storage হলো Phase 2-এর নির্ভরতা।

## Phase 2-এর কাজ

পোস্টার, social graphic ও সহজ illustration-এর জন্য প্রথম সত্যিকারের বিশেষায়িত Create workspace—একটি সম্পাদনাযোগ্য graphics canvas—তৈরি করব। বর্তমান Skill তালিকা, Learn পথ, প্রকল্পের রেকর্ড ও সাদা/আকাশি/গাঢ় নীল/cyan নকশা বজায় থাকবে।

### ব্যবহারকারীর জন্য

- বর্তমান লেখা-রঙের নমুনার বদলে নির্দিষ্ট মাপের, বিভিন্ন পর্দায় মানানসই canvas ও সহজ tool strip।
- Shape ও text যোগ/সম্পাদনা, image import, object নির্বাচন/সরানো/আকার বদল, এবং layer-এর ক্রম পরিবর্তন।
- বিদ্যমান মালিক-সীমিত project-এ save/reopen; image ব্যক্তিগত storage-এ রেখে project-এ শুধু তার reference সংরক্ষণ।
- তৈরি canvas PNG হিসেবে export; loading, ফাঁকা অবস্থা, save ও error-এর স্পষ্ট প্রতিক্রিয়া।
- এই ধাপে শুধু graphics Skill; video, code চালানো বা পরের ধাপগুলো শুরু হবে না।

### কারিগরি দিক

- static নমুনার বদলে সম্পাদনাযোগ্য object canvas-এর জন্য রক্ষণাবেক্ষণকৃত Fabric.js ব্যবহার।
- বিদ্যমান `skill_projects` পুনর্ব্যবহার; অনুমোদিত storage flow-এ দরকার হলে owner-scoped নীতিসহ private graphics-assets bucket যোগ। কোনো public media URL নয়।
- import, object editing, save-format ও export সাধারণ Skill registry থেকে আলাদা রাখা, যাতে অন্য workspace অক্ষত থাকে।
- semantic theme token ও সংরক্ষিত Skill palette ব্যবহার; component-এ raw color নয়।

### যাচাই

- canvas document serialize, object পরিবর্তন ও export প্রস্তুতির ছোট tests যোগ।
- বিদ্যমান Skill tests ও TypeScript check চালানো।
- signed-in preview-তে shape/text/image যোগ, সরানো, layer বদল, save/reopen এবং PNG export যাচাই; image-এর owner isolation পরীক্ষা।
- Phase 3-এ যাওয়ার আগে সম্পন্ন/চলমান/আংশিক কাজ, নির্ভরতা, API/database পরিবর্তন, test ফল ও বাকি কাজ জানানো।

## এই ধাপে নয়

Video editing, professional code execution, web/app workspace, 3D, audio, cybersecurity lab এবং AI সংযোগ roadmap-এর আলাদা ধাপেই থাকবে।