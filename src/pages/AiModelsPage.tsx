import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Crown, LockKeyhole } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { AI_MODELS, getActiveModel, setActiveModel } from "@/data/aiModels";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { parseChatCreditStatus } from "@/lib/chatCredits";
import { Button } from "@/components/ui/button";

const AiModelsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, session } = useAuth();
  const [active, setActive] = useState(() => getActiveModel().id);
  const [access, setAccess] = useState<"checking" | "free" | "premium">("checking");
  const view = searchParams.get("view") || "all";

  useEffect(() => {
    let activeRequest = true;
    if (!user || !session?.access_token) {
      setAccess("free");
      return () => { activeRequest = false; };
    }
    setAccess("checking");
    void supabase.functions.invoke("chat", { body: { action: "credit-status" } })
      .then(({ data, error }) => {
        if (!activeRequest) return;
        const status = error ? null : parseChatCreditStatus(data);
        setAccess(status?.premium ? "premium" : "free");
      })
      .catch(() => {
        if (activeRequest) setAccess("free");
      });
    return () => { activeRequest = false; };
  }, [session?.access_token, user?.id]);

  const visibleModels = view === "current"
    ? AI_MODELS.filter((model) => model.id === active)
    : view === "prova" || view === "free"
      ? AI_MODELS.filter((model) => !model.premium)
      : view === "super-vision" || view === "premium"
        ? AI_MODELS.filter((model) => model.premium)
        : view === "usage" || view === "experimental"
          ? []
          : AI_MODELS;
  const headings: Record<string, string> = {
    all: "All Models",
    current: "Current Model",
    prova: "Prova AI Models",
    "super-vision": "Super Vision",
    free: "Free Models",
    premium: "Premium Models",
    comparison: "Model Comparison",
    information: "Model Information",
    usage: "Model Usage",
    experimental: "Experimental Models",
  };

  return (
    <AppLayout>
      <div className="header-dark px-5 pt-7 pb-6 rounded-b-3xl">
        <button onClick={() => navigate("/profile")} className="flex items-center gap-1 text-primary-foreground/85 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> Profile
        </button>
        <h1 className="text-base font-black text-primary-foreground">🤖 {headings[view] || "AI Models"}</h1>
        <p className="text-[10px] text-primary-foreground/70">{visibleModels.length} available model profiles</p>
      </div>

      <div className="px-5 -mt-3 pb-8 space-y-2.5">
        {(view === "all" || view === "prova" || view === "free" || view === "premium") && (
          <p className="border-l-2 border-primary px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            AI Ask-এ তিনটি Prova model একসাথে কাজ করে। Pro access থাকলে Super Vision-ও বিশ্লেষণ ও চূড়ান্ত উত্তর যাচাই করে।
          </p>
        )}
        {view === "usage" && <p className="border-l-2 border-primary pl-3 py-1 text-sm text-muted-foreground">Per-model usage totals are not currently recorded, so this report is unavailable.</p>}
        {view === "experimental" && <p className="border-l-2 border-primary pl-3 py-1 text-sm text-muted-foreground">No separate experimental model catalogue is configured.</p>}
        {view === "comparison" && <p className="text-xs text-muted-foreground">Compare each model’s listed strength, speed, and description below.</p>}
        {visibleModels.map((m, i) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Button
              type="button"
              variant="ghost"
              aria-pressed={active === m.id && (!m.premium || access === "premium")}
              disabled={m.premium && access === "checking"}
              onClick={() => {
                if (m.premium && access === "checking") return;
                if (m.premium && access !== "premium") {
                  toast({ title: "Super Vision হলো Pro মডেল", description: "Premium plan দেখো, তারপর Super Vision ব্যবহার করো।" });
                  navigate("/subscription");
                  return;
                }
                setActiveModel(m.id);
                setActive(m.id);
                toast({ title: `${m.emoji} ${m.name} নির্বাচিত`, description: m.premium ? "Pro AI Ask-এ এটি চূড়ান্ত উত্তর যাচাই করবে।" : "AI Ask-এ তিনটি Prova model-ই একসাথে কাজ করবে।" });
              }}
              className={`h-auto w-full justify-start whitespace-normal rounded-md border border-border bg-card p-3.5 text-left ${active === m.id && (!m.premium || access === "premium") ? "ring-2 ring-primary" : ""}`}
            >
              <span className="flex w-full items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary/10 text-2xl ring-1 ring-border">{m.imageUrl ? <img src={m.imageUrl} alt="" width={48} height={48} loading="lazy" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : m.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-black text-foreground">{m.name}</span>
                    <span className="text-[9px] font-bold text-primary">{m.power}</span>
                  </span>
                  <span className="mt-1 block text-[10.5px] leading-snug text-muted-foreground">{m.detail}</span>
                  <span className="mt-1 block text-[9.5px] font-semibold text-muted-foreground">Powered by {m.engineName}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {m.capabilities.map((capability) => (
                      <span key={capability} className="border border-border px-1.5 py-0.5 text-[9px] leading-tight text-muted-foreground">{capability}</span>
                    ))}
                  </span>
                  <span className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-primary">
                    {m.premium ? <Crown className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    {m.premium
                      ? access === "checking" ? "Checking Pro access" : access === "premium" ? "Pro access active" : "Pro plan required" 
                      : "Free · included in every AI Ask response"}
                  </span>
                </span>
                {m.premium && access !== "premium"
                  ? <LockKeyhole className="h-4 w-4 shrink-0 text-muted-foreground" />
                  : active === m.id && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}
              </span>
            </Button>
          </motion.div>
        ))}
      </div>
    </AppLayout>
  );
};

export default AiModelsPage;
