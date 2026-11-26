import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { HOME_ICONS } from "@/data/homeIcons";

const SKILLS = [
  { name: "Graphics Design", emoji: "🎨", desc: "Logo, Poster, Banner, UI/UX", color: "from-purple-500 to-pink-500" },
  { name: "Web Development", emoji: "💻", desc: "HTML, CSS, JS, React", color: "from-blue-500 to-cyan-500" },
  { name: "Video Editing", emoji: "🎬", desc: "Premiere Pro, CapCut, After Effects", color: "from-red-500 to-orange-500" },
  { name: "Digital Marketing", emoji: "📣", desc: "Facebook, SEO, Email Marketing", color: "from-green-500 to-emerald-500" },
  { name: "Content Writing", emoji: "✍️", desc: "Blog, Copywriting, Translation", color: "from-amber-500 to-yellow-500" },
  { name: "Social Media", emoji: "📱", desc: "Page Manage, Reels, Thumbnail", color: "from-pink-500 to-rose-500" },
  { name: "Data Entry", emoji: "⌨️", desc: "Excel, Typing, Lead Generation", color: "from-slate-500 to-slate-700" },
  { name: "WordPress", emoji: "🌐", desc: "Theme setup, Customization", color: "from-indigo-500 to-blue-600" },
  { name: "YouTube Channel", emoji: "▶️", desc: "Channel Growth, Monetize", color: "from-red-600 to-red-400" },
  { name: "Voice Over", emoji: "🎙️", desc: "Bangla & English voice work", color: "from-violet-500 to-purple-600" },
  { name: "Photo Editing", emoji: "🖼️", desc: "Photoshop, Lightroom, Canva", color: "from-fuchsia-500 to-pink-600" },
  { name: "Drop Shipping", emoji: "📦", desc: "Shopify, Product Research", color: "from-teal-500 to-emerald-600" },
];

const FreelancingPage = () => {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-10 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <img src={HOME_ICONS.freelancing} alt="" className="w-14 h-14" />
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">ফ্রিল্যান্সিং শেখো</h1>
            <p className="text-[11px] text-primary-foreground/80">যেকোনো স্কিল বেছে নিয়ে AI Teacher এর সাথে শেখা শুরু করো</p>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-3 pb-6">
        <h3 className="text-sm font-bold text-foreground mb-3 mt-4">🚀 জনপ্রিয় স্কিল</h3>
        <div className="grid grid-cols-2 gap-3">
          {SKILLS.map((s, i) => (
            <motion.button
              key={s.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => navigate(`/chat?subject=${encodeURIComponent(s.name)}&topic=freelancing`)}
              className="rainbow-border rounded-2xl p-3 text-left active:scale-[0.97] transition-all"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-2 text-xl shadow-card`}>
                {s.emoji}
              </div>
              <p className="text-xs font-bold text-foreground">{s.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{s.desc}</p>
            </motion.button>
          ))}
        </div>

        <button
          onClick={() => navigate("/chat?subject=Freelancing&topic=start")}
          className="mt-5 w-full gradient-primary text-primary-foreground rounded-2xl py-3.5 text-sm font-bold shadow-elevated flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Sparkles className="w-4 h-4" />
          AI Teacher এর সাথে শুরু করো
        </button>
      </div>
    </AppLayout>
  );
};

export default FreelancingPage;
