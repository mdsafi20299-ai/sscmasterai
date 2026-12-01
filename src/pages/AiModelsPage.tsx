import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { AI_MODELS, getActiveModel, setActiveModel } from "@/data/aiModels";
import { useToast } from "@/hooks/use-toast";

const AiModelsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [active, setActive] = useState(() => getActiveModel().id);
  const view = searchParams.get("view") || "all";

  const visibleModels = view === "current"
    ? AI_MODELS.filter((model) => model.id === active)
    : view === "prova"
      ? AI_MODELS.filter((model) => model.id.startsWith("prova-"))
      : view === "hena"
        ? AI_MODELS.filter((model) => model.id.startsWith("hena-"))
        : view === "super-vision"
          ? AI_MODELS.filter((model) => model.id === "super-visation-4.5")
    : view === "free"
      ? AI_MODELS.filter((model) => !model.premium)
      : view === "premium"
        ? AI_MODELS.filter((model) => model.premium)
      : view === "usage" || view === "experimental"
        ? []
        : AI_MODELS;
  const headings: Record<string, string> = {
    all: "All Models",
    current: "Current Model",
    prova: "Prova AI Models",
    hena: "Hena AI Models",
    "super-vision": "Super Visation AI Model",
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
        {view === "usage" && <p className="border-l-2 border-primary pl-3 py-1 text-sm text-muted-foreground">Per-model usage totals are not currently recorded, so this report is unavailable.</p>}
        {view === "experimental" && <p className="border-l-2 border-primary pl-3 py-1 text-sm text-muted-foreground">No separate experimental model catalogue is configured.</p>}
        {view === "comparison" && <p className="text-xs text-muted-foreground">Compare each model’s listed strength, speed, and description below.</p>}
        {visibleModels.map((m, i) => (
          <motion.button key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            onClick={() => { setActiveModel(m.id); setActive(m.id); toast({ title: `${m.emoji} ${m.name} চালু হলো`, description: m.power }); }}
            className={`w-full rainbow-border rounded-2xl bg-card p-3.5 flex items-start gap-3 text-left active:scale-[0.99] ${active === m.id ? "ring-2 ring-primary" : ""}`}>
            <span className="text-2xl">{m.emoji}</span>
            <span className="flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-[13px] font-black text-foreground">{m.name}</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full gradient-primary text-primary-foreground">{m.power}</span>
              </span>
              <span className="block text-[10.5px] text-muted-foreground leading-snug mt-0.5">{m.detail}</span>
              <span className="block text-[9.5px] text-primary font-semibold mt-1">⚡ {m.speed}</span>
            </span>
            {active === m.id && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
          </motion.button>
        ))}
      </div>
    </AppLayout>
  );
};

export default AiModelsPage;
