import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, CheckCircle2, ChevronDown, Copy, Download, GitCompare, Heart, MoreHorizontal, Plus, Share2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { addToAnswerCollection, answerTitle, removeAnswerByContent } from "@/lib/answerCollection";
import { CREDITS_PER_MESSAGE, parseChatCreditStatus, type ChatCreditStatus } from "@/lib/chatCredits";
import { downloadNote } from "@/lib/notes";
import { REVIEW_ACTIONS } from "@/data/codePrompts";
import { getAiSettings, speakSmart, stopSpeaking } from "@/lib/ssc-ai/text-to-speech";
import { loadChatSpeechGender, saveChatSpeechGender, splitChatSpeechSegments, type ChatSpeechGender } from "@/lib/chatSpeech";

/** Like, Save, Download, Copy, Share and a three-dot menu with AI Answer Credits for one finished AI answer. */
const AnswerActions = ({ content, source, question, subject, questionType, sessionId, onReview, onCompare, creditStatus, chargesCredits = true, onSaved }: {
  content: string; source: string; question?: string; subject?: string; questionType?: string; sessionId?: string;
  onReview?: (content: string, actionKey: string) => void;
  onCompare?: () => void;
  /** Server credit status from the page; when omitted, the menu loads it on open. */
  creditStatus?: ChatCreditStatus | null;
  /** False where the answer does not use the student's credits. */
  chargesCredits?: boolean;
  /** Extra step after a successful Save, such as keeping a Notes copy. */
  onSaved?: () => void;
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reviewMenu, setReviewMenu] = useState(false);
  const [speechGender, setSpeechGender] = useState<ChatSpeechGender | null>(() => loadChatSpeechGender(sessionId));
  const [genderChooserOpen, setGenderChooserOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechGeneration = useRef(0);
  useEffect(() => {
    setSpeechGender(loadChatSpeechGender(sessionId));
    setGenderChooserOpen(false);
    const syncSpeakerGender = (event: Event) => {
      const detail = (event as CustomEvent<{ sessionId?: string | null }>).detail;
      if (!detail || detail.sessionId === sessionId) setSpeechGender(loadChatSpeechGender(sessionId));
    };
    window.addEventListener("ssc-chat-speech-gender-changed", syncSpeakerGender);
    return () => window.removeEventListener("ssc-chat-speech-gender-changed", syncSpeakerGender);
  }, [sessionId]);
  const [loadedStatus, setLoadedStatus] = useState<ChatCreditStatus | null>(null);
  const status = creditStatus ?? loadedStatus;
  useEffect(() => {
    if (!menu || creditStatus !== undefined || loadedStatus) return;
    let active = true;
    void supabase.functions.invoke("chat", { body: { action: "credit-status" } })
      .then(({ data, error }) => { if (active && !error) setLoadedStatus(parseChatCreditStatus(data)); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [menu, creditStatus, loadedStatus]);

  const title = answerTitle(content);
  const collectionError = (error: unknown) => toast({
    title: "Profile-এ জমা হয়নি",
    description: error instanceof Error && error.message === "login_required" ? "লগইন করে আবার চেষ্টা করো।" : "পরে আবার চেষ্টা করো।",
    variant: "destructive",
  });
  const handleLike = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (liked) { await removeAnswerByContent("liked", content); setLiked(false); }
      else { await addToAnswerCollection("liked", { title, content, source, question, subject, questionType }); setLiked(true); toast({ title: "♥ Profile → AI Collection-এ Like জমা হয়েছে" }); }
    } catch (error) { collectionError(error); } finally { setBusy(false); }
  };
  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (saved) { await removeAnswerByContent("saved", content); setSaved(false); }
      else { await addToAnswerCollection("saved", { title, content, source, question, subject, questionType }); setSaved(true); onSaved?.(); toast({ title: "✅ Profile → AI Collection-এ সেভ হয়েছে", description: title }); }
    } catch (error) { collectionError(error); } finally { setBusy(false); }
  };
  const handleDownload = () => {
    downloadNote({ id: "tmp", title, content, source, createdAt: Date.now() });
    toast({ title: "⬇️ ডাউনলোড শুরু হয়েছে", description: "Profile → AI Collection-এও রাখা হলো।" });
    void addToAnswerCollection("downloaded", { title, content, source, question, subject, questionType }).catch(collectionError);
  };
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast({ title: "📋 কপি হয়েছে" });
    } catch {
      toast({ title: "কপি করা যায়নি", description: "ব্রাউজারের clipboard permission যাচাই করো।", variant: "destructive" });
    }
  };
  const handleShare = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: content });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await handleCopy();
  };
  const stopAnswerSpeech = () => {
    speechGeneration.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
  };
  const startAnswerSpeech = async (gender: ChatSpeechGender) => {
    const token = ++speechGeneration.current;
    stopSpeaking();
    setIsSpeaking(true);
    setGenderChooserOpen(false);
    const segments = splitChatSpeechSegments(content);
    try {
      for (const segment of segments) {
        if (token !== speechGeneration.current) return;
        const baseSettings = getAiSettings();
        const settings = {
          ...baseSettings,
          voiceGender: gender,
          voiceLanguage: segment.language,
          voicePersonaId: undefined,
          voiceSpeed: Math.min(1.2, Math.max(0.85, baseSettings.voiceSpeed)),
          voicePitch: gender === "female" ? 1.08 : 0.96,
        };
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          void speakSmart(segment.text, settings, { onEnd: finish, onUnavailable: finish })
            .then((provider) => { if (provider === "off") finish(); })
            .catch(finish);
        });
      }
    } finally {
      if (token === speechGeneration.current) setIsSpeaking(false);
    }
  };
  const handleSpeak = () => {
    if (isSpeaking) {
      stopAnswerSpeech();
      return;
    }
    if (!speechGender) {
      setGenderChooserOpen(true);
      return;
    }
    void startAnswerSpeech(speechGender);
  };
  const chooseSpeechGender = (gender: ChatSpeechGender) => {
    setSpeechGender(gender);
    saveChatSpeechGender(gender, sessionId);
    void startAnswerSpeech(gender);
  };
  return (
    <div className="mt-1.5 flex items-center gap-1.5 relative flex-nowrap">
      {onReview && (
        <Button type="button" size="icon-sm" variant="secondary" title="Review" aria-label="Review"
          onClick={() => setReviewMenu(v => !v)} className="h-7 w-7 shrink-0 rounded-full bg-primary/10 p-0 text-primary hover:bg-primary/15">
          <CheckCircle2 className="h-3.5 w-3.5" />
        </Button>
      )}
      {onCompare && (
        <Button type="button" size="icon-sm" variant="secondary" title="Compare" aria-label="Compare"
          onClick={onCompare} className="h-7 w-7 shrink-0 rounded-full p-0">
          <GitCompare className="h-3.5 w-3.5" />
        </Button>
      )}
      {genderChooserOpen && (
        <div role="dialog" aria-label="Speaker Mode" className="absolute bottom-10 right-0 z-40 w-56 rounded-2xl border border-border bg-card p-3 shadow-elevated">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold text-foreground">Speaker Mode</p>
            <button type="button" aria-label="Close speaker selection" onClick={() => setGenderChooserOpen(false)} className="rounded-full p-1 text-muted-foreground hover:bg-muted">×</button>
          </div>
          <p className="mb-3 text-[11px] leading-5 text-muted-foreground">বাংলা ও English—দুই ভাষাই মূল ভাষায় পড়ে শোনাবে। কণ্ঠ বেছে নাও।</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="sm" variant={speechGender === "male" ? "default" : "outline"} onClick={() => chooseSpeechGender("male")}>♂ Male</Button>
            <Button type="button" size="sm" variant={speechGender === "female" ? "default" : "outline"} onClick={() => chooseSpeechGender("female")}>♀ Female</Button>
          </div>
        </div>
      )}
      {reviewMenu && onReview && (
        <div className="absolute left-0 bottom-9 z-30 bg-card border border-border rounded-xl shadow-elevated py-1.5 min-w-[190px]">
          <p className="px-3 py-1 text-[10px] font-bold text-muted-foreground">কী ঠিক করতে চাও?</p>
          {REVIEW_ACTIONS.map((a) => (
            <button key={a.key} onClick={() => { setReviewMenu(false); onReview(content, a.key); }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-muted">{a.label}</button>
          ))}
        </div>
      )}

      <Button type="button" size="icon-sm" variant="secondary" title="Like" aria-label="Like"
        onClick={() => void handleLike()} aria-pressed={liked} className={`h-7 w-7 shrink-0 rounded-full p-0 ${liked ? "bg-primary/15 text-primary hover:bg-primary/20" : ""}`}>
        <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
      </Button>
      <Button type="button" size="icon-sm" variant="secondary" title="Save" aria-label="Save"
        onClick={() => void handleSave()} aria-pressed={saved} className={`h-7 w-7 shrink-0 rounded-full p-0 ${saved ? "bg-primary/15 text-primary hover:bg-primary/20" : ""}`}>
        <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
      </Button>
      <Button type="button" size="icon-sm" variant="secondary" title="Download" aria-label="Download"
        onClick={handleDownload} className="h-7 w-7 shrink-0 rounded-full p-0">
        <Download className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" size="icon-sm" variant="secondary" title="Copy answer" aria-label="AI উত্তর কপি করো"
        onClick={() => void handleCopy()} className="h-7 w-7 shrink-0 rounded-full p-0">
        <Copy className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" size="icon-sm" variant="secondary" title="Share answer" aria-label="AI উত্তর শেয়ার করো"
        onClick={() => void handleShare()} className="h-7 w-7 shrink-0 rounded-full p-0">
        <Share2 className="h-3.5 w-3.5" />
      </Button>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button type="button" size="icon-sm" variant="secondary" title={isSpeaking ? "Stop reading" : "Read answer aloud"} aria-label={isSpeaking ? "পড়া বন্ধ করো" : "উত্তর পড়ে শোনাও"}
          aria-pressed={isSpeaking} onClick={handleSpeak} className={`h-7 w-7 rounded-full p-0 ${isSpeaking ? "bg-primary/15 text-primary" : ""}`}>
          <Volume2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon-sm" variant="ghost" title="কণ্ঠ পরিবর্তন: Male / Female" aria-label="কণ্ঠ পরিবর্তন করো" aria-expanded={genderChooserOpen}
          onClick={() => setGenderChooserOpen((open) => !open)} className="h-6 w-5 rounded-full p-0">
          <ChevronDown className="h-3 w-3" />
        </Button>
      </div>
      <DropdownMenu open={menu} onOpenChange={setMenu}>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="icon-sm" variant="secondary" title="More actions" aria-label="More actions" className="h-7 w-7 shrink-0 rounded-full p-0">
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent aria-label="উত্তরের আরও অপশন" align="end" collisionPadding={12} className="min-w-[220px] rounded-xl">
          <section aria-label="AI Answer Credits" className="mb-1 rounded-lg bg-primary/10 px-2.5 py-2">
            <p className="text-[11px] font-bold text-foreground">AI Answer Credits</p>
            <p className="text-[11px] text-muted-foreground">
              {!chargesCredits
                ? "এই উত্তরে তোমার credit কাটা হয় না"
                : status?.premium
                  ? "Premium · উত্তরে credit লাগে না"
                  : `প্রতি উত্তর ${status?.credits_per_message ?? CREDITS_PER_MESSAGE} credit · ব্যর্থ হলে কাটা হয় না`}
            </p>
            {!status?.premium && (
              <p className="text-[11px] font-semibold text-foreground">
                বাকি: {typeof status?.remaining === "number" ? Math.max(0, status.remaining) + (status.purchased_remaining ?? 0) : "—"} credit
              </p>
            )}
          </section>
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={() => navigate("/subscription?tab=ai-credits#credit-packages")}><Plus className="h-3.5 w-3.5" /> Credit কেনো</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={() => setGenderChooserOpen(true)}><Volume2 className="h-3.5 w-3.5" /> Speaker Mode · {speechGender === "male" ? "Male" : speechGender === "female" ? "Female" : "Choose voice"}</DropdownMenuItem>
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={() => void handleCopy()}><Copy className="h-3.5 w-3.5" /> Copy</DropdownMenuItem>
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={() => void handleShare()}><Share2 className="h-3.5 w-3.5" /> Share</DropdownMenuItem>
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={handleDownload}><Download className="h-3.5 w-3.5" /> Download</DropdownMenuItem>
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={() => navigate("/profile/ai-collection")}><Bookmark className="h-3.5 w-3.5" /> AI Collection খোলো</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default AnswerActions;
