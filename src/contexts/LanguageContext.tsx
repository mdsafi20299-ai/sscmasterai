import { createContext, useContext, useEffect, useState, ReactNode } from "react";

/* The app intentionally offers only Bangla and English. */
export const LANGUAGES = [
  { code: "bn", name: "বাংলা", english: "Bangla", flag: "🇧🇩", speech: "bn-BD" },
  { code: "en", name: "English", english: "English", flag: "🇬🇧", speech: "en-US" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

const RTL: string[] = ["ar", "ur", "fa", "he"];

type Entry = Partial<Record<string, string>> & { en: string };

const DICT: Record<string, Entry> = {
  welcome: { bn: "স্বাগতম", en: "Welcome", ar: "أهلا", hi: "स्वागत है", ur: "خوش آمدید", es: "Bienvenido", fr: "Bienvenue", tr: "Hoş geldiniz", id: "Selamat datang" },
  ask_ai: { bn: "Ask AI", en: "Ask AI", ar: "اسأل الذكاء", hi: "AI से पूछें", ur: "AI سے پوچھیں" },
  question_bank: { bn: "প্রশ্ন ব্যাংক", en: "Question Bank", ar: "بنك الأسئلة", hi: "प्रश्न बैंक", ur: "سوال بینک" },
  model_test: { bn: "মডেল টেস্ট", en: "Model Test", ar: "اختبار نموذجي", hi: "मॉडल टेस्ट" },
  exam_quiz: { bn: "পরীক্ষা ও কুইজ", en: "Exam & Quiz", ar: "امتحان واختبار", hi: "परीक्षा और क्विज़" },
  test_paper: { bn: "টেস্ট পেপার", en: "Test Paper", ar: "ورقة اختبار", hi: "टेस्ट पेपर" },
  design: { bn: "ডিজাইন শেখো", en: "Learn Design", ar: "تعلم التصميم", hi: "डिज़ाइन सीखें" },
  freelancing: { bn: "ফ্রিল্যান্সিং শেখো", en: "Learn Freelancing", ar: "تعلم العمل الحر", hi: "फ्रीलांसिंग सीखें" },
  coder: { bn: "AI কোডার", en: "AI Coder", ar: "مبرمج الذكاء", hi: "AI कोडर" },
  dropshipping: { bn: "ড্রপশিপিং", en: "Dropshipping", ar: "دروبشيبينغ", hi: "ड्रॉपशिपिंग" },
  performance: { bn: "পারফরম্যান্স", en: "Performance", ar: "الأداء", hi: "प्रदर्शन" },
  groups: { bn: "বিজ্ঞান, মানবিক, ব্যবসায়", en: "Science · Arts · Commerce", ar: "العلوم والفنون والتجارة" },
  all_books: { bn: "সকল বই", en: "All Books", ar: "كل الكتب", hi: "सभी किताबें" },
  search_ph: { bn: "যেকোনো প্রশ্ন সার্চ করো...", en: "Search any question...", ar: "ابحث عن أي سؤال...", hi: "कोई भी प्रश्न खोजें...", ur: "کوئی بھی سوال تلاش کریں..." },
  subject: { bn: "বিষয়", en: "Subject", ar: "المادة", hi: "विषय" },
  topic: { bn: "টপিক", en: "Topic", ar: "الموضوع", hi: "विषयवस्तु" },
  year: { bn: "সাল", en: "Year", ar: "السنة", hi: "वर्ष" },
  board: { bn: "বোর্ড", en: "Board", ar: "المجلس", hi: "बोर्ड" },
  revision: { bn: "রিভিশন", en: "Revision", ar: "مراجعة", hi: "पुनरावृत्ति" },
  basic: { bn: "ব্যাসিক", en: "Basic", ar: "أساسي", hi: "बेसिक" },
  settings: { bn: "সেটিংস", en: "Settings", ar: "الإعدادات", hi: "सेटिंग्स" },
  language: { bn: "ভাষা", en: "Language", ar: "اللغة", hi: "भाषा" },
  dark_mode: { bn: "ডার্ক মোড", en: "Dark Mode", ar: "الوضع الداكن", hi: "डार्क मोड" },
  edit_profile: { bn: "প্রোফাইল এডিট", en: "Edit Profile", ar: "تعديل الملف", hi: "प्रोफ़ाइल संपादित करें" },
  main_features: { bn: "মূল ফিচারসমূহ", en: "Main Features", ar: "الميزات الرئيسية", hi: "मुख्य फीचर्स" },
  premium_unlock: { bn: "প্রিমিয়াম আনলক করো", en: "Unlock Premium", ar: "افتح المميز", hi: "प्रीमियम अनलॉक करें" },
  premium_price: { bn: "মাত্র ৳১২২/মাস বা ৳১১৯৯/বছর", en: "Only ৳122/month or ৳1199/year", ar: "122 تكا شهريًا فقط" },
  upgrade: { bn: "আপগ্রেড", en: "Upgrade", ar: "ترقية", hi: "अपग्रेड" },
  days_left: { bn: "দিন বাকি", en: "Days Left", ar: "أيام متبقية", hi: "दिन शेष" },
  free_trial: { bn: "ফ্রি ট্রায়াল", en: "Free Trial", ar: "تجربة مجانية", hi: "फ्री ट्रायल" },
  home: { bn: "হোম", en: "Home", ar: "الرئيسية", hi: "होम" },
  questions_nav: { bn: "প্রশ্ন", en: "Questions", ar: "أسئلة", hi: "प्रश्न" },
  chat: { bn: "চ্যাট", en: "Chat", ar: "دردشة", hi: "चैट" },
  profile: { bn: "প্রোফাইল", en: "Profile", ar: "الملف", hi: "प्रोफ़ाइल" },
  notes: { bn: "নোট", en: "Notes", ar: "ملاحظات", hi: "नोट्स" },
  save: { bn: "সেভ", en: "Save", ar: "حفظ", hi: "सेव" },
  download: { bn: "ডাউনলোড", en: "Download", ar: "تحميل", hi: "डाउनलोड" },
  like: { bn: "লাইক", en: "Like", ar: "إعجاب", hi: "लाइक" },
  share: { bn: "শেয়ার", en: "Share", ar: "مشاركة", hi: "शेयर" },
  copy: { bn: "কপি", en: "Copy", ar: "نسخ", hi: "कॉपी" },
  ask_ai_placeholder: { bn: "Ask AI • All Question Solved", en: "Ask AI • All Question Solved", ar: "اسأل الذكاء • كل الأسئلة" },
};

type Key = keyof typeof DICT;

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Translate a key. `fallback` is used when the key is not in the dictionary. */
  t: (k: Key | string, fallback?: string) => string;

  /** BCP-47 tag for speech synthesis / recognition */
  speechLang: string;
  /** Human name of the current language (used in AI prompts) */
  langName: string;
}

const LanguageContext = createContext<Ctx | null>(null);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("ssc-lang") as Lang | null;
    return saved && LANGUAGES.some((l) => l.code === saved) ? saved : "bn";
  });

  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.includes(lang) ? "rtl" : "ltr";
    document.documentElement.setAttribute("data-lang", lang);
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("ssc-lang", l);
    window.dispatchEvent(new CustomEvent("ssc-lang-changed", { detail: l }));
  };

  const t = (k: Key | string, fallback?: string): string => {
    const e = DICT[k as Key];
    if (!e) return fallback ?? String(k);
    return e[lang] || e.en || fallback || String(k);
  };


  return (
    <LanguageContext.Provider value={{ lang, setLang, t, speechLang: meta.speech, langName: meta.english }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => {
  const c = useContext(LanguageContext);
  if (!c) throw new Error("useLang must be inside LanguageProvider");
  return c;
};
