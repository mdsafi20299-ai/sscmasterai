import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, CheckCircle2, Copy, Download, GitCompare, Heart, MoreHorizontal, Plus, Share2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { addToAnswerCollection, answerTitle, removeAnswerByContent } from "@/lib/answerCollection";
import { CREDITS_PER_MESSAGE, parseChatCreditStatus, type ChatCreditStatus } from "@/lib/chatCredits";
import { downloadNote } from "@/lib/notes";
import { REVIEW_ACTIONS } from "@/data/codePrompts";

/** Like, Save, Download, Copy, Share and a three-dot menu with AI Answer Credits for one finished AI answer. */
const AnswerActions = ({ content, source, question, subject, questionType, onReview, onCompare, creditStatus, chargesCredits = true, onSaved }: {
  content: string; source: string; question?: string; subject?: string; questionType?: string;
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
  const handleSpeak = () => {
    try {
      const u = new SpeechSynthesisUtterance(content.replace(/[#*`>_~]/g, "").slice(0, 800));
      u.lang = "bn-BD"; window.speechSynthesis.speak(u);
    } catch {}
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
          <DropdownMenuItem className="flex items-center gap-2 text-xs" onSelect={handleSpeak}><Volume2 className="h-3.5 w-3.5" /> Speak</DropdownMenuItem>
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
