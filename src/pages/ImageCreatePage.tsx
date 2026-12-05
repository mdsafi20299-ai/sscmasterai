import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Download, Sparkles, Wand2, Bookmark } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { saveNote } from "@/lib/notes";
import { supabase } from "@/integrations/supabase/client";

const GEN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`;

const PRESETS = [
  "একটি ফিউচারিস্টিক শহর রাতের আকাশে নিয়ন আলোয়",
  "একজন বাঙালি ছাত্র বই পড়ছে সূর্যাস্তের আলোয়",
  "স্পেসে উড়ন্ত একটি চা-এর কাপ, ছবি বাস্তবধর্মী",
  "3D cartoon robot teacher with a chalkboard",
  "Cyberpunk anime girl holding a glowing SSC book",
  "Minimalist logo for an AI education app, gradient blue-purple",
];

const ImageCreatePage = () => {
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const generate = async (p?: string) => {
    const finalPrompt = (p ?? prompt).trim();
    if (!finalPrompt) return;
    setLoading(true);
    setImage(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast({ title: "লগইন করো", description: "ছবি বানাতে অ্যাকাউন্ট দরকার।", variant: "destructive" }); return; }
      const res = await fetch(GEN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ prompt: finalPrompt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 429) toast({ title: "Rate limit", description: "একটু পরে আবার চেষ্টা করো", variant: "destructive" });
        else if (res.status === 402) toast({ title: "Credit শেষ", description: "Workspace-এ credit যোগ করো", variant: "destructive" });
        else toast({ title: "Image তৈরি করা যায়নি", description: err.error || "Try again", variant: "destructive" });
        return;
      }
      const data = await res.json();
      setImage(data.image);
    } catch (e) {
      toast({ title: "Network ত্রুটি", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const download = () => {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image;
    a.download = `ssc-ai-image-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast({ title: "⬇️ Download শুরু হয়েছে" });
  };

  const saveToNotes = () => {
    if (!image) return;
    saveNote({ title: prompt.slice(0, 60) || "AI Image", content: `![image](${image})\n\nPrompt: ${prompt}`, source: "Image Create" });
    toast({ title: "✅ Profile Notes-এ সেভ হয়েছে" });
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-2 text-primary-foreground">
          <Wand2 className="w-5 h-5" />
          <h1 className="text-lg font-bold">🎨 AI Image Create</h1>
        </div>
        <p className="text-[11px] text-primary-foreground/85 mt-1">যা কল্পনা করো, লিখে দাও — AI ছবি বানিয়ে দেবে।</p>
      </div>

      <div className="px-5 -mt-4 pb-24 space-y-4">
        <div className="rgb-glow rounded-2xl">
          <div className="bg-card rounded-2xl p-3 border border-border/60">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="যেকোনো ছবির বিবরণ লেখো... (Bangla / English)"
              className="w-full bg-transparent text-sm outline-none resize-none text-foreground placeholder:text-muted-foreground"
            />
            <div className="flex items-center justify-between mt-1">
              <span className="text-[10px] text-muted-foreground">Powered by Gemini 3.1 Flash Image</span>
              <button
                onClick={() => generate()}
                disabled={loading || !prompt.trim()}
                className="gradient-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Generate
              </button>
            </div>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-muted-foreground mb-2 px-1">💡 আইডিয়া</p>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => { setPrompt(p); generate(p); }}
                className="shrink-0 max-w-[220px] text-left text-[11px] px-3 py-2 rounded-xl bg-card border border-border/60 active:scale-95"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-[300px] rounded-2xl bg-card border border-border/60 p-3 flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-xs">ছবি তৈরি হচ্ছে...</p>
            </div>
          ) : image ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full">
              <img src={image} alt="Generated" className="w-full rounded-xl" />
              <p role="status" className="mt-2 text-xs text-muted-foreground">100% · ছবি তৈরি সম্পূর্ণ</p>
              <div className="mt-3 flex gap-2">
                <button onClick={download} className="flex-1 bg-primary text-primary-foreground text-xs font-bold px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-95">
                  <Download className="w-4 h-4" /> Download
                </button>
                <button onClick={saveToNotes} className="flex-1 bg-muted text-foreground text-xs font-bold px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-95">
                  <Bookmark className="w-4 h-4" /> Save to Notes
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground py-16">
              <Wand2 className="w-8 h-8" />
              <p className="text-xs">তোমার প্রথম ছবি এখানে দেখাবে</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default ImageCreatePage;
