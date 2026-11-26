import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { AI_MODELS, getActiveModel, setActiveModel } from "@/data/aiModels";
import { useToast } from "@/hooks/use-toast";

const AiModelsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [active, setActive] = useState(() => getActiveModel().id);

  return (
    <AppLayout>
      <div className="header-dark px-5 pt-7 pb-6 rounded-b-3xl">
        <button onClick={() => navigate("/profile")} className="flex items-center gap-1 text-primary-foreground/85 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> Profile
        </button>
        <h1 className="text-base font-black text-primary-foreground">🤖 AI Model</h1>
        <p className="text-[10px] text-primary-foreground/70">৬টি মডেল — প্রত্যেকের আলাদা বিশেষ ক্ষমতা</p>
      </div>

      <div className="px-5 -mt-3 pb-8 space-y-2.5">
        {AI_MODELS.map((m, i) => (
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
