import { useMemo, useState } from "react";
import {
  Archive, ArrowRight, AudioLines, Bell, Bot, Brain, CalendarDays, Camera, Check, ChevronDown, CircleHelp, Code2, Box,
  FileText, FileUp, FlaskConical, FolderOpen, GitCompare, Globe2, Headphones, History, Image, Languages,
  LockKeyhole, Menu, MessageSquare, Mic2, Moon, Palette, Pin, Search, Settings,
  Share2, Sparkles, Sun, User, Wand2, Wrench, X, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import ChatCreditBox from "@/components/ChatCreditBox";
import type { ChatCreditStatus } from "@/lib/chatCredits";
import type { ColorMode } from "@/lib/colorMode";
import { VOICE_PERSONA_CARDS, type VoicePersonaId } from "@/data/voicePersonas";

export type ChatCommandAction =
  | { type: "new-chat" }
  | { type: "navigate"; path: string }
  | { type: "prompt"; prompt: string }
  | { type: "toggle"; key: "web" | "code" | "voice" | "model" | "thinking" | "parallel" | "voice-panel" | "rgb-light" | "motion-3d" }
  | { type: "upload"; kind: "image" | "camera" | "file" }
  | { type: "download" }
  | { type: "copy" }
  | { type: "share" }
  | { type: "logout" }
  | { type: "chat-operation"; operation: "save" | "pin" | "favorite" | "archive" | "duplicate" | "delete" | "rename" | "clear" }
  | { type: "theme"; value: "light" | "dark" | "auto" }
  | { type: "toast"; label: string };

export type MenuItem = { label: string; action: ChatCommandAction };
export type MenuGroup = { label: string; icon: typeof Menu; items: MenuItem[]; featured?: boolean };

const p = (label: string, prompt?: string): MenuItem => ({
  label,
  action: { type: "prompt", prompt: prompt || `${label} মোড চালু করো এবং আমাকে কী দিতে হবে সংক্ষেপে জিজ্ঞেস করো।` },
});
const n = (label: string, path: string): MenuItem => ({ label, action: { type: "navigate", path } });
const t = (label: string): MenuItem => ({ label, action: { type: "toast", label } });

export const CHAT_COMMAND_GROUPS: MenuGroup[] = [
  { label: "New Chat", icon: MessageSquare, featured: true, items: [
    { label: "New Chat", action: { type: "new-chat" } }, n("Temporary Chat", "/chat/temporary"), n("New Incognito Chat", "/chat/incognito"), { label: "Clear Current Chat", action: { type: "chat-operation", operation: "clear" } }, p("Start from Template"),
  ]},
  { label: "Chat History", icon: History, featured: true, items: [n("All Chats", "/chat-history?view=all"), n("Recent Chats", "/chat-history?view=recent"), n("Search Chats", "/chat-history?view=search"), n("Pinned Chats", "/chat-history?view=pinned"), n("Saved Chats", "/chat-history?view=saved"), n("Archived Chats", "/chat-history?view=archived"), n("Deleted Chats", "/chat-history?view=deleted"), n("Favorites", "/chat-history?view=favorites")]},
  { label: "Universal Search", icon: Search, items: [p("Search Chats"), p("Search Messages"), p("Search Files"), p("Search Images"), { label: "Search Web", action: { type: "toggle", key: "web" } }, p("Search Sources"), p("Search Saved Items")]},
  { label: "AI Modes", icon: Brain, featured: true, items: [p("Auto Mode"), p("Fast Answer", "অতি সংক্ষিপ্ত এবং দ্রুত উত্তর দাও।"), p("Thinking"), p("Deep Thinking"), p("Deep Research"), p("Creative"), p("Precise"), p("Study Mode"), { label: "Coding Mode", action: { type: "toggle", key: "code" } }, p("Analysis Mode")]},
  { label: "AI Models", icon: Bot, featured: true, items: [n("Current Model", "/profile/ai-models?view=current"), n("All Models", "/profile/ai-models?view=all"), n("Free Models", "/profile/ai-models?view=free"), n("Premium Models", "/profile/ai-models?view=premium"), n("Model Comparison", "/profile/ai-models?view=comparison"), n("Model Information", "/profile/ai-models?view=information"), n("Model Usage", "/profile/ai-models?view=usage")]},
  { label: "Web & Research", icon: Globe2, featured: true, items: [{ label: "Web Search", action: { type: "toggle", key: "web" } }, p("Deep Research"), p("Website Visit"), p("Website Summary"), p("Multi-Website Research"), p("Source Verification"), p("Fact Check"), p("Compare Sources"), p("Latest Information"), p("Research Report")]},
  { label: "Image & Creative", icon: Image, featured: true, items: [n("Generate Image", "/image-create"), p("Edit Image"), p("Image Variations"), p("Image Upscale"), p("Remove Background"), p("Change Background"), p("Image Understanding"), p("Image Description"), p("Logo Creator"), p("Poster Creator"), p("Banner Creator"), p("UI Image Creator")]},
  { label: "Files & Documents", icon: FolderOpen, featured: true, items: [{ label: "Upload File", action: { type: "upload", kind: "file" } }, t("Recent Files"), p("PDF Reader"), p("PDF Summary"), p("Document Analysis"), { label: "Image Analysis", action: { type: "upload", kind: "image" } }, p("File Search"), p("Multiple File Analysis"), p("Compare Documents"), p("Extract Information")]},
  { label: "Coding & Development", icon: Code2, items: [{ label: "Code", action: { type: "toggle", key: "code" } }, p("Debug Code"), p("Explain Code"), p("Refactor Code"), n("Generate Project", "/coder?builder=project"), n("Generate Website", "/coder?builder=website"), n("Generate App", "/coder?builder=app"), p("API Design"), p("Database Design"), p("Security Review"), p("Performance Review"), p("Testing"), p("Documentation")]},
  { label: "Study Tools", icon: Sparkles, featured: true, items: [p("Explain Topic"), p("Summary"), n("Notes", "/notes?view=all"), p("Quiz"), p("MCQ"), p("Practice Test"), p("Revision"), p("Flashcards"), p("Homework Help"), p("Study Plan"), p("Exam Preparation"), n("Mistake Analysis", "/tracker")]},
  { label: "Writing Tools", icon: FileText, items: [p("Write"), p("Rewrite"), p("Summarize"), p("Expand"), p("Shorten"), p("Grammar Check"), p("Spelling Check"), p("Formal Writing"), p("Creative Writing"), n("Application/Letter", "/application-writer"), p("Essay"), p("Report")]},
  { label: "Language Tools", icon: Languages, items: [p("Translate"), p("Detect Language"), p("Grammar"), p("Pronunciation"), p("Vocabulary"), p("Learn English"), n("Learn Languages", "/language-learning"), p("Sentence Practice"), p("Conversation Practice")]},
  { label: "Voice & Audio", icon: Mic2, items: [{ label: "Voice Chat", action: { type: "toggle", key: "voice" } }, { label: "Voice Input", action: { type: "toggle", key: "voice" } }, n("Speaker Mode", "/chat?action=read-aloud"), n("Read Aloud", "/chat?action=read-aloud"), t("Voice Language"), t("Voice Speed"), t("Voice Settings"), t("Conversation Mode")]},
  { label: "Camera & Vision", icon: Image, items: [{ label: "Camera", action: { type: "upload", kind: "camera" } }, { label: "Gallery", action: { type: "upload", kind: "image" } }, { label: "Screenshot", action: { type: "upload", kind: "image" } }, p("Image Understanding"), p("OCR"), p("Read Text"), p("Translate Image"), p("Solve from Image"), p("Explain Image")]},
  { label: "Screen Assistant", icon: Zap, items: [t("Screen Assistance"), t("Explain Screen"), t("Read Screen"), t("Translate Screen"), t("Analyze UI"), t("Analyze Code"), t("Analyze Chart"), t("Analyze PDF"), t("Navigation Guidance")]},
  { label: "Data & Analysis", icon: Archive, items: [p("Data Analysis"), p("Spreadsheet Analysis"), p("Create Table"), p("Create Chart"), p("Analyze Chart"), p("Statistics"), p("Calculator"), p("Compare Data"), p("Generate Report")]},
  { label: "Quick AI Tools", icon: Wrench, items: [p("Calculator"), p("Converter"), p("Translator"), p("Summarizer"), p("Grammar"), p("Text Formatter"), p("JSON Formatter"), p("Code Formatter"), p("Date/Time Tools"), p("Unit Converter")]},
  { label: "AI Agents", icon: Bot, items: [p("Personal Assistant"), p("Research Agent"), p("Coding Agent"), p("Study Agent"), p("Writing Agent"), p("Data Agent"), p("Project Agent"), p("Multi-Agent Mode"), p("Custom Agent")]},
  { label: "Automation", icon: Zap, items: [p("Create Task"), p("Create Reminder"), p("Schedule Task"), p("Recurring Task"), p("Workflow"), p("Auto Research"), p("Auto Summary"), p("Follow-up Task"), p("Notification Task")]},
  { label: "Productivity", icon: CalendarDays, items: [p("Calendar"), p("Tasks"), p("Reminders"), n("Notes", "/notes?view=all"), p("Goals"), p("Daily Plan"), p("Weekly Plan"), p("Focus Mode"), p("Productivity Report")]},
  { label: "Current Chat", icon: MessageSquare, items: [{ label: "Rename", action: { type: "chat-operation", operation: "rename" } }, { label: "Pin", action: { type: "chat-operation", operation: "pin" } }, { label: "Save", action: { type: "chat-operation", operation: "save" } }, { label: "Favorite", action: { type: "chat-operation", operation: "favorite" } }, { label: "Share", action: { type: "share" } }, { label: "Download", action: { type: "download" } }, { label: "Export", action: { type: "download" } }, { label: "Archive", action: { type: "chat-operation", operation: "archive" } }, { label: "Duplicate", action: { type: "chat-operation", operation: "duplicate" } }, { label: "Delete", action: { type: "chat-operation", operation: "delete" } }]},
  { label: "Saved Items", icon: Pin, items: [n("Saved Chats", "/chat-history?view=saved"), n("Saved Messages", "/notes?view=saved-messages"), n("Saved Prompts", "/notes?view=saved-prompts"), t("Saved Images"), t("Saved Files"), n("Saved Answers", "/profile/saved"), n("Favorites", "/profile/favorites")]},
  { label: "Export & Share", icon: Share2, items: [{ label: "Copy Chat", action: { type: "copy" } }, { label: "Download Chat", action: { type: "download" } }, { label: "Export PDF", action: { type: "download" } }, { label: "Export Text", action: { type: "download" } }, { label: "Export Document", action: { type: "download" } }, { label: "Share Chat", action: { type: "share" } }, { label: "Share Answer", action: { type: "share" } }, { label: "Share Image", action: { type: "share" } }]},
  { label: "Prompt Tools", icon: Wand2, items: [p("Prompt Library"), n("Saved Prompts", "/notes?view=saved-prompts"), p("Prompt Templates"), p("Improve Prompt"), p("Shorten Prompt"), p("Expand Prompt"), p("Translate Prompt"), p("Create Prompt")]},
  { label: "Notifications", icon: Bell, items: [n("All Notifications", "/notifications?filter=all"), n("Unread", "/notifications?filter=unread"), n("AI Updates", "/notifications?filter=ai"), n("Study Reminders", "/notifications?filter=study"), n("System Notifications", "/notifications?filter=system"), n("Admin Notifications", "/notifications?filter=admin")]},
  { label: "Chat Appearance", icon: Palette, items: [{ label: "Light Mode", action: { type: "theme", value: "light" } }, { label: "Dark Mode", action: { type: "theme", value: "dark" } }, { label: "Auto Theme", action: { type: "theme", value: "auto" } }, n("Message Style", "/profile/ui-change"), n("Font Size", "/profile/ui-change"), n("Chat Background", "/profile/ui-change"), { label: "3D Motion", action: { type: "toggle", key: "motion-3d" } }, n("Bubble Style", "/profile/ui-change"), n("Ask Bar Style", "/profile/ui-change"), n("UI Change", "/profile/ui-change")]},
  { label: "Response Settings", icon: Settings, items: [t("Response Language"), p("Response Length"), t("Reading Voice"), n("Read Aloud", "/chat?action=read-aloud"), t("Streaming Effect"), t("Auto Speak"), t("Speaker Settings")]},
  { label: "Privacy & Security", icon: LockKeyhole, items: [n("Privacy", "/profile/privacy?view=privacy"), n("Chat Privacy", "/profile/privacy?view=chat"), n("File Privacy", "/profile/privacy?view=files"), n("Data Controls", "/profile/privacy?view=data"), n("Active Sessions", "/profile/privacy?view=sessions"), n("Login Security", "/profile/privacy?view=login"), n("Permission Settings", "/profile/privacy?view=permissions"), n("Account Security", "/profile/privacy?view=account")]},
  { label: "Memory", icon: Brain, items: [n("Saved Preferences", "/chat/memory"), n("Conversation Context", "/chat-history?view=all"), n("Saved Information", "/chat/memory"), n("Memory Settings", "/chat/memory"), n("Temporary Chat", "/chat/temporary")]},
  { label: "Premium", icon: Sparkles, items: [n("Premium Models", "/profile/ai-models?view=premium"), n("Premium Tools", "/subscription"), n("Image Generation", "/image-create"), p("Deep Research"), t("Usage"), n("Subscription", "/subscription"), n("Plans", "/subscription")]},
  { label: "Usage & Activity", icon: Archive, items: [t("AI Usage"), t("Message Count"), t("Image Count"), t("Research Count"), t("File Usage"), t("Daily Activity"), t("Monthly Activity")]},
  { label: "Experimental Features", icon: FlaskConical, items: [t("Beta Features"), t("New AI Tools"), n("Experimental Models", "/profile/ai-models?view=experimental"), t("Early Access"), n("Feature Labs", "/features")]},
  { label: "Help & Support", icon: CircleHelp, items: [n("Help Center", "/profile/faq?view=help"), n("How to Use", "/profile/faq?view=how-to"), n("AI Guide", "/profile/faq?view=ai-guide"), n("Troubleshooting", "/profile/faq?view=troubleshooting"), n("Report Problem", "/profile/contact?view=report"), n("Feedback", "/profile/contact?view=feedback"), n("Contact Support", "/profile/contact?view=support")]},
  { label: "About", icon: CircleHelp, items: [n("About SSC Master AI", "/profile/about"), n("Features", "/features"), n("Version", "/profile/about?view=version"), n("What's New", "/profile/about?view=whats-new"), n("Terms", "/profile/terms"), n("Privacy Policy", "/profile/privacy?view=policy"), n("Credits", "/profile/about?view=credits")]},
  { label: "Account", icon: User, items: [n("Profile", "/profile"), n("Account Settings", "/profile?view=settings"), n("Language", "/profile/language"), n("Subscription", "/subscription"), n("Security", "/profile/privacy?view=account"), { label: "Logout", action: { type: "logout" } }]},
];

export const CHAT_COMMAND_SHORTCUTS: MenuItem[] = [
  n("Settings", "/profile?view=settings"),
  n("Profile", "/profile"),
  n("Premium", "/subscription"),
  n("Help & Support", "/profile/faq?view=help"),
];

const slugify = (value: string) => value.toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "option";

export const getChatCommandGroupId = (index: number) => `g${index + 1}-${slugify(CHAT_COMMAND_GROUPS[index]?.label || "group")}`;
export const getChatCommandItemId = (index: number, item: MenuItem) => `i${index + 1}-${slugify(item.label)}`;

const appendQuery = (path: string, values: Record<string, string>) => {
  const [pathname, rawSearch = ""] = path.split("?");
  const params = new URLSearchParams(rawSearch);
  Object.entries(values).forEach(([key, value]) => params.set(key, value));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
};

export type ChatCommandDestination = {
  id: string;
  groupId: string;
  itemId: string;
  groupLabel: string;
  item: MenuItem;
  route: string;
  groupIndex: number;
  itemIndex: number;
  shortcut: boolean;
};

export const CHAT_COMMAND_DESTINATIONS: ChatCommandDestination[] = [
  ...CHAT_COMMAND_GROUPS.flatMap((group, groupIndex) => group.items.map((item, itemIndex) => {
    const groupId = getChatCommandGroupId(groupIndex);
    const itemId = getChatCommandItemId(itemIndex, item);
    const id = `${groupId}/${itemId}`;
    const route = item.action.type === "navigate" ? item.action.path : `/chat/commands/item/${groupId}/${itemId}`;
    return { id, groupId, itemId, groupLabel: group.label, item, route, groupIndex, itemIndex, shortcut: false };
  })),
  ...CHAT_COMMAND_SHORTCUTS.map((item, itemIndex) => {
    const itemId = getChatCommandItemId(itemIndex, item);
    const id = `shortcuts/${itemId}`;
    return { id, groupId: "shortcuts", itemId, groupLabel: "Quick shortcuts", item, route: item.action.type === "navigate" ? item.action.path : `/chat/commands/item/shortcuts/${itemId}`, groupIndex: -1, itemIndex, shortcut: true };
  }),
];

const QUICK_MENU_ACTIONS = [
  { id: "history", label: "History", sourceLabel: "All Chats", icon: History },
  { id: "pinned", label: "Pinned Chats", sourceLabel: "Pinned Chats", icon: Pin },
  { id: "incognito", label: "Incognito Chat", sourceLabel: "New Incognito Chat", icon: LockKeyhole },
  { id: "temporary", label: "Temporary Chat", sourceLabel: "Temporary Chat", icon: CalendarDays },
] as const;
const QUICK_MENU_ITEM_LABELS = new Set<string>(QUICK_MENU_ACTIONS.map((item) => item.sourceLabel));
const ACTIVE_COMPOSER_CONTROL_LABELS = new Set([
  "Search Web", "Thinking", "Coding Mode", "Web Search", "Upload File", "Image Analysis", "Code", "RGB Light", "3D Motion",
  "Voice Chat", "Voice Input", "Camera", "Gallery", "Screenshot", "Light Mode", "Dark Mode", "Auto Theme",
]);
export const shouldShowChatCatalogItem = (item: MenuItem) =>
  !QUICK_MENU_ITEM_LABELS.has(item.label) && !ACTIVE_COMPOSER_CONTROL_LABELS.has(item.label);

export const getChatCommandDestination = (groupId: string, itemId: string) =>
  CHAT_COMMAND_DESTINATIONS.find((entry) => entry.groupId === groupId && entry.itemId === itemId);

export const getChatCommandCategory = (groupId: string) => {
  const groupIndex = CHAT_COMMAND_GROUPS.findIndex((_, index) => getChatCommandGroupId(index) === groupId);
  const group = CHAT_COMMAND_GROUPS[groupIndex];
  return group && groupIndex >= 0 ? { group, groupIndex } : undefined;
};

export const getChatCommandCategoryPath = (groupIndex: number, sessionId?: string) => {
  const path = `/chat/commands/category/${getChatCommandGroupId(groupIndex)}`;
  return sessionId ? appendQuery(path, { session: sessionId }) : path;
};

export const getChatCommandDestinationPath = (entry: ChatCommandDestination, sessionId?: string) =>
  appendQuery(entry.route, { menuEntry: entry.id, ...(sessionId ? { session: sessionId } : {}) });

export default function ChatCommandMenu({ open, onOpenChange, onAction, sessionId, creditStatus, creditLoading, isAuthenticated, colorMode, selectedVoicePersonaId, voiceLanguage, onSelectVoicePersona, onTestVoicePersona, activeTools }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: ChatCommandAction) => void;
  sessionId?: string;
  creditStatus: ChatCreditStatus | null;
  creditLoading: boolean;
  isAuthenticated: boolean;
  colorMode: ColorMode;
  selectedVoicePersonaId: VoicePersonaId;
  voiceLanguage: string;
  onSelectVoicePersona: (id: VoicePersonaId) => void;
  onTestVoicePersona: (id: VoicePersonaId) => void;
  activeTools: { webSearch: boolean; thinkingMode: boolean; codeMode: boolean; parallelMode: boolean; isRecording: boolean; rgbLight: boolean; motion3d: boolean };
}) {
  const [expanded, setExpanded] = useState<string | null>("New Chat");
  const [showAll, setShowAll] = useState(false);
  const [expandedVoicePersonaId, setExpandedVoicePersonaId] = useState<VoicePersonaId | null>(null);
  const visibleGroups = useMemo(() => CHAT_COMMAND_GROUPS.flatMap((group, groupIndex) => {
    if (!showAll && !group.featured) return [];
    return [{
      group,
      groupIndex,
      items: group.items.filter(shouldShowChatCatalogItem),
    }];
  }), [showAll]);

  const choose = (path: string) => {
    onAction({ type: "navigate", path });
    onOpenChange(false);
  };
  const runAction = (action: ChatCommandAction) => {
    onAction(action);
    onOpenChange(false);
  };
  const expandedVoicePersona = VOICE_PERSONA_CARDS.find((persona) => persona.id === expandedVoicePersonaId);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-[90%] max-w-[360px] flex-col gap-0 overflow-hidden p-0 [&>button]:hidden">
        <div className="header-dark px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-primary/20 flex items-center justify-center"><Bot className="w-5 h-5 text-primary-foreground" /></div>
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-sm font-bold text-primary-foreground">SSC Master AI</SheetTitle>
            <p className="text-[10px] text-primary-foreground/70">AI Command Center</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close menu" onClick={() => onOpenChange(false)} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><X /></Button>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-2 px-3 pb-3 pt-3">
          <ChatCreditBox status={creditStatus} loading={creditLoading} isAuthenticated={isAuthenticated} compact={Boolean(expandedVoicePersona)} />
          <Button
            type="button"
            variant="outline"
            aria-pressed={colorMode === "light"}
            onClick={() => runAction({ type: "theme", value: colorMode === "dark" ? "light" : "dark" })}
            className={`h-10 w-full justify-start gap-3 rounded-lg ${expandedVoicePersona ? "voice-persona-theme-compact" : ""}`}
          >
            {colorMode === "dark" ? <Sun className="h-4 w-4 text-primary" /> : <Moon className="h-4 w-4 text-primary" />}
            <span className="flex-1 text-left text-xs font-semibold">লাইট মোড</span>
            <span className="text-[10px] font-bold text-muted-foreground">{colorMode === "light" ? "ON" : "OFF"}</span>
          </Button>
          <section aria-label="Voice assistant characters" className="space-y-2 border-b border-border/70 pb-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="text-[10px] font-bold uppercase text-muted-foreground">তোমার Voice Assistant</p>
              <span className="text-[9px] text-muted-foreground">৩টি দেখো · পাশে স্ক্রল</span>
            </div>
            <div className="voice-persona-strip flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1" aria-label="সহকারীর চরিত্র বেছে নাও">
              {VOICE_PERSONA_CARDS.map((persona) => {
                const selected = persona.id === selectedVoicePersonaId;
                return (
                  <Button
                    key={persona.id}
                    type="button"
                    variant="ghost"
                    aria-label={`${persona.name} ${persona.gender === "female" ? "নারী" : "পুরুষ"} কণ্ঠ বেছে নাও`}
                    aria-pressed={selected}
                    onClick={() => {
                      setExpandedVoicePersonaId(persona.id);
                      onSelectVoicePersona(persona.id);
                    }}
                    className={`voice-persona-card relative h-[82px] min-w-[calc((100%-1rem)/3)] shrink-0 snap-start flex-col gap-1 rounded-lg border px-1 py-1.5 ${expandedVoicePersona ? "voice-persona-card--compact" : ""} ${selected ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground"}`}
                  >
                    <span className="voice-persona-avatar h-11 w-11 rounded-full border border-border/60 bg-muted">
                      <img src={persona.imageUrl} alt="" loading="lazy" decoding="async" className={`voice-persona-image ${persona.id === "mera" ? "voice-persona-image--tight" : ""}`} />
                    </span>
                    <span className="max-w-full truncate text-[10px] font-semibold">{persona.name}</span>
                    {selected && <span className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-primary-foreground"><Check className="h-2.5 w-2.5" /></span>}
                  </Button>
                );
              })}
            </div>
            <div className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${expandedVoicePersona ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                {expandedVoicePersona && (
                  <section className="voice-persona-detail rounded-lg border border-border bg-muted/40 p-2.5" aria-label={`${expandedVoicePersona.name} পরিচিতি`}>
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex shrink-0 flex-col items-center gap-0.5">
                        <span className="voice-persona-avatar h-10 w-10 rounded-full border border-border/60 bg-muted">
                        <img src={expandedVoicePersona.imageUrl} alt="" decoding="async" className={`voice-persona-image ${expandedVoicePersona.id === "mera" ? "voice-persona-image--tight" : ""}`} />
                        </span>
                        <span className="max-w-[3.5rem] truncate text-[9px] font-bold text-foreground">{expandedVoicePersona.name}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] leading-snug text-muted-foreground">{expandedVoicePersona.description}</p>
                        <p className="mt-1 text-[10px] leading-snug text-foreground">{expandedVoicePersona.greeting[voiceLanguage.toLowerCase().startsWith("bn") ? "bn" : "en"]}</p>
                      </div>
                      <div className="grid shrink-0 gap-1">
                      <Button type="button" variant="outline" size="icon" title="কণ্ঠ পরীক্ষা করো" aria-label={`${expandedVoicePersona.name} কণ্ঠ পরীক্ষা করো`} onClick={() => onTestVoicePersona(expandedVoicePersona.id)} className="h-7 w-7 rounded-full">
                        <AudioLines className="h-3.5 w-3.5" />
                      </Button>
                      <Button type="button" size="icon" title="ভয়েস সহকারী চালু করো" aria-label={`${expandedVoicePersona.name} voice assistant চালু করো`} onClick={() => runAction({ type: "toggle", key: "voice-panel" })} className="h-7 w-7 rounded-full">
                        <Headphones className="h-3.5 w-3.5" />
                      </Button>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </section>
        </div>
          <div className="space-y-1.5 px-3 pb-4">
            <section aria-label="Ask bar controls" className="space-y-2 pb-2">
              <p className="px-1 text-[10px] font-bold uppercase text-muted-foreground">Ask bar & tools</p>
              <div className="grid grid-cols-2 gap-1">
                <Button type="button" variant={activeTools.webSearch ? "default" : "ghost"} aria-pressed={activeTools.webSearch} onClick={() => runAction({ type: "toggle", key: "web" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Search className="h-4 w-4 shrink-0" />Web Search</Button>
                <Button type="button" variant={activeTools.thinkingMode ? "default" : "ghost"} aria-pressed={activeTools.thinkingMode} onClick={() => runAction({ type: "toggle", key: "thinking" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Brain className="h-4 w-4 shrink-0" />Thinking</Button>
                <Button type="button" variant={activeTools.codeMode ? "default" : "ghost"} aria-pressed={activeTools.codeMode} onClick={() => runAction({ type: "toggle", key: "code" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Code2 className="h-4 w-4 shrink-0" />Code Mode</Button>
                <Button type="button" variant={activeTools.parallelMode ? "default" : "ghost"} aria-pressed={activeTools.parallelMode} onClick={() => runAction({ type: "toggle", key: "parallel" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><GitCompare className="h-4 w-4 shrink-0" />Model Team</Button>
                <Button type="button" variant="ghost" onClick={() => runAction({ type: "toggle", key: "model" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Bot className="h-4 w-4 shrink-0" />Choose Model</Button>
                <Button type="button" variant={activeTools.isRecording ? "destructive" : "ghost"} aria-pressed={activeTools.isRecording} onClick={() => runAction({ type: "toggle", key: "voice" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Mic2 className="h-4 w-4 shrink-0" />Voice Input</Button>
                <Button type="button" variant={activeTools.rgbLight ? "default" : "ghost"} aria-pressed={activeTools.rgbLight} onClick={() => runAction({ type: "toggle", key: "rgb-light" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Zap className="h-4 w-4 shrink-0" />RGB Light</Button>
                <Button type="button" variant={activeTools.motion3d ? "default" : "ghost"} aria-pressed={activeTools.motion3d} onClick={() => runAction({ type: "toggle", key: "motion-3d" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Box className="h-4 w-4 shrink-0" />3D Motion</Button>
                <Button type="button" variant="ghost" onClick={() => runAction({ type: "upload", kind: "image" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Image className="h-4 w-4 shrink-0" />Upload Image</Button>
                <Button type="button" variant="ghost" onClick={() => runAction({ type: "upload", kind: "camera" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Camera className="h-4 w-4 shrink-0" />Camera</Button>
                <Button type="button" variant="ghost" onClick={() => runAction({ type: "upload", kind: "file" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><FileUp className="h-4 w-4 shrink-0" />File or PDF</Button>
                <Button type="button" variant="ghost" onClick={() => runAction({ type: "toggle", key: "voice-panel" })} className="h-auto min-h-9 justify-start gap-2 whitespace-normal px-2 text-left text-[11px]"><Headphones className="h-4 w-4 shrink-0" />Voice Panel</Button>
              </div>
            </section>
            <div className="space-y-1">
              {QUICK_MENU_ACTIONS.map(({ id, label, sourceLabel, icon: Icon }) => {
                const entry = CHAT_COMMAND_DESTINATIONS.find((destination) => destination.item.label === sourceLabel);
                if (!entry) return null;
                return (
                  <Button key={id} variant="ghost" onClick={() => choose(getChatCommandDestinationPath(entry, sessionId))} className="h-10 w-full justify-start gap-3 rounded-lg px-3 text-left text-xs">
                    <Icon className="h-4 w-4 text-primary" />
                    <span>{label}</span>
                  </Button>
                );
              })}
            </div>

            {visibleGroups.map(({ group, groupIndex, items }) => {
              const active = expanded === group.label;
              const Icon = group.icon;
              return (
                <div key={group.label} className="border border-border rounded-md overflow-hidden bg-card">
                  <div className="flex items-center">
                    <Button variant="ghost" onClick={() => setExpanded(active ? null : group.label)} className="flex-1 h-11 justify-start rounded-none px-3 hover:bg-muted">
                      <Icon className="text-primary" />
                      <span className="flex-1 text-left text-xs font-semibold">{group.label}</span>
                      <ChevronDown className={`text-muted-foreground transition-transform ${active ? "rotate-180" : ""}`} />
                    </Button>
                    <Button variant="ghost" size="icon" title={`Open ${group.label}`} aria-label={`Open ${group.label} category`} onClick={() => choose(getChatCommandCategoryPath(groupIndex, sessionId))} className="h-9 w-9 mr-1">
                      <ArrowRight className="w-4 h-4 text-primary" />
                    </Button>
                  </div>
                  <div className={`grid transition-[grid-template-rows] duration-200 ${active ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <div className="border-t border-border bg-muted/30 p-1.5 grid grid-cols-2 gap-1">
                        {items.map((item) => {
                          const itemIndex = group.items.indexOf(item);
                          const entry = CHAT_COMMAND_DESTINATIONS.find((destination) => destination.groupIndex === groupIndex && destination.itemIndex === itemIndex);
                          return (
                            <Button key={entry?.id || item.label} variant="ghost" onClick={() => entry && choose(getChatCommandDestinationPath(entry, sessionId))} className="h-auto min-h-9 justify-start whitespace-normal text-left text-[11px] leading-snug px-2 py-2 rounded-md">
                              {item.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <Button variant="outline" onClick={() => setShowAll((value) => !value)} className="w-full mt-2">
              {showAll ? "কম অপশন দেখাও" : "আরও সব ক্যাটাগরি দেখাও"}
              <ChevronDown className={showAll ? "rotate-180" : ""} />
            </Button>

            <div className="grid grid-cols-2 gap-2 pt-2">
              {CHAT_COMMAND_SHORTCUTS.map((item, itemIndex) => {
                const entry = CHAT_COMMAND_DESTINATIONS.find((destination) => destination.shortcut && destination.itemIndex === itemIndex);
                return (
                  <Button key={entry?.id || item.label} variant="secondary" onClick={() => entry && choose(getChatCommandDestinationPath(entry, sessionId))} className="text-[11px]">
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}