import { MAX_CHAT_IMAGES, mergeChatImages, shrinkImageFile } from "@/lib/chatImages";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bot, Camera, Copy, Download, ExternalLink, FileUp, Loader2, Share2, Sparkles, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  CHAT_COMMAND_GROUPS,
  getChatCommandCategoryPath,
  getChatCommandDestination,
  type ChatCommandAction,
} from "@/components/ChatCommandMenu";
import {
  duplicateChat,
  exportChat,
  getChat,
  moveChatToDeleted,
  permanentlyDeleteChat,
  renameChat,
  toggleArchived,
  toggleFavorite,
  togglePinned,
  toggleSaved,
} from "@/lib/chatHistory";
import { saveNote } from "@/lib/notes";
import { setPendingChatUpload, validateChatUpload, type PendingChatUpload } from "@/lib/chatUploadTransfer";
import { readColorMode, saveColorMode } from "@/lib/colorMode";

const ChatCommandDestinationPage = () => {
  const { groupId = "", itemId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signOut } = useAuth();
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const promptImageRef = useRef<HTMLInputElement>(null);
  const promptFileRef = useRef<HTMLInputElement>(null);
  const [imageAttachment, setImageAttachment] = useState<Extract<PendingChatUpload, { kind: "image" }> | null>(null);
  const entry = getChatCommandDestination(groupId, itemId);
  const sessionId = searchParams.get("session") || "";
  const currentChat = useMemo(() => sessionId ? getChat(sessionId) : null, [sessionId]);
  const group = entry && !entry.shortcut ? CHAT_COMMAND_GROUPS[entry.groupIndex] : undefined;
  const Icon = group?.icon || Bot;
  const action = entry?.item.action;

  const openChat = (values: Record<string, string> = {}) => {
    const params = new URLSearchParams({ mode: "ask" });
    if (sessionId) params.set("session", sessionId);
    Object.entries(values).forEach(([key, value]) => params.set(key, value));
    navigate(`/chat?${params.toString()}`);
  };

  const goBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (typeof historyState?.idx === "number" && historyState.idx > 0) navigate(-1);
    else navigate(sessionId ? `/chat?session=${encodeURIComponent(sessionId)}` : "/chat");
  };

  const startPrompt = () => {
    if (!action || action.type !== "prompt") return;
    const prompt = details.trim()
      ? `${action.prompt}\n\nঅতিরিক্ত তথ্য:\n${details.trim()}`
      : action.prompt;
    const request = { q: prompt, run: crypto.randomUUID() };
    if (imageAttachment) {
      setPendingChatUpload(imageAttachment);
      openChat({ ...request, action: "attach-upload" });
    } else openChat(request);
  };

  const readImageUploads = async (files: File[]): Promise<Extract<PendingChatUpload, { kind: "image" }> | null> => {
    const valid = files.filter((file) => validateChatUpload(file, "image").valid);
    const { images, dropped } = mergeChatImages([], valid);
    if (dropped > 0 || valid.length < files.length) toast({ title: `Up to ${MAX_CHAT_IMAGES} photos at once`, description: "Extra or unsupported photos were left out." });
    if (images.length === 0) return null;
    try {
      const urls = await Promise.all(images.map((file) => shrinkImageFile(file)));
      return { kind: "image", dataUrl: urls[0], name: images[0].name, extraDataUrls: urls.slice(1) };
    } catch {
      toast({ title: "Could not read the file", variant: "destructive" });
      return null;
    }
  };

  const attachPromptFile = (event: ChangeEvent<HTMLInputElement>, kind: "image" | "file") => {
    const files = Array.from(event.currentTarget.files ?? []);
    if (kind === "image" && files.length > 1) {
      event.currentTarget.value = "";
      void readImageUploads(files).then((upload) => { if (upload) setImageAttachment(upload); });
      return;
    }
    const file = files[0];
    if (!file) return;
    const validation = validateChatUpload(file, kind);
    if (!validation.valid) {
      toast({ title: validation.reason === "too_large" ? "File too large" : "Unsupported file type", description: kind === "image" ? "Choose an image under 5 MB." : "Choose a supported text file under 2 MB.", variant: "destructive" });
      event.currentTarget.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => toast({ title: "Could not read the file", variant: "destructive" });
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      if (kind === "image") setImageAttachment({ kind, dataUrl: reader.result, name: file.name });
      else setDetails((previous) => `${previous}\n\n[File: ${file.name}]\n${reader.result?.toString().slice(0, 6000) || ""}`.trim());
    };
    if (kind === "image") reader.readAsDataURL(file);
    else reader.readAsText(file);
    event.currentTarget.value = "";
  };

  const applyChatOperation = () => {
    if (!entry || !action || action.type !== "chat-operation") return;
    if (!currentChat) {
      toast({ title: "কোনো সক্রিয় চ্যাট নেই", description: "AI Chat-এ একটি কথোপকথন খুলে আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    switch (action.operation) {
      case "save":
        saveNote({
          title: currentChat.title,
          content: currentChat.messages.map((message) => `${message.role === "user" ? "You" : "SSC Master AI"}:\n${message.content}`).join("\n\n"),
          source: "AI Chat",
        });
        toast({ title: "চ্যাটটি Notes-এ সংরক্ষিত হয়েছে" });
        navigate("/notes?view=saved-messages");
        return;
      case "pin":
        togglePinned(currentChat.id);
        toast({ title: currentChat.pinned ? "চ্যাটটি আনপিন করা হয়েছে" : "চ্যাটটি পিন করা হয়েছে" });
        navigate("/chat-history?view=pinned");
        return;
      case "favorite":
        toggleFavorite(currentChat.id);
        toast({ title: currentChat.favorite ? "ফেভারিট থেকে সরানো হয়েছে" : "ফেভারিটে যোগ হয়েছে" });
        navigate("/chat-history?view=favorites");
        return;
      case "archive":
        toggleArchived(currentChat.id);
        toast({ title: currentChat.archived ? "চ্যাটটি ফিরিয়ে আনা হয়েছে" : "চ্যাটটি আর্কাইভ হয়েছে" });
        navigate(currentChat.archived ? "/chat-history?view=all" : "/chat-history?view=archived");
        return;
      case "duplicate": {
        const duplicate = duplicateChat(currentChat.id);
        if (duplicate) navigate(`/chat?session=${encodeURIComponent(duplicate.id)}`);
        return;
      }
      case "delete":
        if (window.confirm("চ্যাটটি Deleted Chats-এ সরানো হবে। চালিয়ে যাবে?")) {
          moveChatToDeleted(currentChat.id);
          navigate("/chat-history?view=deleted");
        }
        return;
      case "rename":
        if (!details.trim()) {
          toast({ title: "নতুন নাম লিখো", variant: "destructive" });
          return;
        }
        renameChat(currentChat.id, details);
        toast({ title: "চ্যাটের নাম বদলানো হয়েছে" });
        navigate(`/chat?session=${encodeURIComponent(currentChat.id)}`);
        return;
      case "clear":
        if (window.confirm("এই চ্যাটটি স্থায়ীভাবে মুছে নতুন চ্যাট শুরু হবে। চালিয়ে যাবে?")) {
          permanentlyDeleteChat(currentChat.id);
          navigate("/chat");
        }
    }
  };

  const copyCurrentChat = async () => {
    const text = currentChat?.messages.map((message) => `${message.role === "user" ? "You" : "SSC Master AI"}:\n${message.content}`).join("\n\n") || "";
    if (!text) {
      toast({ title: "কপি করার মতো চ্যাট নেই", variant: "destructive" });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "চ্যাট কপি হয়েছে" });
    } catch {
      toast({ title: "কপি করা যায়নি", description: "ব্রাউজারের clipboard permission দরকার।", variant: "destructive" });
    }
  };

  const shareCurrentChat = async (label: string) => {
    if (!currentChat) {
      toast({ title: "কোনো সক্রিয় চ্যাট নেই", variant: "destructive" });
      return;
    }
    if (label.toLowerCase().includes("image")) {
      toast({ title: "Image sharing unavailable", description: "এই browser flow-তে image file sharing যুক্ত নেই।", variant: "destructive" });
      return;
    }
    const answer = [...currentChat.messages].reverse().find((message) => message.role === "assistant")?.content;
    const text = label.toLowerCase().includes("answer") ? answer || "" : currentChat.messages.map((message) => `${message.role}: ${message.content}`).join("\n\n");
    if (!text) {
      toast({ title: "শেয়ার করার মতো উত্তর নেই", variant: "destructive" });
      return;
    }
    try {
      if (navigator.share) await navigator.share({ title: currentChat.title, text });
      else await navigator.clipboard.writeText(text);
    } catch {
      toast({ title: "শেয়ার করা যায়নি", description: "এই browser-এ share বা clipboard permission চালু নেই।", variant: "destructive" });
    }
  };

  const runTheme = (value: "light" | "dark" | "auto") => {
    saveColorMode(value === "auto" ? readColorMode() : value);
    toast({ title: `${value} theme চালু হয়েছে` });
  };

  if (!entry || !action) {
    return (
      <AppLayout>
        <div className="px-5 py-10 text-center">
          <h1 className="text-base font-bold text-foreground">Menu destination not found</h1>
          <Button className="mt-4" onClick={() => navigate("/chat")}>Back to chat</Button>
        </div>
      </AppLayout>
    );
  }

  const isPrivacyModeUnavailable = action.type === "prompt" && /temporary|incognito/i.test(entry.item.label);
  const isTextExport = action.type === "download" && !/pdf|document/i.test(entry.item.label);
  const unavailableMessage = entry.groupLabel === "Screen Assistant"
    ? "Screen capture is not connected in this app. No screen data is read or uploaded."
    : entry.groupLabel === "Usage & Activity"
      ? "Usage counters are not collected for this feature, so there is no reliable activity report to show."
      : entry.groupLabel === "Memory"
        ? "Persistent conversation memory is not connected. Only the existing profile preferences are saved."
        : entry.groupLabel === "Saved Items"
          ? "This item type does not have a dedicated storage library yet. Existing chats, notes, and saved answers remain available in their own pages."
          : entry.groupLabel === "Voice & Audio"
            ? "Only the browser voice input and read-aloud controls in AI Chat are connected; this standalone setting is unavailable."
            : "This option does not have a connected screen or service yet. No action was performed.";

  return (
    <AppLayout>
      <header className="header-dark px-5 pt-5 pb-5">
        <Button variant="ghost" size="sm" onClick={goBack} className="h-8 px-2 mb-3 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary-foreground/10 flex items-center justify-center"><Icon className="w-5 h-5 text-primary-foreground" /></div>
          <div className="min-w-0">
            {entry.groupIndex >= 0 && <Button variant="ghost" size="sm" onClick={() => navigate(getChatCommandCategoryPath(entry.groupIndex, sessionId))} className="h-6 px-1 text-[11px] text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground">{entry.groupLabel}</Button>}
            <h1 className="text-lg font-bold text-primary-foreground break-words">{entry.item.label}</h1>
          </div>
        </div>
      </header>

      <main className="px-5 py-5 space-y-5 pb-28">
        {action.type === "prompt" && !isPrivacyModeUnavailable && (
          <section className="space-y-4">
            <div className="flex items-start gap-3 border-b border-border pb-4">
              <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-foreground">{entry.item.label} workspace</h2>
                <p className="text-xs leading-relaxed text-muted-foreground mt-1">{action.prompt}</p>
              </div>
            </div>
            <label className="block space-y-2">
              <span className="text-xs font-semibold text-foreground">Your task or details</span>
              <Textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={5} placeholder="Add the question, source text, code, or context for this task." />
            </label>
            <div className="flex flex-wrap gap-2">
              <input ref={promptImageRef} type="file" accept="image/*" multiple aria-label="Attach an image to this AI task" className="sr-only" onChange={(event) => attachPromptFile(event, "image")} />
              <input ref={promptFileRef} type="file" accept=".txt,.md,.json,.csv,.js,.ts,.py,.html,.css" aria-label="Attach a text file to this AI task" className="sr-only" onChange={(event) => attachPromptFile(event, "file")} />
              <Button variant="outline" size="sm" onClick={() => promptImageRef.current?.click()}><FileUp className="w-4 h-4 mr-2" /> Attach image</Button>
              <Button variant="outline" size="sm" onClick={() => promptFileRef.current?.click()}><FileUp className="w-4 h-4 mr-2" /> Attach text file</Button>
            </div>
            {imageAttachment && <div className="flex items-center justify-between gap-2 border-b border-border py-2 text-xs text-muted-foreground"><span className="truncate">Image: {imageAttachment.extraDataUrls?.length ? `${1 + imageAttachment.extraDataUrls.length} photos` : imageAttachment.name}</span><Button variant="ghost" size="icon" aria-label="Remove image" onClick={() => setImageAttachment(null)} className="h-8 w-8"><X className="w-4 h-4" /></Button></div>}
            <Button onClick={startPrompt} className="w-full">
              <Sparkles className="w-4 h-4 mr-2" /> Continue to AI Chat
            </Button>
          </section>
        )}

        {action.type === "toggle" && (
          <section className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {action.key === "web" ? "Open AI Chat with web-search mode enabled." : action.key === "code" ? "Open AI Chat with coding mode enabled." : action.key === "voice" ? "Open AI Chat and start browser voice input." : "Open the model selector in AI Chat to choose a model."}
            </p>
            <Button onClick={() => openChat({ action: action.key })} className="w-full"><ArrowRight className="w-4 h-4 mr-2" /> Open in AI Chat</Button>
          </section>
        )}

        {action.type === "upload" && (
          <section className="space-y-4">
            <div className="flex items-start gap-3 border-b border-border pb-4">
              <FileUp className="w-5 h-5 text-primary shrink-0" />
              <p className="text-sm text-muted-foreground">{action.kind === "camera" ? "Capture an image for analysis. It will be handed to the existing AI Chat upload flow." : action.kind === "file" ? "Choose a supported text file; up to 6,000 characters are added to the chat input." : "Choose an image and continue in AI Chat for analysis."}</p>
            </div>
            <input
              ref={uploadRef}
              type="file"
              accept={action.kind === "file" ? ".txt,.md,.json,.csv,.js,.ts,.py,.html,.css" : "image/*"}
              capture={action.kind === "camera" ? "environment" : undefined}
              multiple={action.kind !== "file" && action.kind !== "camera"}
              aria-label={action.kind === "file" ? "Choose a text file" : "Choose an image"}
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? []);
                const file = files[0];
                if (!file) return;
                const kind = action.kind === "file" ? "file" : "image";
                if (kind === "image" && files.length > 1) {
                  event.currentTarget.value = "";
                  void readImageUploads(files).then((upload) => { if (upload) { setPendingChatUpload(upload); openChat({ action: "attach-upload" }); } });
                  return;
                }
                const validation = validateChatUpload(file, kind);
                if (!validation.valid) {
                  toast({ title: validation.reason === "too_large" ? "File too large" : "Unsupported file type", description: kind === "image" ? "Choose an image under 5 MB." : "Choose a supported text file under 2 MB.", variant: "destructive" });
                  event.currentTarget.value = "";
                  return;
                }
                const reader = new FileReader();
                reader.onerror = () => toast({ title: "Could not read the file", variant: "destructive" });
                reader.onload = () => {
                  if (typeof reader.result !== "string") return;
                  if (kind === "image") setPendingChatUpload({ kind, dataUrl: reader.result, name: file.name });
                  else setPendingChatUpload({ kind, text: reader.result.slice(0, 6000), name: file.name });
                  openChat({ action: "attach-upload" });
                };
                if (kind === "image") reader.readAsDataURL(file);
                else reader.readAsText(file);
                event.currentTarget.value = "";
              }}
            />
            <Button onClick={() => uploadRef.current?.click()} className="w-full">
              {action.kind === "camera" ? <><Camera className="w-4 h-4 mr-2" /> Open Camera</> : <><FileUp className="w-4 h-4 mr-2" /> Choose {action.kind === "file" ? "File" : "Image"}</>}
            </Button>
          </section>
        )}

        {action.type === "new-chat" && (
          <section className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">Start a fresh AI Chat. Your current conversation remains in chat history.</p>
            <Button onClick={() => navigate("/chat")} className="w-full"><Bot className="w-4 h-4 mr-2" /> Start New Chat</Button>
          </section>
        )}

        {action.type === "chat-operation" && (
          <section className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">{currentChat ? `Current conversation: ${currentChat.title}` : "No saved conversation is attached to this screen."}</p>
            {!currentChat && <Button variant="outline" onClick={() => navigate("/chat")} className="w-full">Open AI Chat</Button>}
            {action.operation === "rename" && currentChat && <Input value={details || currentChat.title} onChange={(event) => setDetails(event.target.value)} aria-label="New conversation name" />}
            <Button onClick={applyChatOperation} disabled={!currentChat} className="w-full">{entry.item.label}</Button>
          </section>
        )}

        {action.type === "download" && (
          <section className="space-y-4">
            {isTextExport ? (
              <>
                <p className="text-sm text-muted-foreground">The current conversation will be downloaded as a plain-text `.txt` file.</p>
                <Button disabled={!currentChat} onClick={() => currentChat && exportChat(currentChat)} className="w-full"><Download className="w-4 h-4 mr-2" /> Download text chat</Button>
                {!currentChat && <p className="text-xs text-muted-foreground">Open a conversation first; no chat is attached to this link.</p>}
              </>
            ) : (
              <UnavailableMessage message="PDF and document exports are not connected. This option will not download a mislabeled text file." />
            )}
          </section>
        )}

        {action.type === "copy" && (
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">Copy the current conversation as plain text.</p>
            <Button disabled={!currentChat} onClick={copyCurrentChat} className="w-full"><Copy className="w-4 h-4 mr-2" /> Copy chat text</Button>
          </section>
        )}

        {action.type === "share" && (
          <section className="space-y-4">
            {entry.item.label.toLowerCase().includes("image") ? (
              <UnavailableMessage message="Sharing image files is not supported in this browser flow. No image will be converted or sent." />
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Share {entry.item.label.toLowerCase().includes("answer") ? "the latest AI answer" : "the current conversation"} using the browser's share sheet, or copy it when sharing is unavailable.</p>
                <Button disabled={!currentChat} onClick={() => void shareCurrentChat(entry.item.label)} className="w-full"><Share2 className="w-4 h-4 mr-2" /> Share text</Button>
              </>
            )}
          </section>
        )}

        {action.type === "logout" && (
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">Sign out of the current account on this device.</p>
            <Button variant="destructive" disabled={busy} onClick={() => {
              setBusy(true);
              void signOut().then(() => navigate("/")).finally(() => setBusy(false));
            }} className="w-full">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sign out"}</Button>
          </section>
        )}

        {action.type === "theme" && (
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">Apply this appearance setting across the app.</p>
            <Button onClick={() => runTheme(action.value)} className="w-full">Apply {action.value} mode</Button>
          </section>
        )}

        {action.type === "navigate" && (
          <section className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">This destination already has a dedicated app screen.</p>
            <Button onClick={() => navigate(action.path)} className="w-full"><ExternalLink className="w-4 h-4 mr-2" /> Open existing screen</Button>
          </section>
        )}

        {action.type === "toast" && <UnavailableMessage message={unavailableMessage} />}
        {isPrivacyModeUnavailable && <UnavailableMessage message="Temporary and incognito chats are not isolated from normal chat history yet. This screen will not claim private storage." />}
      </main>
    </AppLayout>
  );
};

const UnavailableMessage = ({ message }: { message: string }) => (
  <div className="border-l-2 border-primary pl-3 py-1">
    <p className="text-[11px] font-bold uppercase text-primary">Not connected</p>
    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{message}</p>
  </div>
);

export default ChatCommandDestinationPage;