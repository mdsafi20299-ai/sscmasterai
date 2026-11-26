import { useMemo, useState } from "react";
import {
  Archive, Bell, Bot, Brain, CalendarDays, ChevronDown, CircleHelp, Code2,
  FileText, FlaskConical, FolderOpen, Globe2, History, Image, Languages,
  LockKeyhole, Menu, MessageSquare, Mic2, Palette, Pin, Search, Settings,
  Share2, Sparkles, User, Wand2, Wrench, X, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export type ChatCommandAction =
  | { type: "new-chat" }
  | { type: "navigate"; path: string }
  | { type: "prompt"; prompt: string }
  | { type: "toggle"; key: "web" | "code" | "voice" | "model" }
  | { type: "upload"; kind: "image" | "camera" | "file" }
  | { type: "download" }
  | { type: "copy" }
  | { type: "share" }
  | { type: "logout" }
  | { type: "theme"; value: "light" | "dark" | "auto" }
  | { type: "toast"; label: string };

type MenuItem = { label: string; action: ChatCommandAction };
type MenuGroup = { label: string; icon: typeof Menu; items: MenuItem[]; featured?: boolean };

const p = (label: string, prompt?: string): MenuItem => ({
  label,
  action: { type: "prompt", prompt: prompt || `${label} মোড চালু করো এবং আমাকে কী দিতে হবে সংক্ষেপে জিজ্ঞেস করো।` },
});
const n = (label: string, path: string): MenuItem => ({ label, action: { type: "navigate", path } });
const t = (label: string): MenuItem => ({ label, action: { type: "toast", label } });

const GROUPS: MenuGroup[] = [
  { label: "New Chat", icon: MessageSquare, featured: true, items: [
    { label: "New Chat", action: { type: "new-chat" } }, p("Temporary Chat"), p("New Incognito Chat"), { label: "Clear Current Chat", action: { type: "new-chat" } }, p("Start from Template"),
  ]},
  { label: "Chat History", icon: History, featured: true, items: [n("All Chats", "/notes"), n("Recent Chats", "/notes"), n("Search Chats", "/notes"), n("Pinned Chats", "/notes"), n("Saved Chats", "/notes"), t("Archived Chats"), t("Deleted Chats"), n("Favorites", "/profile/favorites")]},
  { label: "Universal Search", icon: Search, items: [p("Search Chats"), p("Search Messages"), p("Search Files"), p("Search Images"), { label: "Search Web", action: { type: "toggle", key: "web" } }, p("Search Sources"), p("Search Saved Items")]},
  { label: "AI Modes", icon: Brain, featured: true, items: [p("Auto Mode"), p("Fast Answer", "অতি সংক্ষিপ্ত এবং দ্রুত উত্তর দাও।"), p("Thinking"), p("Deep Thinking"), p("Deep Research"), p("Creative"), p("Precise"), p("Study Mode"), { label: "Coding Mode", action: { type: "toggle", key: "code" } }, p("Analysis Mode")]},
  { label: "AI Models", icon: Bot, featured: true, items: [t("Current Model"), { label: "All Models", action: { type: "toggle", key: "model" } }, { label: "Free Models", action: { type: "toggle", key: "model" } }, { label: "Premium Models", action: { type: "toggle", key: "model" } }, n("Model Comparison", "/profile/ai-models"), n("Model Information", "/profile/ai-models"), n("Model Usage", "/profile/ai-models")]},
  { label: "Web & Research", icon: Globe2, featured: true, items: [{ label: "Web Search", action: { type: "toggle", key: "web" } }, p("Deep Research"), p("Website Visit"), p("Website Summary"), p("Multi-Website Research"), p("Source Verification"), p("Fact Check"), p("Compare Sources"), p("Latest Information"), p("Research Report")]},
  { label: "Image & Creative", icon: Image, featured: true, items: [n("Generate Image", "/image-create"), p("Edit Image"), p("Image Variations"), p("Image Upscale"), p("Remove Background"), p("Change Background"), p("Image Understanding"), p("Image Description"), p("Logo Creator"), p("Poster Creator"), p("Banner Creator"), p("UI Image Creator")]},
  { label: "Files & Documents", icon: FolderOpen, featured: true, items: [{ label: "Upload File", action: { type: "upload", kind: "file" } }, t("Recent Files"), p("PDF Reader"), p("PDF Summary"), p("Document Analysis"), { label: "Image Analysis", action: { type: "upload", kind: "image" } }, p("File Search"), p("Multiple File Analysis"), p("Compare Documents"), p("Extract Information")]},
  { label: "Coding & Development", icon: Code2, items: [{ label: "Code", action: { type: "toggle", key: "code" } }, p("Debug Code"), p("Explain Code"), p("Refactor Code"), n("Generate Project", "/coder"), n("Generate Website", "/coder"), n("Generate App", "/coder"), p("API Design"), p("Database Design"), p("Security Review"), p("Performance Review"), p("Testing"), p("Documentation")]},
  { label: "Study Tools", icon: Sparkles, featured: true, items: [p("Explain Topic"), p("Summary"), n("Notes", "/notes"), p("Quiz"), p("MCQ"), p("Practice Test"), p("Revision"), p("Flashcards"), p("Homework Help"), p("Study Plan"), p("Exam Preparation"), n("Mistake Analysis", "/tracker")]},
  { label: "Writing Tools", icon: FileText, items: [p("Write"), p("Rewrite"), p("Summarize"), p("Expand"), p("Shorten"), p("Grammar Check"), p("Spelling Check"), p("Formal Writing"), p("Creative Writing"), n("Application/Letter", "/application-writer"), p("Essay"), p("Report")]},
  { label: "Language Tools", icon: Languages, items: [p("Translate"), p("Detect Language"), p("Grammar"), p("Pronunciation"), p("Vocabulary"), p("Learn English"), n("Learn Languages", "/language-learning"), p("Sentence Practice"), p("Conversation Practice")]},
  { label: "Voice & Audio", icon: Mic2, items: [{ label: "Voice Chat", action: { type: "toggle", key: "voice" } }, { label: "Voice Input", action: { type: "toggle", key: "voice" } }, t("Speaker Mode"), t("Read Aloud"), t("Voice Language"), t("Voice Speed"), t("Voice Settings"), t("Conversation Mode")]},
  { label: "Camera & Vision", icon: Image, items: [{ label: "Camera", action: { type: "upload", kind: "camera" } }, { label: "Gallery", action: { type: "upload", kind: "image" } }, { label: "Screenshot", action: { type: "upload", kind: "image" } }, p("Image Understanding"), p("OCR"), p("Read Text"), p("Translate Image"), p("Solve from Image"), p("Explain Image")]},
  { label: "Screen Assistant", icon: Zap, items: [t("Screen Assistance"), t("Explain Screen"), t("Read Screen"), t("Translate Screen"), t("Analyze UI"), t("Analyze Code"), t("Analyze Chart"), t("Analyze PDF"), t("Navigation Guidance")]},
  { label: "Data & Analysis", icon: Archive, items: [p("Data Analysis"), p("Spreadsheet Analysis"), p("Create Table"), p("Create Chart"), p("Analyze Chart"), p("Statistics"), p("Calculator"), p("Compare Data"), p("Generate Report")]},
  { label: "Quick AI Tools", icon: Wrench, items: [p("Calculator"), p("Converter"), p("Translator"), p("Summarizer"), p("Grammar"), p("Text Formatter"), p("JSON Formatter"), p("Code Formatter"), p("Date/Time Tools"), p("Unit Converter")]},
  { label: "AI Agents", icon: Bot, items: [p("Personal Assistant"), p("Research Agent"), p("Coding Agent"), p("Study Agent"), p("Writing Agent"), p("Data Agent"), p("Project Agent"), p("Multi-Agent Mode"), p("Custom Agent")]},
  { label: "Automation", icon: Zap, items: [p("Create Task"), p("Create Reminder"), p("Schedule Task"), p("Recurring Task"), p("Workflow"), p("Auto Research"), p("Auto Summary"), p("Follow-up Task"), p("Notification Task")]},
  { label: "Productivity", icon: CalendarDays, items: [p("Calendar"), p("Tasks"), p("Reminders"), n("Notes", "/notes"), p("Goals"), p("Daily Plan"), p("Weekly Plan"), p("Focus Mode"), p("Productivity Report")]},
  { label: "Current Chat", icon: MessageSquare, items: [p("Rename"), t("Pin"), n("Save", "/notes"), t("Favorite"), { label: "Share", action: { type: "share" } }, { label: "Download", action: { type: "download" } }, { label: "Export", action: { type: "download" } }, p("Archive"), p("Duplicate"), { label: "Delete", action: { type: "new-chat" } }]},
  { label: "Saved Items", icon: Pin, items: [n("Saved Chats", "/notes"), n("Saved Messages", "/notes"), n("Saved Prompts", "/notes"), n("Saved Images", "/image-create"), t("Saved Files"), n("Saved Answers", "/notes"), n("Favorites", "/profile/favorites")]},
  { label: "Export & Share", icon: Share2, items: [{ label: "Copy Chat", action: { type: "copy" } }, { label: "Download Chat", action: { type: "download" } }, { label: "Export PDF", action: { type: "download" } }, { label: "Export Text", action: { type: "download" } }, { label: "Export Document", action: { type: "download" } }, { label: "Share Chat", action: { type: "share" } }, { label: "Share Answer", action: { type: "share" } }, { label: "Share Image", action: { type: "share" } }]},
  { label: "Prompt Tools", icon: Wand2, items: [p("Prompt Library"), n("Saved Prompts", "/notes"), p("Prompt Templates"), p("Improve Prompt"), p("Shorten Prompt"), p("Expand Prompt"), p("Translate Prompt"), p("Create Prompt")]},
  { label: "Notifications", icon: Bell, items: [t("All Notifications"), t("Unread"), t("AI Updates"), t("Study Reminders"), t("System Notifications"), t("Admin Notifications")]},
  { label: "Chat Appearance", icon: Palette, items: [{ label: "Light Mode", action: { type: "theme", value: "light" } }, { label: "Dark Mode", action: { type: "theme", value: "dark" } }, { label: "Auto Theme", action: { type: "theme", value: "auto" } }, t("Message Style"), t("Font Size"), n("Chat Background", "/profile/ui-change"), t("Animation"), t("Bubble Style"), t("Ask Bar Style")]},
  { label: "Response Settings", icon: Settings, items: [t("Response Language"), p("Response Length"), t("Reading Voice"), t("Read Aloud"), t("Streaming Effect"), t("Auto Speak"), t("Speaker Settings")]},
  { label: "Privacy & Security", icon: LockKeyhole, items: [n("Privacy", "/profile/privacy"), n("Chat Privacy", "/profile/privacy"), n("File Privacy", "/profile/privacy"), n("Data Controls", "/profile/privacy"), t("Active Sessions"), t("Login Security"), t("Permission Settings"), t("Account Security")]},
  { label: "Memory", icon: Brain, items: [t("Saved Preferences"), t("Conversation Context"), t("Saved Information"), t("Memory Settings"), p("Temporary Chat")]},
  { label: "Premium", icon: Sparkles, items: [n("Premium Models", "/profile/ai-models"), n("Premium Tools", "/subscription"), n("Image Generation", "/image-create"), p("Deep Research"), t("Usage"), n("Subscription", "/subscription"), n("Plans", "/subscription")]},
  { label: "Usage & Activity", icon: Archive, items: [t("AI Usage"), t("Message Count"), t("Image Count"), t("Research Count"), t("File Usage"), t("Daily Activity"), t("Monthly Activity")]},
  { label: "Experimental Features", icon: FlaskConical, items: [t("Beta Features"), t("New AI Tools"), n("Experimental Models", "/profile/ai-models"), t("Early Access"), n("Feature Labs", "/features")]},
  { label: "Help & Support", icon: CircleHelp, items: [n("Help Center", "/profile/faq"), n("How to Use", "/profile/faq"), n("AI Guide", "/profile/faq"), n("Troubleshooting", "/profile/faq"), n("Report Problem", "/profile/contact"), n("Feedback", "/profile/contact"), n("Contact Support", "/profile/contact")]},
  { label: "About", icon: CircleHelp, items: [t("About SSC Master AI"), n("Features", "/features"), t("Version"), t("What's New"), n("Terms", "/profile/terms"), n("Privacy Policy", "/profile/privacy"), t("Credits")]},
  { label: "Account", icon: User, items: [n("Profile", "/profile"), n("Account Settings", "/profile"), n("Language", "/profile/language"), n("Subscription", "/subscription"), n("Security", "/profile/privacy"), { label: "Logout", action: { type: "logout" } }]},
];

export default function ChatCommandMenu({ open, onOpenChange, onAction }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: ChatCommandAction) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>("New Chat");
  const [showAll, setShowAll] = useState(false);
  const visibleGroups = useMemo(() => showAll ? GROUPS : GROUPS.filter((group) => group.featured), [showAll]);

  const choose = (action: ChatCommandAction) => {
    onAction(action);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[90%] max-w-[360px] p-0 gap-0 overflow-hidden [&>button]:hidden">
        <div className="header-dark px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-primary/20 flex items-center justify-center"><Bot className="w-5 h-5 text-primary-foreground" /></div>
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-sm font-bold text-primary-foreground">SSC Master AI</SheetTitle>
            <p className="text-[10px] text-primary-foreground/70">AI Command Center</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close menu" onClick={() => onOpenChange(false)} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><X /></Button>
        </div>

        <ScrollArea className="h-[calc(100vh-72px)]">
          <div className="p-3 space-y-1.5">
            {visibleGroups.map((group) => {
              const active = expanded === group.label;
              const Icon = group.icon;
              return (
                <div key={group.label} className="border border-border rounded-md overflow-hidden bg-card">
                  <Button variant="ghost" onClick={() => setExpanded(active ? null : group.label)} className="w-full h-11 justify-start rounded-none px-3 hover:bg-muted">
                    <Icon className="text-primary" />
                    <span className="flex-1 text-left text-xs font-semibold">{group.label}</span>
                    <ChevronDown className={`text-muted-foreground transition-transform ${active ? "rotate-180" : ""}`} />
                  </Button>
                  <div className={`grid transition-[grid-template-rows] duration-200 ${active ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <div className="border-t border-border bg-muted/30 p-1.5 grid grid-cols-2 gap-1">
                        {group.items.map((item) => (
                          <Button key={item.label} variant="ghost" onClick={() => choose(item.action)} className="h-auto min-h-9 justify-start whitespace-normal text-left text-[11px] leading-snug px-2 py-2 rounded-md">
                            {item.label}
                          </Button>
                        ))}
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
              {[n("Settings", "/profile"), n("Profile", "/profile"), n("Premium", "/subscription"), n("Help & Support", "/profile/faq")].map((item) => (
                <Button key={item.label} variant="secondary" onClick={() => choose(item.action)} className="text-[11px]">{item.label}</Button>
              ))}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}