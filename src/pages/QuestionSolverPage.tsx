import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useTrial } from "@/contexts/TrialContext";
import { supabase } from "@/integrations/supabase/client";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const readAsDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("image_read_failed"));
  reader.onerror = () => reject(new Error("image_read_failed"));
  reader.readAsDataURL(file);
});

const QuestionSolverPage = () => {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const { user, setIsGuest } = useAuth();
  const { requireAccess } = useTrial();
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [incomplete, setIncomplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const chooseImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!selected) return;
    if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
      setError("JPG, PNG বা WebP ছবি বেছে নাও।");
      return;
    }
    if (selected.size > MAX_IMAGE_BYTES) {
      setError("ছবিটি ৩ MB-এর কম হতে হবে।");
      return;
    }
    setError("");
    setImage(selected);
  };

  const solve = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    if (!user) {
      setError("প্রশ্ন সমাধান করতে আগে Login করো।");
      return;
    }
    const cleanQuestion = question.trim();
    if (!cleanQuestion && !image) {
      setError("প্রশ্ন লিখো অথবা একটি ছবি যোগ করো।");
      return;
    }
    if (!requireAccess()) return;

    setLoading(true);
    setError("");
    setAnswer("");
    setIncomplete(false);
    try {
      const imageData = image ? await readAsDataUrl(image) : null;
      const { data, error: invokeError } = await supabase.functions.invoke<unknown>("solve-question", {
        body: { question: cleanQuestion, imageData },
      });
      if (invokeError) throw invokeError;
      if (!data || typeof data !== "object" || !("answer" in data) || typeof data.answer !== "string") {
        throw new Error("invalid_solver_response");
      }
      setAnswer(data.answer);
      setIncomplete("incomplete" in data && data.incomplete === true);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "";
      setError(message.includes("402") || message.includes("credits")
        ? "AI ব্যবহার করার ক্রেডিট শেষ হয়েছে। পরে আবার চেষ্টা করো।"
        : "সমাধান তৈরি করা যায়নি। প্রশ্নটি রেখে আবার চেষ্টা করো।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="header-dark flex items-center gap-3 rounded-b-2xl px-4 py-5">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 shrink-0 rounded-lg bg-primary-foreground/15 text-primary-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-extrabold text-primary-foreground">AI প্রশ্ন সমাধান</h1>
          <p className="text-[10px] text-primary-foreground/75">SSC · ধাপে ধাপে বাংলা ব্যাখ্যা</p>
        </div>
      </div>

      <div className="space-y-4 px-4 py-4 pb-8">
        {!user && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
            <p className="text-xs leading-relaxed text-foreground">প্রশ্ন সমাধান করতে Login করো।</p>
            <Button type="button" size="sm" onClick={() => setIsGuest(false)} className="shrink-0 rounded-lg">Login</Button>
          </div>
        )}

        <form onSubmit={solve} className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-3 shadow-card">
            <label htmlFor="solver-question" className="mb-2 block text-sm font-bold text-foreground">প্রশ্ন লিখো</label>
            <Textarea
              id="solver-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="প্রশ্নটি এখানে লিখো…"
              maxLength={8000}
              rows={5}
              className="resize-y border-0 bg-muted/40 text-sm shadow-none focus-visible:ring-1"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} className="rounded-lg">
                <ImagePlus className="h-4 w-4" /> ছবি যোগ করো
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={chooseImage}
                className="sr-only"
                aria-label="প্রশ্নের ছবি বেছে নাও"
              />
              <span className="text-[10px] text-muted-foreground">{question.length}/8000</span>
            </div>
          </div>

          {previewUrl && image && (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-2.5">
              <img src={previewUrl} alt="প্রশ্নের ছবির preview" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1 pt-1">
                <p className="truncate text-xs font-semibold text-foreground">{image.name}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">ছবিটি শুধু সমাধানের জন্য পাঠানো হবে।</p>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="ছবি সরাও" onClick={() => setImage(null)} className="h-8 w-8 shrink-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <Button type="submit" disabled={loading || !user} aria-busy={loading} className="w-full rounded-xl py-5 font-bold">
            {loading ? <><LoaderCircle className="h-4 w-4 animate-spin" />সমাধান তৈরি হচ্ছে…</> : <><Sparkles className="h-4 w-4" />ধাপে ধাপে সমাধান দেখো</>}
          </Button>
          <p className="text-center text-[10px] leading-relaxed text-muted-foreground">উত্তর তৈরিতে AI ব্যবহৃত হবে এবং workspace credits লাগতে পারে। প্রশ্ন বা ছবি অ্যাপে সংরক্ষণ করা হয় না।</p>
        </form>

        {error && <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs leading-relaxed text-destructive">{error}</p>}

        {answer && (
          <section aria-label="সমাধান" className="rounded-xl border border-border bg-card p-4 shadow-card">
            <div className="mb-3 flex items-center gap-2 border-b border-border pb-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">ধাপে ধাপে সমাধান</h2>
            </div>
            {incomplete && <p className="mb-3 text-xs text-muted-foreground">উত্তরটি আংশিক হতে পারে। প্রয়োজনে আবার চেষ্টা করো।</p>}
            <div className="prose prose-sm max-w-none break-words text-foreground dark:prose-invert">
              <ReactMarkdown>{answer}</ReactMarkdown>
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  );
};

export default QuestionSolverPage;