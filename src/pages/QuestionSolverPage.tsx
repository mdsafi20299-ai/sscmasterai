import { MAX_CHAT_IMAGES, mergeChatImages, shrinkImageFile } from "@/lib/chatImages";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import SafeMarkdown from "@/components/SafeMarkdown";
import AnswerActions from "@/components/AnswerActions";
import { ArrowLeft, ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useTrial } from "@/contexts/TrialContext";
import { supabase } from "@/integrations/supabase/client";
import { validateQuestionImage } from "@/lib/questionSolver";
import { pickedModelField } from "@/data/aiModels";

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
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [incomplete, setIncomplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  const chooseImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (selected.length === 0) return;
    const invalid = selected.find((file) => validateQuestionImage(file).valid === false);
    if (invalid) {
      const validation = validateQuestionImage(invalid);
      setError(validation.valid === false && validation.reason === "unsupported_type" ? "JPG, PNG বা WebP ছবি বেছে নাও।" : "প্রতিটি ছবি ৩ MB-এর কম হতে হবে।");
      return;
    }
    const { images: merged, dropped } = mergeChatImages(images, selected);
    setError(dropped > 0 ? `একসাথে সর্বোচ্চ ${MAX_CHAT_IMAGES}টি ছবি; বাড়তি ছবি বাদ দেওয়া হয়েছে।` : "");
    setImages(merged);
  };

  const solve = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    if (!user) {
      setError("প্রশ্ন সমাধান করতে আগে Login করো।");
      return;
    }
    const cleanQuestion = question.trim();
    if (!cleanQuestion && images.length === 0) {
      setError("প্রশ্ন লিখো অথবা একটি ছবি যোগ করো।");
      return;
    }
    if (!requireAccess()) return;

    setLoading(true);
    setError("");
    setAnswer("");
    setIncomplete(false);
    try {
      const imageList = await Promise.all(images.map((file) => images.length > 1 ? shrinkImageFile(file) : readAsDataUrl(file)));
      const { data, error: invokeError } = await supabase.functions.invoke<unknown>("solve-question", {
        body: { question: cleanQuestion, images: imageList, ...pickedModelField() },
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
                multiple
                onChange={chooseImage}
                className="sr-only"
                aria-label="প্রশ্নের ছবি বেছে নাও"
              />
              <span className="text-[10px] text-muted-foreground">{question.length}/8000</span>
            </div>
          </div>

          {images.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-2.5">
              <div className="flex flex-wrap gap-2">
                {images.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="relative">
                    {previewUrls[index] && <img src={previewUrls[index]} alt={`প্রশ্নের ছবি ${index + 1}`} className="h-16 w-16 rounded-lg object-cover" />}
                    <Button type="button" variant="destructive" size="icon" aria-label={`ছবি ${index + 1} সরাও`} onClick={() => setImages(images.filter((_, i) => i !== index))} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full">
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">{images.length}/{MAX_CHAT_IMAGES} ছবি · শুধু সমাধানের জন্য পাঠানো হবে।</p>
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
            <SafeMarkdown className="prose prose-sm max-w-none break-words text-foreground dark:prose-invert">{answer}</SafeMarkdown>
            {!incomplete && <AnswerActions content={answer} source="AI প্রশ্ন সমাধান" questionType="প্রশ্ন সমাধান" chargesCredits={false} />}
          </section>
        )}
      </div>
    </AppLayout>
  );
};

export default QuestionSolverPage;