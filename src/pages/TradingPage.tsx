import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, TrendingUp, Sparkles, ChevronRight, BookOpen, AlertTriangle, GraduationCap } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import hero from "@/assets/trading/hero.png";
import candleAnatomy from "@/assets/trading/candle-anatomy.jpg";
import bullish from "@/assets/trading/bullish-patterns.jpg";
import bearish from "@/assets/trading/bearish-patterns.jpg";
import chartPatterns from "@/assets/trading/chart-patterns.jpg";
import supportResistance from "@/assets/trading/support-resistance.jpg";
import indicators from "@/assets/trading/indicators.jpg";

type Lesson = {
  id: string;
  step: string;
  title: string;
  emoji: string;
  duration: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string;
  image?: string;
  sections: { heading: string; body: string }[];
  keyPoints: string[];
};

const LESSONS: Lesson[] = [
  {
    id: "intro",
    step: "A",
    title: "Trading কী? সম্পূর্ণ পরিচিতি",
    emoji: "🎯",
    duration: "৫ মিনিট",
    level: "Beginner",
    summary: "শেয়ার/ফরেক্স/ক্রিপ্টো কেনাবেচা করে লাভের চেষ্টা — মূল ধারণা থেকে শুরু।",
    sections: [
      {
        heading: "Trading আসলে কী?",
        body: "Trading হলো কম দামে কিনে বেশি দামে বিক্রি করে মুনাফা করার প্রক্রিয়া। এটা হতে পারে Stock (শেয়ার), Forex (মুদ্রা), Crypto (বিটকয়েন ইত্যাদি) বা Commodity (সোনা/তেল)।",
      },
      {
        heading: "Investing vs Trading",
        body: "Investing — বছরের পর বছর ধরে রাখা (Warren Buffett স্টাইল)। Trading — দিন/সপ্তাহে কিনে বিক্রি করা (দ্রুত লাভ, কিন্তু ঝুঁকি বেশি)।",
      },
      {
        heading: "Trading-এর প্রকারভেদ",
        body: "১) Scalping (মিনিটে), ২) Day Trading (একই দিনে), ৩) Swing Trading (দিন-সপ্তাহ), ৪) Position Trading (মাস-বছর)।",
      },
    ],
    keyPoints: [
      "৯০%+ নতুন ট্রেডার প্রথম বছরে লস করে — শিখে তারপর নামো",
      "কখনও লোন/ধার করা টাকা দিয়ে ট্রেড করবে না",
      "শুরুতে Demo Account-এ ৩ মাস প্র্যাকটিস",
    ],
  },
  {
    id: "candle",
    step: "B",
    title: "Candlestick কী — Body, Wick, Open, Close",
    emoji: "🕯️",
    duration: "৮ মিনিট",
    level: "Beginner",
    summary: "প্রতিটি ক্যান্ডেল একটা সময়ের গল্প বলে। এটা বুঝলে ৫০% কাজ শেষ।",
    image: candleAnatomy,
    sections: [
      {
        heading: "Green Candle (Bullish)",
        body: "Close > Open — দাম বেড়েছে। Body সবুজ। উপরে Wick = সর্বোচ্চ দাম, নিচে Wick = সর্বনিম্ন দাম।",
      },
      {
        heading: "Red Candle (Bearish)",
        body: "Close < Open — দাম কমেছে। Body লাল। উপরে যত বড় wick, তত বেশি বিক্রেতার চাপ।",
      },
      {
        heading: "Time Frame",
        body: "১ ক্যান্ডেল = ১ Time Frame। 5m চার্টে ১ ক্যান্ডেল = ৫ মিনিটের গল্প। 1D চার্টে ১ ক্যান্ডেল = পুরো দিনের।",
      },
    ],
    keyPoints: [
      "লম্বা body = শক্তিশালী move",
      "লম্বা wick + ছোট body = indecision / reversal signal",
      "নতুনরা 15m ও 1H দিয়ে শুরু করো",
    ],
  },
  {
    id: "bullish",
    step: "C",
    title: "Bullish Candlestick Patterns (কেনার সিগন্যাল)",
    emoji: "🟢",
    duration: "১০ মিনিট",
    level: "Beginner",
    summary: "Hammer, Bullish Engulfing, Morning Star, Piercing Line, Three White Soldiers।",
    image: bullish,
    sections: [
      { heading: "Hammer", body: "নিচে লম্বা wick + ছোট body উপরে। downtrend-এর শেষে দেখা দিলে reversal up-এর সিগন্যাল।" },
      { heading: "Bullish Engulfing", body: "একটা বড় সবুজ ক্যান্ডেল আগের লাল ক্যান্ডেলকে পুরো ঢেকে দেয়। শক্ত buying pressure।" },
      { heading: "Morning Star", body: "তিন-ক্যান্ডেল প্যাটার্ন: বড় লাল → ছোট body (doji) → বড় সবুজ। Bottom reversal।" },
      { heading: "Piercing Line", body: "লাল ক্যান্ডেলের নিচে খুলে অর্ধেকেরও বেশি উঠে বন্ধ হয় সবুজ ক্যান্ডেল।" },
      { heading: "Three White Soldiers", body: "পরপর ৩টি বড় সবুজ ক্যান্ডেল, প্রতিটি higher close-এ। শক্ত uptrend শুরু।" },
    ],
    keyPoints: [
      "Support level-এ এই প্যাটার্নগুলো সবচেয়ে reliable",
      "শুধু pattern দেখে ট্রেড না — Volume + Indicator confirm করো",
    ],
  },
  {
    id: "bearish",
    step: "D",
    title: "Bearish Candlestick Patterns (বিক্রির সিগন্যাল)",
    emoji: "🔴",
    duration: "১০ মিনিট",
    level: "Beginner",
    summary: "Shooting Star, Bearish Engulfing, Evening Star, Dark Cloud Cover, Three Black Crows।",
    image: bearish,
    sections: [
      { heading: "Shooting Star", body: "উপরে লম্বা wick + ছোট body নিচে। uptrend-এর শেষে reversal down সিগন্যাল।" },
      { heading: "Bearish Engulfing", body: "বড় লাল ক্যান্ডেল আগের সবুজ ক্যান্ডেলকে ঢেকে দেয়। শক্ত selling pressure।" },
      { heading: "Evening Star", body: "বড় সবুজ → ছোট body → বড় লাল। Top reversal।" },
      { heading: "Dark Cloud Cover", body: "সবুজ ক্যান্ডেলের উপরে খুলে অর্ধেকেরও নিচে বন্ধ হয় লাল ক্যান্ডেল।" },
      { heading: "Three Black Crows", body: "পরপর ৩টি বড় লাল ক্যান্ডেল, lower close। শক্ত downtrend শুরু।" },
    ],
    keyPoints: [
      "Resistance level-এ এই প্যাটার্নগুলো কাজ করে সবচেয়ে ভালো",
      "Volume বাড়লে confirmation strong হয়",
    ],
  },
  {
    id: "chart-patterns",
    step: "E",
    title: "Classic Chart Patterns",
    emoji: "📐",
    duration: "১২ মিনিট",
    level: "Intermediate",
    summary: "Head & Shoulders, Double Top/Bottom, Triangle, Flag, Cup & Handle।",
    image: chartPatterns,
    sections: [
      { heading: "Head & Shoulders", body: "৩টি চূড়া — মাঝেরটি সবচেয়ে উঁচু। Neckline ভাঙলে বড় downtrend আসে।" },
      { heading: "Double Top / Bottom", body: "দুইবার একই লেভেলে reject। M-shape = Bearish, W-shape = Bullish।" },
      { heading: "Triangle (Ascending/Descending/Symmetrical)", body: "Price একটা point-এ চেপে যায়, তারপর breakout হয়।" },
      { heading: "Flag", body: "Strong move-এর পরে ছোট consolidation। Flagpole-এর দিকে continuation হয়।" },
      { heading: "Cup & Handle", body: "U-shape + ছোট downward handle। Bullish continuation।" },
    ],
    keyPoints: [
      "Pattern হাতে থাকা মানেই লাভ না — Breakout candle-এর close অপেক্ষা করো",
      "Higher time frame (1H/4H/1D)-এ pattern সবচেয়ে reliable",
    ],
  },
  {
    id: "support-resistance",
    step: "F",
    title: "Support & Resistance — Trading-এর মেরুদণ্ড",
    emoji: "📊",
    duration: "১০ মিনিট",
    level: "Intermediate",
    summary: "যেখানে দাম বারবার bounce করে সেই level চেনো — এটাই সব ট্রেডের ভিত্তি।",
    image: supportResistance,
    sections: [
      { heading: "Support", body: "দাম নামলে যেখানে ক্রেতারা বাড়ে — floor। ভাঙলে সেটা resistance হয়ে যায়।" },
      { heading: "Resistance", body: "দাম উঠলে যেখানে বিক্রেতারা বাড়ে — ceiling। ভাঙলে সেটা support হয়ে যায়।" },
      { heading: "Trendline", body: "পরপর higher lows জুড়ে uptrend line, lower highs জুড়ে downtrend line।" },
      { heading: "Breakout / Fakeout", body: "Level ভাঙার পর retest হলে সেটা real breakout। শুধু ভেঙে ফিরে আসলে fakeout — trap।" },
    ],
    keyPoints: [
      "যত বেশিবার touch, তত strong level",
      "Round number (100, 500, 1000) natural S/R হিসেবে কাজ করে",
    ],
  },
  {
    id: "indicators",
    step: "G",
    title: "Indicators — RSI, MACD, Moving Average",
    emoji: "📈",
    duration: "১২ মিনিট",
    level: "Intermediate",
    summary: "Technical indicators price action-কে confirm করে।",
    image: indicators,
    sections: [
      { heading: "Moving Average (MA/EMA)", body: "গড় দাম দেখায়। 50 MA-এর উপরে price = uptrend, নিচে = downtrend। 50 ও 200 crossover (Golden/Death Cross) বিখ্যাত signal।" },
      { heading: "RSI (Relative Strength Index)", body: "0-100 scale। >70 = overbought (বিক্রির চাপ আসতে পারে), <30 = oversold (bounce হতে পারে)।" },
      { heading: "MACD", body: "দুটি MA-এর পার্থক্য। MACD line signal line-কে উপরে ক্রস করলে bullish, নিচে ক্রস করলে bearish।" },
      { heading: "Volume", body: "Move-এর সাথে volume বাড়লে move real, না বাড়লে fake হতে পারে।" },
    ],
    keyPoints: [
      "একসাথে ২-৩টার বেশি indicator ব্যবহার করো না — noise বাড়ে",
      "Indicator lagging — সবসময় price action-কে priority দাও",
    ],
  },
  {
    id: "risk",
    step: "H",
    title: "Risk Management — সবচেয়ে গুরুত্বপূর্ণ পাঠ",
    emoji: "🛡️",
    duration: "৮ মিনিট",
    level: "Advanced",
    summary: "৯০% ট্রেডার এখানেই ফেল করে। এই একটা জিনিস তোমাকে বাঁচাবে।",
    sections: [
      { heading: "1% Rule", body: "প্রতি ট্রেডে account-এর ১%-এর বেশি risk করবে না। ১০,০০০৳ account হলে max loss ১০০৳।" },
      { heading: "Stop Loss (SL)", body: "প্রতি ট্রেডে SL সেট করবেই — কোনো এক্সকিউজ না। Support-এর সামান্য নিচে বা Resistance-এর সামান্য উপরে।" },
      { heading: "Take Profit (TP) — Risk:Reward", body: "কমপক্ষে 1:2 R:R। ১০০৳ risk করলে TP ২০০৳। এতে ৫০% winrate-এও profitable।" },
      { heading: "Position Sizing", body: "Position size = (Account × Risk%) ÷ (Entry − SL)।" },
    ],
    keyPoints: [
      "Emotion = শত্রু। Plan-এর বাইরে যাবে না",
      "একদিনে ৩টা লস হলে trade বন্ধ — মাথা ঠান্ডা করো",
      "Trading Journal রাখো — প্রতিটা ট্রেড লিখে রাখো",
    ],
  },
  {
    id: "psychology",
    step: "I",
    title: "Trading Psychology & Discipline",
    emoji: "🧠",
    duration: "৭ মিনিট",
    level: "Advanced",
    summary: "Fear, Greed, FOMO — বাজারের সবচেয়ে বড় শত্রু তোমার নিজের মন।",
    sections: [
      { heading: "FOMO (Fear Of Missing Out)", body: "Pump দেখে লাফিয়ে ঢুকো না। Top-এ ঢুকলে dump-এ আটকা।" },
      { heading: "Revenge Trading", body: "লস recover-এর জন্য দ্বিগুণ লাগিও না — account শূন্য হয়।" },
      { heading: "Overtrading", body: "প্রতিদিন ১-২টা quality setup যথেষ্ট। বেশি ট্রেড = বেশি লস।" },
      { heading: "Trading Plan", body: "Entry, SL, TP আগে লিখে ট্রেডে ঢোকো। Feelings-এ ট্রেড না।" },
    ],
    keyPoints: [
      "৮০% trading = mindset, ২০% = strategy",
      "প্রতিদিন ১৫ মিনিট journal রিভিউ করো",
    ],
  },
  {
    id: "workflow",
    step: "J",
    title: "Complete Trading Workflow — A to Z",
    emoji: "🚀",
    duration: "১৫ মিনিট",
    level: "Advanced",
    summary: "চার্ট খোলা থেকে ট্রেড বন্ধ করা পর্যন্ত ধাপে ধাপে সিস্টেম।",
    sections: [
      { heading: "Step 1: Higher Time Frame Analysis", body: "1D/4H চার্টে trend চেনো — up, down, না sideways?" },
      { heading: "Step 2: Support/Resistance আঁকা", body: "গুরুত্বপূর্ণ level গুলো mark করো।" },
      { heading: "Step 3: Setup খোঁজা", body: "Price কি key level-এ আসছে? Candlestick pattern তৈরি হচ্ছে?" },
      { heading: "Step 4: Confirmation", body: "Indicator (RSI/MACD) + Volume confirm করছে?" },
      { heading: "Step 5: Entry, SL, TP", body: "Entry: pattern confirm হলে। SL: level-এর বিপরীতে। TP: পরের level।" },
      { heading: "Step 6: Trade Management", body: "Break-even-এ SL সরাও, partial profit নাও, বাকি runner চালাও।" },
      { heading: "Step 7: Journal", body: "Screenshot + কারণ + ফলাফল লিখো। সপ্তাহে ১বার রিভিউ।" },
    ],
    keyPoints: [
      "Consistency > Big Wins",
      "৩-৬ মাস Demo → তারপর ছোট real account → তারপর scale up",
    ],
  },
];

const LEVEL_COLORS = {
  Beginner: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  Intermediate: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  Advanced: "bg-rose-500/15 text-rose-600 border-rose-500/30",
};

const TradingPage = () => {
  const navigate = useNavigate();
  const [active, setActive] = useState<Lesson | null>(null);

  const askTutor = (lesson: Lesson) => {
    const prompt = `আমি "${lesson.title}" (Trading A-Z লেসন) বিস্তারিত শিখতে চাই। বাংলায় step-by-step, উদাহরণসহ (BDT/সহজ ভাষায়) বুঝিয়ে দাও। শেষে ৩টি quick MCQ দিয়ে পরীক্ষা নাও।`;
    navigate(`/chat?mode=trading&q=${encodeURIComponent(prompt)}`);
  };

  return (
    <AppLayout>
      {/* HERO */}
      <div className="relative gradient-hero px-5 pt-6 pb-10 rounded-b-3xl overflow-hidden">
        <div className="absolute -top-8 -right-6 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 relative z-10">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
            <ArrowLeft className="w-4 h-4 text-primary-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-primary-foreground flex items-center gap-1.5">
              <TrendingUp className="w-5 h-5" /> Trading শেখো
            </h1>
            <p className="text-[11px] text-primary-foreground/85">A-Z Course • Candlestick • Chart • Pattern</p>
          </div>
          <img src={hero} alt="" className="w-14 h-14 -mr-2 drop-shadow-xl" />
        </div>

        <div className="mt-4 flex items-center gap-2 bg-amber-400/25 border border-amber-300/40 rounded-xl px-3 py-2 text-[10.5px] text-amber-50 backdrop-blur relative z-10">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>ঝুঁকির সতর্কতা: ট্রেডিং-এ লস হতে পারে। শিক্ষামূলক কনটেন্ট — কোনো financial advice নয়।</span>
        </div>
      </div>

      <div className="px-5 -mt-4 pb-24 space-y-4">
        {/* Progress bar / stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Lessons", val: LESSONS.length, icon: BookOpen },
            { label: "Time", val: "~1.5h", icon: GraduationCap },
            { label: "AI Tutor", val: "24/7", icon: Sparkles },
          ].map((s) => (
            <div key={s.label} className="bg-card rounded-2xl p-3 border border-border/60 text-center shadow-card">
              <s.icon className="w-4 h-4 mx-auto text-primary" />
              <p className="text-sm font-bold mt-1">{s.val}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Roadmap */}
        <div>
          <h2 className="text-sm font-bold mb-3 px-1">📚 সম্পূর্ণ Roadmap</h2>
          <div className="space-y-2.5">
            {LESSONS.map((l, i) => (
              <motion.button
                key={l.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setActive(l)}
                className="w-full text-left bg-card rounded-2xl p-3 border border-border/60 shadow-card active:scale-[0.98] transition-all flex items-center gap-3"
              >
                <div className="w-11 h-11 shrink-0 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                  {l.step}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{l.emoji}</span>
                    <p className="text-[13px] font-bold text-foreground leading-tight truncate">{l.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${LEVEL_COLORS[l.level]}`}>{l.level}</span>
                    <span className="text-[10px] text-muted-foreground">⏱ {l.duration}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </motion.button>
            ))}
          </div>
        </div>

        <button
          onClick={() => navigate("/chat?mode=trading")}
          className="w-full rgb-glow rounded-2xl"
        >
          <div className="bg-card rounded-2xl p-4 flex items-center gap-3 border border-border/60">
            <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="text-left flex-1">
              <p className="text-sm font-bold">🤖 AI Trading Tutor</p>
              <p className="text-[10.5px] text-muted-foreground">যেকোনো chart/pattern নিয়ে প্রশ্ন করো — A-Z বুঝিয়ে দেবে</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
        </button>
      </div>

      {/* LESSON DETAIL SHEET */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setActive(null)}
          >
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-background rounded-t-3xl max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-background/95 backdrop-blur border-b border-border px-5 py-3 flex items-center gap-3 z-10">
                <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-primary-foreground font-bold text-xs">{active.step}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold truncate">{active.emoji} {active.title}</p>
                  <p className="text-[10px] text-muted-foreground">{active.level} • ⏱ {active.duration}</p>
                </div>
                <button onClick={() => setActive(null)} className="text-2xl text-muted-foreground leading-none px-2">×</button>
              </div>

              <div className="px-5 py-4 space-y-4">
                <p className="text-[12.5px] text-foreground/90 leading-relaxed">{active.summary}</p>

                {active.image && (
                  <div className="rounded-2xl overflow-hidden border border-border/60 bg-white">
                    <img src={active.image} alt={active.title} loading="lazy" className="w-full h-auto" />
                  </div>
                )}

                {active.sections.map((s, i) => (
                  <div key={i} className="bg-card rounded-2xl p-3.5 border border-border/60">
                    <p className="text-[13px] font-bold text-primary mb-1.5">{i + 1}. {s.heading}</p>
                    <p className="text-[12.5px] text-foreground/85 leading-relaxed">{s.body}</p>
                  </div>
                ))}

                <div className="bg-gradient-to-br from-amber-500/10 to-rose-500/10 border border-amber-500/30 rounded-2xl p-3.5">
                  <p className="text-[12px] font-bold text-amber-700 dark:text-amber-400 mb-2">💡 Key Takeaways</p>
                  <ul className="space-y-1.5">
                    {active.keyPoints.map((k, i) => (
                      <li key={i} className="text-[12px] text-foreground/85 flex gap-2">
                        <span className="text-primary">✓</span> {k}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => askTutor(active)}
                  className="w-full gradient-primary text-primary-foreground font-bold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 shadow-elevated active:scale-95"
                >
                  <Sparkles className="w-4 h-4" /> AI Tutor-কে এই টপিক জিজ্ঞেস করো
                </button>
                <div className="h-4" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
};

export default TradingPage;
