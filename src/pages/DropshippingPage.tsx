import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";

const CURRICULUM: { title: string; emoji: string; items: string[] }[] = [
  {
    emoji: "📦", title: "১. ড্রপশিপিং বেসিক",
    items: [
      "ড্রপশিপিং কী ও কীভাবে কাজ করে",
      "ড্রপশিপিং vs সাধারণ ই-কমার্স",
      "লাভ-ক্ষতি ও বাস্তব প্রত্যাশা",
      "বাংলাদেশ থেকে শুরু করার নিয়ম",
      "কত টাকা লাগে (বাজেট প্ল্যান)",
    ],
  },
  {
    emoji: "🔍", title: "২. প্রোডাক্ট রিসার্চ",
    items: [
      "Winning Product খোঁজার ৭টি নিয়ম",
      "Niche নির্বাচন (General vs One-product)",
      "TikTok / Facebook Ad Library রিসার্চ",
      "AliExpress, CJ, Zendrop, Alibaba",
      "Competitor Analysis",
      "Profit Margin ক্যালকুলেশন",
    ],
  },
  {
    emoji: "🏪", title: "৩. স্টোর তৈরি",
    items: [
      "Shopify স্টোর A–Z সেটআপ",
      "WooCommerce বিকল্প",
      "Domain, Theme ও Branding",
      "High-converting Product Page লেখা",
      "Trust Badge, Review, Policy পেজ",
      "Checkout অপ্টিমাইজেশন",
    ],
  },
  {
    emoji: "🚚", title: "৪. সাপ্লায়ার ও শিপিং",
    items: [
      "ভালো সাপ্লায়ার চেনার উপায়",
      "Agent কীভাবে নেবে",
      "Shipping Time ও ePacket",
      "Order Fulfillment অটোমেশন (DSers)",
      "Refund ও Dispute হ্যান্ডলিং",
    ],
  },
  {
    emoji: "📣", title: "৫. মার্কেটিং ও Ads",
    items: [
      "Facebook Ads A–Z (Pixel, Campaign, Budget)",
      "TikTok Ads ও Organic ভিডিও",
      "Google Shopping Ads",
      "Influencer Marketing",
      "Email ও SMS মার্কেটিং",
      "Retargeting ফানেল",
      "Creative/Ad Video বানানো",
    ],
  },
  {
    emoji: "💳", title: "৬. পেমেন্ট ও লিগ্যাল",
    items: [
      "Payment Gateway (Payoneer, PayPal, 2Checkout)",
      "বাংলাদেশ থেকে টাকা তোলা",
      "Business ও Tax বেসিক",
      "Store Policy ও Refund Policy",
    ],
  },
  {
    emoji: "📈", title: "৭. স্কেল ও প্রফিট",
    items: [
      "Ad Scaling স্ট্র্যাটেজি",
      "Upsell, Cross-sell, Bundle",
      "Customer Support সিস্টেম",
      "Branding ও Repeat Customer",
      "Data Analysis ও KPI",
      "$1000/mo থেকে $10k/mo রোডম্যাপ",
    ],
  },
  {
    emoji: "⚠️", title: "৮. ভুল ও সমাধান",
    items: [
      "নতুনদের ১০টি সাধারণ ভুল",
      "Ad-এ টাকা নষ্ট হওয়া বন্ধ করা",
      "Store ব্যান হলে কী করবে",
      "Chargeback থেকে বাঁচা",
    ],
  },
];

const TOOLS = [
  { emoji: "🧠", label: "Winning Product খুঁজে দাও", prompt: "এই মুহূর্তে ট্রেন্ডিং ১০টি winning dropshipping product দাও — কেন চলবে, কস্ট, সেল প্রাইস ও মার্জিন সহ।" },
  { emoji: "✍️", label: "Product Description লেখো", prompt: "আমার প্রোডাক্টের জন্য high-converting product description ও bullet benefit লিখে দাও। প্রোডাক্ট: " },
  { emoji: "🎯", label: "Facebook Ad Copy", prompt: "আমার প্রোডাক্টের জন্য ৩টি Facebook ad copy ও ভিডিও স্ক্রিপ্ট লিখে দাও। প্রোডাক্ট: " },
  { emoji: "💰", label: "Profit Calculator", prompt: "আমার প্রোডাক্টের কস্ট, শিপিং, অ্যাড খরচ ধরে লাভ হিসাব করে দাও এবং সেরা প্রাইস বলো। তথ্য: " },
  { emoji: "🏬", label: "Store Setup গাইড", prompt: "আজকে থেকে Shopify স্টোর চালু করার ধাপে ধাপে চেকলিস্ট দাও (বাংলাদেশ থেকে)।" },
  { emoji: "📊", label: "৩০ দিনের প্ল্যান", prompt: "একদম নতুন হিসেবে ৩০ দিনে ড্রপশিপিং শুরু করার দিন-ভিত্তিক অ্যাকশন প্ল্যান দাও।" },
];

const DropshippingPage = () => {
  const navigate = useNavigate();
  const { requireAccess } = useTrial();
  const [q, setQ] = useState("");

  const ask = (text: string) => {
    if (!requireAccess()) return;
    navigate(`/chat?mode=dropshipping&q=${encodeURIComponent(text)}`);
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> ফিরে যাও
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">🛒 Dropshipping শেখো</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">প্রোডাক্ট রিসার্চ থেকে স্কেলিং — সম্পূর্ণ A–Z কোর্স + AI মেন্টর</p>
      </div>

      <div className="px-5 -mt-4 space-y-4 pb-4">
        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && q.trim() && ask(q)}
            placeholder="ড্রপশিপিং নিয়ে যেকোনো প্রশ্ন..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground"
          />
        </div>

        <div>
          <h3 className="text-sm font-bold text-foreground mb-2">⚡ AI টুলস</h3>
          <div className="grid grid-cols-2 gap-3">
            {TOOLS.map((t, i) => (
              <motion.button key={t.label} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }} onClick={() => ask(t.prompt)}
                className="rainbow-border rounded-2xl p-3 text-left">
                <span className="text-xl">{t.emoji}</span>
                <p className="text-[11px] font-bold text-foreground mt-1 leading-tight">{t.label}</p>
              </motion.button>
            ))}
          </div>
        </div>

        {CURRICULUM.map((sec, si) => (
          <motion.div key={sec.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: si * 0.04 }} className="rainbow-border rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-2">{sec.emoji} {sec.title}</h3>
            <div className="space-y-1.5">
              {sec.items.map((it) => (
                <button key={it} onClick={() => ask(`"${it}" — এই বিষয়টা ড্রপশিপিং শিক্ষক হিসেবে A–Z বাংলায় বুঝিয়ে দাও, বাস্তব উদাহরণ ও অ্যাকশন স্টেপ সহ।`)}
                  className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                  <span className="text-[12px] text-foreground">{it}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </AppLayout>
  );
};

export default DropshippingPage;
