import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Crown, Check, Copy, CheckCircle2, Upload, Loader2, Coins, Wallet } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import bkashLogo from "@/assets/bkash-logo.png";
import nagadLogo from "@/assets/nagad-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useTrial } from "@/contexts/TrialContext";
import { FREE_PREMIUM_TRIAL_DAYS } from "@/lib/freePremiumTrial";
import { PRICING, YEARLY_SAVING, toBn } from "@/lib/pricing";
import { fetchCoinWallet, signedCoinTransactionAmount } from "@/lib/coins";
import { COIN_PREMIUM_TRIALS, type CoinPremiumTrialPackage } from "@/lib/coinPremiumTrials";
import { parseChatCreditStatus, type ChatCreditStatus } from "@/lib/chatCredits";
import { CREDIT_PACKAGES } from "@/lib/creditPackages";


const BKASH_NUMBER = "01826080348";
const NAGAD_NUMBER = "01867143323";

const PLANS = {
  monthly: PRICING.monthly,
  three_month: PRICING.threeMonth,
  halfYearly: PRICING.halfYearly,
  yearly: { ...PRICING.yearly, save: `${toBn(YEARLY_SAVING)} টাকা সেভ` },
  lifetime: PRICING.lifetime,
};
type PlanType = keyof typeof PLANS;
type SubscriptionTab = "money" | "coins" | "ai-credits";

const readSubscriptionTab = (value: string | null): SubscriptionTab =>
  value === "coins" || value === "ai-credits" ? value : "money";

const readPlanType = (value: string | null): PlanType => {
  if (value === "monthly" || value === "three_month" || value === "halfYearly" || value === "yearly" || value === "lifetime") return value;
  return "yearly";
};

const readPaymentMethod = (value: string | null): "bkash" | "nagad" | null =>
  value === "bkash" || value === "nagad" ? value : null;

const SubscriptionPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isGuest } = useAuth();
  const { toast } = useToast();
  const { refreshPremium, isPremium, trialActive, freeTrialUsed, trialLoading, startFreeTrial, daysLeft: trialDaysLeft } = useTrial();

  const [subscription, setSubscription] = useState<any>(null);
  const [pendingSubscription, setPendingSubscription] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<Array<{ id: string; plan_type: string; amount: number; payment_method: string | null; transaction_id: string | null; status: string; created_at: string; expires_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [planType, setPlanType] = useState<PlanType>(() => readPlanType(searchParams.get("plan")));
  const [selectedMethod, setSelectedMethod] = useState<"bkash" | "nagad" | null>(() => readPaymentMethod(searchParams.get("method")));
  const [transactionId, setTransactionId] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SubscriptionTab>(() => readSubscriptionTab(searchParams.get("tab")));
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [coinHistory, setCoinHistory] = useState<{ id: string; amount: number; reason: string; created_at: string; transaction_type: string }[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(false);
  const [coinLoadError, setCoinLoadError] = useState("");
  const [redeemingCoins, setRedeemingCoins] = useState<number | null>(null);
  const [trialStarting, setTrialStarting] = useState(false);
  const [aiCreditStatus, setAiCreditStatus] = useState<ChatCreditStatus | null>(null);
  const [aiCreditTransactions, setAiCreditTransactions] = useState<Array<{ id: string; charged_credits: number; created_at: string; usage_date: string; premium_at_send: boolean }>>([]);
  const [aiCreditLoading, setAiCreditLoading] = useState(false);
  const [aiCreditError, setAiCreditError] = useState("");
  const [buyingCredits, setBuyingCredits] = useState<number | null>(null);
  const [creditPurchases, setCreditPurchases] = useState<Array<{ id: string; credits: number; coins_spent: number; created_at: string }>>([]);
  const creditPurchaseRequest = useRef<{ id: string; credits: number } | null>(null);
  const creditPurchaseBusy = useRef(false);

  const plan = PLANS[planType];

  const setQueryValue = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const chooseTab = (value: SubscriptionTab) => {
    setActiveTab(value);
    setQueryValue("tab", value === "money" ? null : value);
  };

  const choosePlan = (value: PlanType) => {
    setPlanType(value);
    setQueryValue("plan", value);
  };

  const choosePaymentMethod = (value: "bkash" | "nagad" | null) => {
    setSelectedMethod(value);
    setQueryValue("method", value);
  };

  const loadAiCreditData = useCallback(async () => {
    if (!user) {
      setAiCreditStatus(null);
      setAiCreditTransactions([]);
      setCreditPurchases([]);
      setAiCreditError("");
      return;
    }
    setAiCreditLoading(true);
    setAiCreditError("");
    try {
      const [statusResult, historyResult, purchaseResult] = await Promise.all([
        supabase.functions.invoke("chat", { body: { action: "credit-status" } }),
        supabase.from("ai_credit_transactions")
          .select("id,charged_credits,created_at,usage_date,premium_at_send")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase.from("coin_credit_purchases").select("id,credits,coins_spent,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
      ]);
      const parsedStatus = parseChatCreditStatus(statusResult.data);
      setAiCreditStatus(parsedStatus);
      setAiCreditTransactions(historyResult.data ?? []);
      setCreditPurchases(purchaseResult.data ?? []);
      if (statusResult.error || !parsedStatus || historyResult.error || purchaseResult.error) {
        setAiCreditError("AI credit তথ্য এখন আনা যাচ্ছে না। আবার চেষ্টা করো।");
      }
    } catch {
      setAiCreditError("AI credit তথ্য এখন আনা যাচ্ছে না। আবার চেষ্টা করো।");
    } finally {
      setAiCreditLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setActiveTab(readSubscriptionTab(searchParams.get("tab")));
    setPlanType(readPlanType(searchParams.get("plan")));
    setSelectedMethod(readPaymentMethod(searchParams.get("method")));
    const targetId = window.location.hash.slice(1);
    if (targetId) {
      const frame = window.requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ block: "start" }));
      return () => window.cancelAnimationFrame(frame);
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeTab === "ai-credits") void loadAiCreditData();
  }, [activeTab, loadAiCreditData]);

  const loadCoinWallet = async () => {
    setLoadingCoins(true);
    setCoinLoadError("");
    const wallet = await fetchCoinWallet();
    if (!wallet) {
      setCoinBalance(null);
      setCoinHistory([]);
      setCoinLoadError("কয়েনের হিসাব এখন আনা যাচ্ছে না। আবার চেষ্টা করো।");
    } else {
      setCoinBalance(wallet.balance);
      setCoinHistory(wallet.history);
    }
    setLoadingCoins(false);
  };

  const buyCredits = async (credits: number) => {
    if (creditPurchaseBusy.current) return;
    if (!user) { toast({ title: "ক্রেডিট কিনতে লগইন করো", variant: "destructive" }); return; }
    const item = CREDIT_PACKAGES.find((pack) => pack.credits === credits);
    if (!item) return;
    const previous = creditPurchaseRequest.current;
    if (previous && previous.credits !== credits) { toast({ title: "আগের প্যাকেজটির ফল যাচাই করতে সেটিতে আবার চাপো", variant: "destructive" }); return; }
    if (!previous && !window.confirm(`${item.coins} কয়েন দিয়ে ${credits} ক্রেডিট কিনবে?`)) return;
    const request = previous ?? { id: crypto.randomUUID(), credits };
    creditPurchaseRequest.current = request;
    creditPurchaseBusy.current = true;
    setBuyingCredits(credits);
    try {
      const { data, error } = await supabase.rpc("redeem_coin_credits", { _request_id: request.id, _credits: credits });
      if (error) {
        if (error.message.includes("insufficient_coin_balance")) {
          creditPurchaseRequest.current = null;
          toast({ title: "পর্যাপ্ত কয়েন নেই", description: `${item.coins} কয়েন লাগবে।`, variant: "destructive" });
        } else {
          toast({ title: "কেনার ফল নিশ্চিত হয়নি", description: "একই প্যাকেজে আবার চাপলে দ্বিগুণ কয়েন কাটবে না।", variant: "destructive" });
        }
        return;
      }
      if (typeof data !== "object" || data === null || Array.isArray(data) || data.redeemed !== true) {
        toast({ title: "কেনার ফল নিশ্চিত হয়নি", variant: "destructive" }); return;
      }
      creditPurchaseRequest.current = null;
      toast({ title: data.duplicate === true ? "এই ক্রেডিট আগেই যোগ হয়েছে" : `${credits} ক্রেডিট যোগ হয়েছে` });
      window.dispatchEvent(new Event("ssc-coins"));
      await Promise.all([loadAiCreditData(), loadCoinWallet()]);
    } catch {
      toast({ title: "সংযোগ বিচ্ছিন্ন", description: "একই প্যাকেজে আবার চাপলে আগের অনুরোধ যাচাই হবে।", variant: "destructive" });
    } finally { creditPurchaseBusy.current = false; setBuyingCredits(null); }
  };

  const redeemCoinTrial = async (item: CoinPremiumTrialPackage) => {
    if (!user) {
      toast({ title: "লগইন করো", description: "Coins ব্যবহার করতে অ্যাকাউন্ট দরকার।", variant: "destructive" });
      return;
    }
    if (isPremium) {
      toast({ title: "Premium ইতিমধ্যে চালু আছে", description: "চলমান Premium থাকলে নতুন Trial খরচ করা যাবে না।" });
      return;
    }
    if (coinBalance === null || coinBalance < item.coins) {
      toast({ title: "পর্যাপ্ত Coins নেই", description: `${item.label} দরকার।`, variant: "destructive" });
      return;
    }
    if (!window.confirm(`${item.coins.toLocaleString("bn-BD")} Coins দিয়ে ${item.durationMinutes} মিনিটের Premium Trial চালু করবে?`)) return;

    setRedeemingCoins(item.coins);
    const { data, error } = await supabase.rpc("redeem_coin_premium_trial", {
      _request_id: crypto.randomUUID(),
      _coins: item.coins,
    });
    if (error) {
      const description = error.message.includes("insufficient_coin_balance")
        ? "তোমার বর্তমান Coin balance কম।"
        : error.message.includes("premium_already_active")
          ? "Premium আগে থেকেই চালু আছে।"
          : "Trial চালু হয়নি। Balance আবার যাচাই করো।";
      toast({ title: "Redeem করা যায়নি", description, variant: "destructive" });
    } else if (typeof data === "object" && data !== null && !Array.isArray(data) && data.redeemed === true) {
      toast({ title: "Premium Trial চালু হয়েছে", description: `${item.durationMinutes} মিনিটের জন্য Premium সুবিধা পাবে।` });
      await Promise.all([refreshPremium(), loadCoinWallet()]);
    } else {
      toast({ title: "এই Redeem অনুরোধটি আগেই সম্পন্ন হয়েছে" });
      await loadCoinWallet();
    }
    setRedeemingCoins(null);
  };

  useEffect(() => {
    if ((activeTab === "coins" || activeTab === "ai-credits") && user) void loadCoinWallet();
  }, [activeTab, user]);

  useEffect(() => {
    if (user) fetchSubscription();
    else setLoading(false);
  }, [user]);

  const fetchSubscription = async () => {
    if (!user) return;
    const [activeResult, pendingResult, historyResult] = await Promise.all([
      supabase.from("subscriptions").select("*")
        .eq("user_id", user.id).eq("status", "active")
        .gte("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("subscriptions").select("id,plan_type,transaction_id,created_at")
        .eq("user_id", user.id).eq("status", "pending")
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("subscriptions").select("id,plan_type,amount,payment_method,transaction_id,status,created_at,expires_at")
        .eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    ]);
    setSubscription(activeResult.data);
    setPendingSubscription(pendingResult.data);
    setPaymentHistory((historyResult.data ?? []) as typeof paymentHistory);
    setLoading(false);
  };

  const copyNumber = (n: string) => {
    navigator.clipboard.writeText(n);
    setCopiedNumber(n);
    toast({ title: "কপি হয়েছে!", description: n });
    setTimeout(() => setCopiedNumber(null), 2000);
  };

  const onScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/avif"];
    if (!allowedImageTypes.includes(f.type)) {
      toast({ title: "ছবির ধরন সমর্থিত নয়", description: "JPG, PNG, WebP বা HEIC ছবি দাও।", variant: "destructive" });
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast({ title: "ফাইল বড়", description: "৫MB এর কম ছবি দাও", variant: "destructive" });
      return;
    }
    setScreenshot(f);
    setScreenshotPreview(URL.createObjectURL(f));
  };

  const handlePurchase = async () => {
    if (!user) {
      toast({ title: "লগইন করো", variant: "destructive" });
      return;
    }
    if (!selectedMethod || !transactionId.trim()) {
      toast({ title: "পেমেন্ট তথ্য দাও", description: "মেথড ও Transaction ID দরকার", variant: "destructive" });
      return;
    }
    setPurchasing(true);

    let screenshotUrl: string | null = null;
    if (screenshot) {
      const ext = screenshot.name.split(".").pop() || "jpg";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { data: up, error: upErr } = await supabase.storage
        .from("payment-screenshots").upload(path, screenshot, { upsert: false });
      if (upErr) {
        console.error("screenshot upload failed:", upErr.message);
        toast({ title: "স্ক্রিনশট আপলোড হয়নি", description: "পেমেন্ট তথ্য তবুও সেভ হচ্ছে" });
      } else {
        screenshotUrl = up.path; // private bucket → store the path
      }
    }

    const { error } = await supabase.rpc("request_premium_subscription", {
      _plan_type: planType,
      _payment_method: selectedMethod,
      _transaction_id: transactionId.trim(),
      _screenshot_url: screenshotUrl,
    });

    if (error) {
      console.error("subscription insert failed:", error);
      toast({ title: "পেমেন্ট অনুরোধ জমা হয়নি", description: "Transaction ID আগে ব্যবহার করা হয়েছে বা তথ্য যাচাই করা যায়নি।", variant: "destructive" });
    } else {
      toast({ title: "পেমেন্ট অনুরোধ জমা হয়েছে", description: "Admin পেমেন্ট যাচাই করার পর Premium চালু হবে।" });
      await fetchSubscription();
      choosePaymentMethod(null);
      setTransactionId("");
      setScreenshot(null);
      setScreenshotPreview(null);
    }

    setPurchasing(false);
  };

  const handleStartFreeTrial = async () => {
    if (!user) {
      toast({ title: "লগইন করো", description: "Free Trial একটি account-এর সঙ্গে যুক্ত থাকবে।", variant: "destructive" });
      return;
    }
    setTrialStarting(true);
    const result = await startFreeTrial();
    if (result === "started") toast({ title: "১ দিনের Premium Trial চালু হয়েছে", description: "মেয়াদ শেষ হলে সুবিধা নিজে থেকেই বন্ধ হবে।" });
    else if (result === "already_used") toast({ title: "Free Trial আগেই ব্যবহার হয়েছে", description: "একটি account-এ একবারই Trial চালু করা যায়।" });
    else if (result === "premium_active") toast({ title: "Premium ইতিমধ্যে চালু আছে" });
    else toast({ title: "Trial চালু হয়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
    setTrialStarting(false);
  };

  const isActive = subscription && new Date(subscription.expires_at) > new Date();
  const daysLeft = isActive ? Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-8 pb-8 rounded-b-2xl text-center">
        <Crown className="w-12 h-12 text-primary-foreground mx-auto mb-2" />
        <h1 className="text-xl font-bold text-primary-foreground">Premium Plan</h1>
        <p className="text-sm text-primary-foreground/80 mt-1">সব ফিচার আনলক করো</p>
      </div>

      <div className="mx-5 mt-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Premium payment type">
        <Button type="button" role="tab" aria-selected={activeTab === "money"} variant={activeTab === "money" ? "default" : "outline"} onClick={() => chooseTab("money")} className="rounded-lg">Money</Button>
        <Button type="button" role="tab" aria-selected={activeTab === "coins"} variant={activeTab === "coins" ? "default" : "outline"} onClick={() => chooseTab("coins")} className="rounded-lg">Coins</Button>
        <Button type="button" role="tab" aria-selected={activeTab === "ai-credits"} variant={activeTab === "ai-credits" ? "default" : "outline"} onClick={() => chooseTab("ai-credits")} className="rounded-lg">AI Credits</Button>
      </div>

      {activeTab === "money" && <div className="px-5 pt-4 space-y-4 pb-4">
        <section className="space-y-3 border-b border-border pb-4" aria-label="One-day Premium free trial">
          {trialActive && <p role="status" className="text-sm font-semibold text-primary">১ দিনের Free Trial চালু · {trialDaysLeft} দিন বাকি</p>}
          {!isPremium && user && !freeTrialUsed && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-foreground">একবারের {toBn(FREE_PREMIUM_TRIAL_DAYS)} দিনের Premium Trial</p>
              <p className="text-xs leading-relaxed text-muted-foreground">Trial account-এ একবার চালু হবে এবং মেয়াদ শেষ হলে Premium সুবিধা বন্ধ হবে।</p>
              <Button type="button" onClick={() => void handleStartFreeTrial()} disabled={trialStarting || trialLoading} className="w-full">
                {trialStarting || trialLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
                {trialStarting ? "চালু হচ্ছে…" : "Free Trial চালু করো"}
              </Button>
            </div>
          )}
          {!isPremium && freeTrialUsed && !trialActive && <p className="text-xs text-muted-foreground">এই account-এর Free Trial শেষ হয়েছে।</p>}
          {isGuest && <p className="text-xs text-muted-foreground">একদিনের Trial চালু করতে student account দিয়ে লগইন করো।</p>}
        </section>
        {isActive && (
          <motion.div id="active-plan" className="scroll-mt-20 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-bold text-emerald-700 dark:text-emerald-400">Premium Active ✨</span>
            </div>
            <p className="text-sm text-emerald-600 dark:text-emerald-300">{daysLeft} দিন বাকি</p>
            <p className="text-xs text-muted-foreground mt-1">
              মেয়াদ: {new Date(subscription.expires_at).toLocaleDateString("bn-BD")}
            </p>
          </motion.div>
        )}

        {pendingSubscription && !isActive && (
          <motion.div id="active-plan" className="scroll-mt-20 rounded-lg border border-accent/30 bg-accent/10 p-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs font-bold text-foreground">PAYMENT UNDER REVIEW</p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {PLANS[pendingSubscription.plan_type as PlanType]?.label ?? pendingSubscription.plan_type}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Transaction ID যাচাই হলে Premium চালু হবে। যাচাই না হওয়া পর্যন্ত কোনো Premium সুবিধা সক্রিয় নয়।
            </p>
            <p className="mt-2 break-all text-[10px] text-muted-foreground">{pendingSubscription.transaction_id}</p>
          </motion.div>
        )}

        {!isActive && !pendingSubscription && (
          <section id="active-plan" className="scroll-mt-20 border-y border-border py-3" aria-label="Current subscription status">
            <h2 className="text-sm font-bold text-foreground">My Active Plan</h2>
            <p className="mt-1 text-xs text-muted-foreground">{trialActive ? `Free Trial চলছে · ${trialDaysLeft} দিন বাকি` : "এখন কোনো paid Premium plan চালু নেই।"}</p>
          </section>
        )}

        {!isActive && (
          <>
            {/* Plan Toggle */}
            <motion.div id="plan-options" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-2 gap-3">
              {(["monthly", "three_month", "halfYearly", "yearly", "lifetime"] as const).map(p => {
                const sel = planType === p;
                const pl: { label: string; price: number; sub: string; save?: string } = PLANS[p];
                return (
                  <button key={p} onClick={() => choosePlan(p)}
                    className={`relative rounded-2xl p-4 text-left transition-all border-2 ${
                      sel ? "border-primary bg-primary/5 shadow-card" : "border-border bg-card"
                    }`}>
                    {p === "yearly" && (
                      <span className="absolute -top-2 right-2 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                        Best Value
                      </span>
                    )}
                    <p className="text-xs font-semibold text-muted-foreground">{pl.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">৳{pl.price}<span className="text-xs font-normal text-muted-foreground">{pl.sub}</span></p>
                    {pl.save && <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">💰 {pl.save}</p>}
                  </button>
                );
              })}
            </motion.div>

            <motion.div id="premium-features" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className="bg-card rounded-2xl p-5 shadow-card border border-border space-y-2">
              <h3 className="text-sm font-bold text-foreground mb-2">✨ Premium Features</h3>
              {[
                "🤖 আনলিমিটেড AI চ্যাট",
                "📚 Admin-প্রকাশিত Question Bank resources",
                "📝 আনলিমিটেড Mock Test ও Exam",
                "🧠 Weak Chapter Analysis",
                "📷 Image Scan + Voice AI",
                "📊 Performance Dashboard",
                "🚫 কোনো বিজ্ঞাপন নেই",
              ].map(f => (
                <div key={f} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-sm text-foreground">{f}</span>
                </div>
              ))}
            </motion.div>

            {/* Payment */}
            <motion.div id="payment-methods" className="scroll-mt-20 bg-card rounded-2xl p-5 shadow-card space-y-3 border border-border" initial={{ opacity: 0, y: 0 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h3 className="text-sm font-semibold text-foreground">পেমেন্ট মেথড বেছে নাও</h3>

              <button onClick={() => choosePaymentMethod("bkash")}
                className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                  selectedMethod === "bkash" ? "border-pink-500 bg-pink-50 dark:bg-pink-900/20" : "border-border"
                }`}>
                <div className="flex items-center gap-3">
                  <img src={bkashLogo} alt="bKash" className="w-10 h-10 rounded-lg object-contain" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-foreground">bKash</p>
                    <p className="text-xs text-muted-foreground">{BKASH_NUMBER}</p>
                  </div>
                </div>
                <div onClick={(e) => { e.stopPropagation(); copyNumber(BKASH_NUMBER); }}
                  className="p-2 rounded-lg hover:bg-muted">
                  {copiedNumber === BKASH_NUMBER ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                </div>
              </button>

              <button onClick={() => choosePaymentMethod("nagad")}
                className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                  selectedMethod === "nagad" ? "border-orange-500 bg-orange-50 dark:bg-orange-900/20" : "border-border"
                }`}>
                <div className="flex items-center gap-3">
                  <img src={nagadLogo} alt="Nagad" className="w-10 h-10 rounded-lg object-contain" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-foreground">Nagad</p>
                    <p className="text-xs text-muted-foreground">{NAGAD_NUMBER}</p>
                  </div>
                </div>
                <div onClick={(e) => { e.stopPropagation(); copyNumber(NAGAD_NUMBER); }}
                  className="p-2 rounded-lg hover:bg-muted">
                  {copiedNumber === NAGAD_NUMBER ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                </div>
              </button>

              {selectedMethod && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  className="space-y-3 pt-2">
                  <p className="text-xs text-muted-foreground">
                    👆 উপরের নম্বরে <span className="font-bold text-primary">৳{plan.price}</span> পাঠাও, তারপর Transaction ID ও স্ক্রিনশট দাও:
                  </p>
                  <input type="text" value={transactionId} onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Transaction ID লেখো"
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />

                  <label className="block">
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif" onChange={onScreenshotChange} className="hidden" />
                    <div className="w-full px-4 py-3 rounded-xl border-2 border-dashed border-border bg-background text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-muted transition-colors">
                      <Upload className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{screenshot ? screenshot.name : "পেমেন্ট স্ক্রিনশট আপলোড (ঐচ্ছিক)"}</span>
                    </div>
                  </label>

                  {screenshotPreview && (
                    <img src={screenshotPreview} alt="screenshot" className="w-full max-h-48 object-contain rounded-xl border border-border" />
                  )}

                  <button onClick={handlePurchase} disabled={purchasing || !transactionId.trim() || isGuest}
                    className="w-full py-3 rounded-xl font-semibold text-sm gradient-primary text-primary-foreground shadow-elevated disabled:opacity-50 transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                    {purchasing ? <><Loader2 className="w-4 h-4 animate-spin" /> প্রসেস হচ্ছে...</> : `🎉 ৳${plan.price} দিয়ে কিনো`}
                  </button>
                </motion.div>
              )}
            </motion.div>

            {isGuest && (
              <p className="text-xs text-center text-muted-foreground">Subscription কিনতে প্রথমে লগইন করো</p>
            )}
          </>
        )}
      </div>}

      {activeTab === "money" && <section id="payment-history" className="scroll-mt-20 space-y-3 px-5 pb-5" aria-label="Subscription payment history">
        <div className="border-b border-border pb-2"><h2 className="text-sm font-bold text-foreground">Payment History</h2><p className="mt-1 text-[10px] text-muted-foreground">সাম্প্রতিক ২০টি অনুরোধ</p></div>
        {paymentHistory.length === 0 ? <p className="py-4 text-center text-xs text-muted-foreground">এখনও কোনো পেমেন্ট অনুরোধ নেই।</p> : paymentHistory.map((item) => (
          <article key={item.id} className="grid grid-cols-2 gap-2 border-b border-border py-3 text-xs">
            <div><p className="text-muted-foreground">প্ল্যান</p><p className="mt-0.5 font-semibold text-foreground">{PLANS[item.plan_type as PlanType]?.label ?? item.plan_type}</p></div>
            <div><p className="text-muted-foreground">অবস্থা</p><p className="mt-0.5 font-semibold text-foreground">{item.status === "active" && new Date(item.expires_at) > new Date() ? "চালু" : item.status === "pending" ? "যাচাই চলছে" : item.status === "rejected" ? "প্রত্যাখ্যাত" : item.status === "expired" || new Date(item.expires_at) <= new Date() ? "মেয়াদ শেষ" : item.status}</p></div>
            <div><p className="text-muted-foreground">পরিমাণ · {item.payment_method ?? "—"}</p><p className="mt-0.5 font-semibold text-foreground">৳{item.amount}</p></div>
            <div><p className="text-muted-foreground">জমা</p><p className="mt-0.5 text-foreground">{new Date(item.created_at).toLocaleDateString("bn-BD")}</p></div>
            {item.transaction_id && <p className="col-span-2 break-all text-[10px] text-muted-foreground">Transaction ID · {item.transaction_id}</p>}
          </article>
        ))}
      </section>}

      {activeTab === "ai-credits" && <div className="space-y-6 px-5 py-6">
        <section id="credit-packages" className="scroll-mt-20 space-y-3 border-b border-border pb-5" aria-label="AI credit packages">
          <h2 className="text-base font-bold text-foreground">AI Credit Packages</h2>
          <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>কয়েন · {coinBalance ?? "—"}</span><span>কেনা ক্রেডিট · {aiCreditStatus?.purchased_remaining ?? 0}</span></div>
          {CREDIT_PACKAGES.map((item) => <article key={item.credits} className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border py-3">
            <div className="min-w-0"><h3 className="text-sm font-bold">{item.credits} Credits</h3><p className="text-xs text-muted-foreground">{item.coins} Coins</p></div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" disabled={buyingCredits !== null || loadingCoins} onClick={() => void buyCredits(item.credits)} className="h-9 gap-1.5 px-2 text-[11px]">{buyingCredits === item.credits ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}Coin to Buy</Button>
              <Button type="button" variant="outline" disabled title="টাকার দাম এখনো নির্ধারিত নয়" className="h-9 gap-1.5 px-2 text-[11px]"><Wallet className="h-3.5 w-3.5" />Money to Buy</Button>
            </div>
          </article>)}
        </section>
        <section id="credit-history" className="scroll-mt-20 space-y-4" aria-label="AI credit history">
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
            <div><h2 className="text-base font-bold text-foreground">AI Credit Balance & History</h2><p className="mt-1 text-[10px] text-muted-foreground">শুধু এই account-এর credit usage</p></div>
            {aiCreditLoading && <Loader2 className="h-4 w-4 animate-spin text-primary" aria-label="ক্রেডিট দেখা হচ্ছে" />}
          </div>
          {aiCreditError && <p role="alert" className="border-l-2 border-destructive py-2 pl-3 text-xs text-destructive">{aiCreditError}</p>}
          {!user && <p className="py-3 text-center text-xs text-muted-foreground">AI credit balance ও history দেখতে account-এ sign in করো।</p>}
          {aiCreditStatus && (
            <section aria-label="Current AI credit balance" className="grid grid-cols-2 gap-3 border-b border-border pb-4">
              <div><p className="text-[10px] text-muted-foreground">অবস্থা</p><p className="mt-1 text-sm font-bold text-foreground">{aiCreditStatus.premium ? aiCreditStatus.plan_label : "Daily Free AI"}</p></div>
              <div><p className="text-[10px] text-muted-foreground">অবশিষ্ট credits</p><p className="mt-1 text-sm font-bold text-foreground">{aiCreditStatus.premium ? "Unlimited" : `${aiCreditStatus.remaining ?? 0} / ${aiCreditStatus.limit ?? 0}`}</p></div>
              <div><p className="text-[10px] text-muted-foreground">কেনা ক্রেডিট</p><p className="mt-1 text-sm font-bold text-foreground">{aiCreditStatus.purchased_remaining ?? 0}</p></div>
              {!aiCreditStatus.premium && <div><p className="text-[10px] text-muted-foreground">অবশিষ্ট বার্তা</p><p className="mt-1 text-sm font-bold text-foreground">{aiCreditStatus.messages_remaining ?? 0} / {aiCreditStatus.message_limit ?? 0}</p></div>}
              {aiCreditStatus.reset_at && !aiCreditStatus.premium && <div><p className="text-[10px] text-muted-foreground">Reset time</p><p className="mt-1 text-xs font-semibold text-foreground">{new Date(aiCreditStatus.reset_at).toLocaleString("bn-BD")}</p></div>}
            </section>
          )}
          {aiCreditTransactions.length === 0 && !aiCreditLoading && !aiCreditError && user && <p className="py-3 text-center text-xs text-muted-foreground">এখনো কোনো AI credit transaction নেই।</p>}
          {aiCreditTransactions.map((transaction) => (
            <article key={transaction.id} className="flex items-start justify-between gap-3 border-b border-border py-2.5">
              <div><p className="text-xs font-semibold text-foreground">{transaction.premium_at_send ? "Premium chat usage" : "AI Chat credit usage"}</p><time className="mt-1 block text-[10px] text-muted-foreground">{new Date(transaction.created_at).toLocaleString("bn-BD")}</time></div>
              <span className="shrink-0 text-xs font-bold text-foreground">−{transaction.charged_credits.toLocaleString("bn-BD")} credits</span>
            </article>
          ))}
          {creditPurchases.map((purchase) => <article key={purchase.id} className="flex justify-between gap-3 border-b border-border py-2.5 text-xs"><div><p className="font-semibold">কয়েন দিয়ে ক্রেডিট কেনা</p><time className="text-[10px] text-muted-foreground">{new Date(purchase.created_at).toLocaleString("bn-BD")}</time></div><div className="shrink-0 text-right"><p>+{purchase.credits} Credits</p><p className="text-muted-foreground">−{purchase.coins_spent} Coins</p></div></article>)}
        </section>
      </div>}

      {activeTab === "coins" && (
        <div className="space-y-4 px-5 pb-6 pt-4">
          <section id="coin-trial" className="scroll-mt-20 border-y border-border py-4" aria-label="Coin Premium trial packages">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-muted-foreground">AVAILABLE COINS</p>
                <h2 className="mt-1 text-2xl font-black text-foreground">
                  {loadingCoins ? "…" : coinBalance === null ? "—" : coinBalance.toLocaleString("bn-BD")}
                </h2>
              </div>
              <Button type="button" variant="outline" size="icon" aria-label="Coin balance refresh" onClick={() => void loadCoinWallet()} disabled={loadingCoins}>
                <Loader2 className={`h-4 w-4 ${loadingCoins ? "animate-spin" : ""}`} />
              </Button>
            </div>
            {coinLoadError && <p role="alert" className="mt-2 text-xs text-destructive">{coinLoadError}</p>}
            {isPremium && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">তোমার Premium এখন চালু আছে। চলমান Premium-এ Coins খরচ করে নতুন Trial চালু করা যাবে না।</p>}
            <div className="mt-4 space-y-3">
              {COIN_PREMIUM_TRIALS.map((item) => (
                <article key={item.coins} className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.label} · Trial শেষে Premium নিজে থেকেই বন্ধ হবে</p>
                  </div>
                  <Button type="button" onClick={() => void redeemCoinTrial(item)} disabled={loadingCoins || coinBalance === null || coinBalance < item.coins || isPremium || redeemingCoins !== null} className="h-9 shrink-0 rounded-lg">
                    {redeemingCoins === item.coins ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Redeem
                  </Button>
                </article>
              ))}
            </div>
          </section>

          <section aria-label="Coin transaction history" className="space-y-2">
            <h2 className="text-sm font-bold text-foreground">Coin History</h2>
            {coinHistory.length === 0 && !loadingCoins && <p className="py-4 text-center text-xs text-muted-foreground">এখনও কোনো Coin transaction নেই।</p>}
            {coinHistory.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between gap-3 border-b border-border py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{transaction.reason}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{new Date(transaction.created_at).toLocaleString("bn-BD")}</p>
                </div>
                <span className={`shrink-0 font-bold ${signedCoinTransactionAmount(transaction) < 0 ? "text-destructive" : "text-primary"}`}>
                  {signedCoinTransactionAmount(transaction) > 0 ? "+" : "−"}{Math.abs(signedCoinTransactionAmount(transaction)).toLocaleString("bn-BD")}
                </span>
              </div>
            ))}
          </section>
        </div>
      )}
    </AppLayout>
  );
};

export default SubscriptionPage;
