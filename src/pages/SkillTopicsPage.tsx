import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles, ChevronRight } from "lucide-react";
import AppLayout from "@/components/AppLayout";

type Item = { title: string; desc?: string; prompt: string; icon: string };
type Section = { title: string; emoji: string; headerClass: string; items: Item[] };

const azPrompt = (skill: string, topic: string, kaj?: string) =>
  `তুমি একজন অভিজ্ঞ ${skill} টিচার। "${topic}" — এই বিষয়টি একদম A থেকে Z পর্যন্ত বাংলায় বিস্তারিত শেখাও।${kaj ? `\nমূল কাজ: ${kaj}` : ""}\n\nধাপে ধাপে দাও:\n1) এটা কী এবং কেন দরকার\n2) কোন অ্যাপ/সফটওয়্যার/টুল লাগবে এবং কোথা থেকে ডাউনলোড করব\n3) ইনস্টল ও লগইন কিভাবে করতে হবে (স্টেপ বাই স্টেপ)\n4) ইন্টারফেস পরিচিতি — কোথায় কোন বাটন/মেনু\n5) প্রথম প্রজেক্ট কিভাবে শুরু করব — ক্লিক বাই ক্লিক গাইড\n6) প্র্যাকটিস টাস্ক ও টিপস\n7) প্রো লেভেলে যেতে রোডম্যাপ\nউদাহরণ, শর্টকাট, কমন ভুল ও সমাধান সহ একদম বিগিনার-ফ্রেন্ডলি ভাষায় দাও।`;

const mk = (skill: string) => (icon: string, title: string, desc: string): Item => ({
  icon, title, desc, prompt: azPrompt(skill, title, desc),
});

const w = mk("Web & App Development");
const g = mk("Graphics Design");
const f = mk("Freelancing");

const SECTIONS: Record<string, Section> = {
  webapp: {
    title: "🌐 Web & App Development (All Options)",
    emoji: "🌐",
    headerClass: "from-blue-600 to-indigo-600",
    items: [
      w("</>", "Frontend Development", "User যা দেখে — HTML Structure, CSS Design, JS Animation/Function"),
      w("🟢", "Backend Development", "Website/App এর Brain — Login, User Management, Data Processing"),
      w("🍃", "Database Management", "Data সংরক্ষণ — User Data, Product Data, Orders"),
      w("🧱", "Full Stack Development", "Frontend + Backend দুটোই করা"),
      w("☁️", "API Development", "App ও Server এর মধ্যে Data আদান-প্রদান"),
      w("⛅", "Cloud Services", "Online Server এ App/Website Host করা"),
      w("🔥", "Firebase Development", "Backend ছাড়া App — Login, Database, Storage"),
      w("🛒", "E-Commerce Development", "Online Shop — Product, Cart, Checkout"),
      w("📰", "CMS Development", "Content Management — Blog, News, WordPress"),
      w("📲", "Progressive Web Apps (PWA)", "Website কে App এর মতো ব্যবহার করা"),
      w("📱", "Mobile App Development", "Android/iOS App তৈরি"),
      w("🦋", "Flutter Development", "এক কোডে Android + iPhone App"),
      w("⚛️", "React Native Development", "Cross-platform Mobile App"),
      w("🤖", "Android Development", "শুধুমাত্র Android App"),
      w("🍎", "iOS Development", "শুধুমাত্র iPhone App"),
      w("⚙️", "App Backend Development", "App এর Server Side System"),
      w("🎨", "UI/UX Development", "সুন্দর ও User-Friendly Design"),
      w("🛡️", "Testing & QA", "Bug খুঁজে বের করা"),
      w("⚡", "Performance Optimization", "Website/App Fast করা"),
      w("🔒", "Security Implementation", "Hacking থেকে Protection"),
    ],
  },
  graphics: {
    title: "🎨 Graphics Design (All Options)",
    emoji: "🎨",
    headerClass: "from-fuchsia-600 to-purple-600",
    items: [
      g("🅰️", "Logo Design", "Brand Logo তৈরি"),
      g("🏷️", "Brand Identity Design", "Brand এর পুরো Look — Logo, Business Card, Letterhead"),
      g("📱", "UI/UX Design", "App/Website Design"),
      g("🖨️", "Print Design", "Banner, Flyer, Brochure"),
      g("👍", "Social Media Design", "Facebook Post, Thumbnail"),
      g("🎞️", "Motion Graphics", "Animation Video"),
      g("🖌️", "Illustration Design", "Drawing, Character Design"),
      g("📦", "Packaging Design", "Product Box Design"),
      g("🔤", "Typography Design", "Font ও Text Style Design"),
      g("📣", "Advertising Design", "Advertisement Design"),
    ],
  },
  freelancing: {
    title: "💼 Freelancing / Prelancing (All Options)",
    emoji: "💼",
    headerClass: "from-emerald-600 to-teal-600",
    items: [
      f("💡", "Awareness", "Freelancing সম্পর্কে জানা"),
      f("🎓", "Basic Skill Learning", "Skill শেখা"),
      f("🎯", "Choosing Niche", "কোন কাজ করবে সেটা নির্বাচন"),
      f("📐", "Demo Practice", "Sample Project তৈরি"),
      f("🖥️", "Equipment Setup", "PC, Software Setup"),
      f("👤", "Account Creation", "Fiverr/Upwork Account"),
      f("🟢", "Gig Creation", "Service Publish করা"),
      f("💼", "Portfolio Building", "নিজের কাজ দেখানো"),
      f("🧑", "Profile Setup", "Professional Profile"),
      f("🔍", "Job Search (Upwork)", "Client খোঁজা"),
      f("🔎", "Keyword Research", "Fiverr SEO"),
      f("🅱️", "Logo / Branding", "Personal Brand তৈরি"),
      f("📊", "Market Research", "Demand খুঁজে বের করা"),
      f("✅", "Niche Finalization", "Final Service নির্বাচন"),
      f("🎁", "Offer Creation", "Package তৈরি"),
      f("🌐", "Portfolio Website", "Personal Website"),
      f("💎", "Quality Work", "Best Quality Service"),
      f("⭐", "Rating Strategy", "Positive Review পাওয়া"),
      f("📈", "SEO Optimization", "Gig Rank করানো"),
      f("🧪", "Trial Projects", "Practice Project"),
      f("⬆️", "Upload Gig / Portfolio", "Fiverr Gig Publish"),
      f("🛡️", "Verification", "ID Verify"),
      f("🤝", "Winning First Client", "প্রথম Client পাওয়া"),
      f("🏅", "Experience Build", "Experience বাড়ানো"),
      f("📺", "YouTube Learning", "নতুন Skill শেখা"),
      f("🚀", "Zero to Pro Journey", "Beginner → Expert"),
      f("📝", "Proposal Writing", "Upwork Job Apply"),
      f("✉️", "Cover Letter Writing", "Client কে Professional Message"),
      f("💲", "Pricing Strategy", "Service Price ঠিক করা"),
      f("💬", "Communication Skills", "Client এর সাথে কথা বলা"),
      f("⏰", "Time Management", "Deadline Maintain"),
      f("💳", "Payment Setup", "Payoneer / Bank Setup"),
      f("👥", "Client Retention", "পুরাতন Client ধরে রাখা"),
    ],
  },
};

const SkillTopicsPage = () => {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const type = sp.get("type") || "graphics";
  const section = SECTIONS[type] || SECTIONS.graphics;
  const [query, setQuery] = useState("");

  const items = section.items.filter((it) =>
    it.title.toLowerCase().includes(query.toLowerCase()) ||
    (it.desc || "").toLowerCase().includes(query.toLowerCase())
  );

  const open = (it: Item) => navigate(`/chat?q=${encodeURIComponent(it.prompt)}`);

  return (
    <AppLayout>
      <div className={`bg-gradient-to-br ${section.headerClass} px-5 pt-7 pb-10 rounded-b-3xl`}>
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>
        <h1 className="text-lg font-bold text-white">{section.title}</h1>
        <p className="text-[11px] text-white/85 mt-1">
          যেকোনো অপশনে ক্লিক করো — AI Teacher A–Z সব শিখিয়ে দিবে 💡
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="🔍 খোঁজো..."
          className="mt-3 w-full bg-card rounded-xl px-3 py-2 text-sm outline-none text-foreground"
        />
      </div>

      <div className="px-4 -mt-3 pb-6">
        <div className="grid grid-cols-3 gap-2.5">
          {items.map((it, i) => (
            <motion.button
              key={it.title + i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.015, 0.3) }}
              onClick={() => open(it)}
              className="bg-card rounded-2xl p-2.5 shadow-card flex flex-col items-center text-center gap-1.5 active:scale-[0.96] transition-all border border-border/40 hover:border-primary/40"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center text-2xl">
                {it.icon}
              </div>
              <p className="text-[10.5px] font-bold text-foreground leading-tight line-clamp-2">{it.title}</p>
            </motion.button>
          ))}
        </div>

        <button
          onClick={() => navigate(`/chat?q=${encodeURIComponent(`${section.title} সম্পর্কে A থেকে Z সব কিছু একসাথে বিস্তারিত শেখাও।`)}`)}
          className="mt-4 w-full gradient-primary text-primary-foreground rounded-2xl py-3.5 text-sm font-bold shadow-elevated flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Sparkles className="w-4 h-4" />
          সব একসাথে AI থেকে শিখো
        </button>

        <p className="mt-4 text-center text-[10px] text-muted-foreground">
          🚀 Skill → Practice → Portfolio → Profile → Gig → Client → Payment → Career
        </p>
      </div>
    </AppLayout>
  );
};

export default SkillTopicsPage;
