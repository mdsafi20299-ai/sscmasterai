import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  Check,
  Image as ImageIcon,
  FileUp,
  History,
  LoaderCircle,
  Menu,
  Mic,
  MicOff,
  Plus,
  Send,
  Settings2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import AIMessageRenderer from "@/components/AIMessageRenderer";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { loadCloudChats } from "@/lib/chatCloudHistory";
import { getAiSettings, setAiSettings, subscribeAiSettings, updateVoicePlayback, type AiAssistantSettings } from "@/lib/aiAssistant";
import { listChats, type ChatSession } from "@/lib/chatHistory";
import { recentVoiceConversations, voiceMicAction } from "@/lib/voiceAssistantChat";
import { isVoicePersonaId, VOICE_PERSONA_CARDS, type VoicePersonaId } from "@/data/voicePersonas";
import CloudVoiceOrb from "@/components/CloudVoiceOrb";
import VoiceHeartbeat from "@/components/voice/VoiceHeartbeat";
import MicrophoneCheck from "@/components/voice/MicrophoneCheck";
import ElevenLabsLiveAgent from "@/components/ElevenLabsLiveAgent";

export type VoiceAssistantStatus = "idle" | "listening" | "thinking" | "speaking" | "paused" | "blocked" | "error";
export type MicrophonePermission = "unknown" | "granted" | "denied" | "unsupported";

type VoiceMessage = { role: "user" | "assistant"; content: string };

type Props = {
  open: boolean;
  assistantName: string;
  voicePersonaId: VoicePersonaId;
  sessionId: string;
  userId: string | null;
  messages: VoiceMessage[];
  status: VoiceAssistantStatus;
  transcript: string;
  handsFree: boolean;
  isRecording: boolean;
  isLoading: boolean;
  isSpeaking: boolean;
  micReady: boolean;
  micPermission: MicrophonePermission;
  inputLevel: number;
  outputLevel: number;
  voiceCredits: number;
  voiceBillingEnabled: boolean;
  voiceSessionActive: boolean;
  premium: boolean;
  historyEnabled: boolean;
  isPrivateChat: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => void;
  onListen: (language: string, interrupt?: boolean) => void | Promise<void>;
  onStopListening: () => void;
  onHandsFreeChange: (enabled: boolean) => void;
  onStopSpeaking: () => void;
  onRepeatResponse: () => void;
  onTestVoice: () => void;
  onNewConversation: () => void;
  onClearConversation: () => void | Promise<void>;
  onOpenConversation: (chatId: string) => void;
  onOpenHistory: () => void;
  onSelectImage: () => void;
  onSelectDocument: () => void;
  onVoicePersonaChange: (id: VoicePersonaId) => void;
};

const STATUS_TEXT: Record<VoiceAssistantStatus, string> = {
  idle: "প্রস্তুত",
  listening: "শুনছি…",
  thinking: "Thinking…",
  speaking: "বলছি…",
  paused: "বিরতি",
  blocked: "মাইক চালু হয়নি",
  error: "উত্তর সম্পূর্ণ হয়নি",
};

const clampLevel = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

const VoiceAssistantScreen = ({
  open,
  assistantName,
  voicePersonaId,
  sessionId,
  userId,
  messages,
  status,
  transcript,
  handsFree,
  isRecording,
  isLoading,
  isSpeaking,
  micReady,
  micPermission,
  inputLevel,
  outputLevel,
  voiceCredits,
  voiceBillingEnabled,
  voiceSessionActive,
  premium,
  historyEnabled,
  isPrivateChat,
  onClose,
  onSendMessage,
  onListen,
  onStopListening,
  onHandsFreeChange,
  onStopSpeaking,
  onRepeatResponse,
  onTestVoice,
  onNewConversation,
  onClearConversation,
  onOpenConversation,
  onOpenHistory,
  onSelectImage,
  onSelectDocument,
  onVoicePersonaChange,
}: Props) => {
  const [settings, setSettings] = useState<AiAssistantSettings>(() => getAiSettings());
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [draft, setDraft] = useState("");
  const [personaPickerOpen, setPersonaPickerOpen] = useState(false);
  const [liveAgentOpen, setLiveAgentOpen] = useState(false);
  const selectedPersona = VOICE_PERSONA_CARDS.find((persona) => persona.id === voicePersonaId);

  useEffect(() => subscribeAiSettings(setSettings), []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (liveAgentOpen) setLiveAgentOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (menuOpen) setMenuOpen(false);
        else if (attachOpen) setAttachOpen(false);
        else if (personaPickerOpen) setPersonaPickerOpen(false);
        else onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, liveAgentOpen, settingsOpen, menuOpen, attachOpen, personaPickerOpen, onClose]);

  const refreshRecent = useCallback(async () => {
    if (!historyEnabled || isPrivateChat) {
      setRecentChats([]);
      setLoadingRecent(false);
      return;
    }
    setLoadingRecent(true);
    const localChats = listChats().filter((chat) => !chat.ownerId || chat.ownerId === userId);
    let cloudChats: ChatSession[] = [];
    if (userId) {
      try {
        cloudChats = await loadCloudChats(userId);
      } catch {
        cloudChats = [];
      }
    }
    const cloudIds = new Set(cloudChats.map((chat) => chat.id));
    setRecentChats(recentVoiceConversations([
      ...cloudChats,
      ...localChats.filter((chat) => !cloudIds.has(chat.id)),
    ]));
    setLoadingRecent(false);
  }, [historyEnabled, isPrivateChat, userId]);

  useEffect(() => {
    if (open && menuOpen) void refreshRecent();
  }, [open, menuOpen, refreshRecent]);

  if (!open) return null;

  const updateSettings = (patch: Partial<AiAssistantSettings>) => {
    const next = setAiSettings(patch);
    setSettings(next);
    updateVoicePlayback({
      ...(typeof patch.voiceVolume === "number" ? { volume: patch.voiceVolume } : {}),
      ...(typeof patch.voiceSpeed === "number" ? { speed: patch.voiceSpeed } : {}),
    });
  };

  const submitText = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isLoading) return;
    setDraft("");
    onSendMessage(text);
  };

  const chooseRecent = (chatId: string) => {
    setMenuOpen(false);
    onOpenConversation(chatId);
  };

  const level = Math.max(clampLevel(inputLevel), clampLevel(outputLevel));
  const micCopy = micPermission === "granted"
    ? "মাইক্রোফোন প্রস্তুত"
    : micPermission === "denied"
      ? "মাইক্রোফোন অনুমতি বন্ধ"
      : micPermission === "unsupported"
        ? "এই ব্রাউজারে voice recognition নেই"
        : "মাইক্রোফোন এখনো চালু হয়নি";
  const audioCopy = isSpeaking
    ? "কণ্ঠ চলছে"
    : typeof window !== "undefined" && "speechSynthesis" in window
      ? "অডিও প্রস্তুত"
      : "অডিও সাপোর্ট নেই";
  const canShowHistory = Boolean(userId && historyEnabled && !isPrivateChat);
  const activePersona = VOICE_PERSONA_CARDS.find((persona) => persona.id === voicePersonaId);

  return (
    <div className="voice-assistant-screen" data-persona={voicePersonaId} role="dialog" aria-modal="true" aria-label={`${assistantName} voice assistant`}>
      <header className="voice-assistant-header">
        <div className="relative">
          <Button type="button" variant="ghost" size="icon" aria-label="কথোপকথন মেনু" aria-expanded={menuOpen} onClick={() => { setMenuOpen((value) => !value); setSettingsOpen(false); }} className="voice-control h-10 w-10 rounded-full">
            <Menu className="h-5 w-5" />
          </Button>
          {menuOpen && (
            <section className="voice-assistant-panel absolute left-0 top-12 z-[120] w-[min(88vw,340px)] overflow-hidden rounded-xl border p-3 shadow-elevated" aria-label="কণ্ঠ কথোপকথন মেনু">
              <Button type="button" variant="ghost" disabled={isLoading} onClick={() => { setMenuOpen(false); onNewConversation(); }} className="voice-control h-10 w-full justify-start gap-2 px-2 text-sm">
                <Plus className="h-4 w-4" /> নতুন Voice Conversation
              </Button>
              <div className="mt-2 border-t border-border/70 pt-2">
                <div className="flex items-center justify-between gap-2 px-2 pb-1">
                  <p className="text-xs font-semibold">Recent Voice Conversations</p>
                  {loadingRecent && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                </div>
                {!canShowHistory ? (
                  <p className="px-2 py-2 text-[11px] leading-relaxed text-muted-foreground">এই কথোপকথনের history সংরক্ষণের জন্য signed-in account এবং চালু Chat History দরকার।</p>
                ) : recentChats.length ? (
                  <div className="max-h-44 overflow-y-auto">
                    {recentChats.map((chat) => (
                      <Button key={chat.id} type="button" variant="ghost" onClick={() => chooseRecent(chat.id)} className="voice-control h-auto min-h-9 w-full justify-start whitespace-normal px-2 py-2 text-left text-xs">
                        <span className="line-clamp-2">{chat.title}</span>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="px-2 py-2 text-[11px] text-muted-foreground">এখনো কোনো saved voice conversation নেই।</p>
                )}
              </div>
              <div className="mt-2 rounded-xl border border-border/70 bg-muted/30 p-3">
                <label className="block space-y-2 text-xs font-semibold">
                  <span className="flex items-center justify-between gap-2"><span>Speech Speed</span><span className="tabular-nums text-primary">{settings.voiceSpeed.toFixed(2)}×</span></span>
                  <Slider value={[settings.voiceSpeed]} min={1} max={2} step={0.25} aria-label="Speech speed" onValueChange={(values) => { const value = values[0]; if (typeof value === "number") updateSettings({ voiceSpeed: value }); }} />
                  <span className="flex justify-between text-[10px] font-normal text-muted-foreground"><span>ধীরে</span><span>দ্রুত</span></span>
                </label>
              </div>
              <div className="mt-2 rounded-xl border border-border/70 bg-muted/30 p-3">
                <label className="block space-y-2 text-xs font-semibold">
                  <span className="flex items-center justify-between gap-2"><span>Orb Smoke Speed</span><span className="tabular-nums text-primary">{(settings.smokeSpeed ?? 1).toFixed(0)}×</span></span>
                  <Slider value={[Math.round(Math.log2(settings.smokeSpeed ?? 1)) + 1]} min={1} max={4} step={1} aria-label="Orb smoke speed" onValueChange={(values) => { const value = values[0]; if (typeof value === "number") updateSettings({ smokeSpeed: 2 ** (value - 1) }); }} />
                  <span className="flex flex-wrap gap-1.5">
                    {[1, 2, 4, 8].map((speed) => <Button key={speed} type="button" size="sm" variant={(settings.smokeSpeed ?? 1) === speed ? "default" : "outline"} className="h-7 min-w-10 px-2 text-[10px]" onClick={() => updateSettings({ smokeSpeed: speed })}>{speed}x</Button>)}
                  </span>
                </label>
              </div>
              <div className="mt-2 border-t border-border/70 pt-2">
                <Button type="button" variant="ghost" onClick={() => { setMenuOpen(false); onOpenHistory(); }} className="voice-control h-10 w-full justify-start gap-2 px-2 text-sm">
                  <History className="h-4 w-4" /> Conversation History
                </Button>
                <Button type="button" variant="ghost" onClick={() => { setMenuOpen(false); setPersonaPickerOpen(true); }} className="voice-control h-10 w-full justify-start gap-2 px-2 text-sm"><Volume2 className="h-4 w-4" /> Select AI Assistant</Button>
                <Button type="button" variant="ghost" onClick={onClose} className="voice-control h-10 w-full justify-start gap-2 px-2 text-sm"><X className="h-4 w-4" /> Back to Chat</Button>
                <Button type="button" variant="ghost" disabled={isLoading || messages.length === 0} onClick={() => { setMenuOpen(false); void onClearConversation(); }} className="voice-control h-10 w-full justify-start gap-2 px-2 text-sm text-destructive">
                  <X className="h-4 w-4" /> Clear Current Conversation
                </Button>
              </div>
            </section>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-sm font-bold">{assistantName}</h1>
          <p className="text-[10px] text-muted-foreground">SSC MASTER AI · VOICE</p>
        </div>

        <Button type="button" variant="ghost" size="icon" aria-label="ElevenLabs Live API Agent চালু করো" title="Live API Agent" onClick={() => setLiveAgentOpen(true)} className="voice-control h-10 w-10 rounded-full">
          <Mic className="h-5 w-5" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label="কণ্ঠের সেটিংস" aria-expanded={settingsOpen} onClick={() => { setSettingsOpen((value) => !value); setMenuOpen(false); }} className="voice-control h-10 w-10 rounded-full">
          <Settings2 className="h-5 w-5" />
        </Button>
      </header>

      {settingsOpen && (
        <section className="voice-assistant-panel absolute right-4 top-[4.25rem] z-[120] max-h-[76dvh] w-[min(90vw,360px)] overflow-y-auto rounded-xl border p-4 shadow-elevated" aria-label="Voice settings">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Voice settings</h2>
            <Button type="button" variant="ghost" size="icon" aria-label="সেটিংস বন্ধ করো" onClick={() => setSettingsOpen(false)} className="voice-control h-8 w-8 rounded-full"><X className="h-4 w-4" /></Button>
          </div>

          <div className="space-y-4">
            <fieldset>
              <legend className="mb-2 text-xs font-semibold">ভাষা</legend>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={settings.voiceLanguage.startsWith("bn") ? "default" : "outline"} aria-pressed={settings.voiceLanguage.startsWith("bn")} onClick={() => updateSettings({ voiceLanguage: "bn-BD" })} className="h-9">বাংলা</Button>
                <Button type="button" variant={settings.voiceLanguage.startsWith("en") ? "default" : "outline"} aria-pressed={settings.voiceLanguage.startsWith("en")} onClick={() => updateSettings({ voiceLanguage: "en-US" })} className="h-9">English</Button>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xs font-semibold">সহকারীর কণ্ঠ</legend>
              <div className="mb-2 grid grid-cols-2 gap-2">
                <Button type="button" variant={selectedPersona?.gender === "male" ? "default" : "outline"} aria-pressed={selectedPersona?.gender === "male"} onClick={() => { const male = VOICE_PERSONA_CARDS.find((persona) => persona.gender === "male"); if (male) onVoicePersonaChange(male.id); }} className="h-9">Male · পুরুষ</Button>
                <Button type="button" variant={selectedPersona?.gender === "female" ? "default" : "outline"} aria-pressed={selectedPersona?.gender === "female"} onClick={() => { const female = VOICE_PERSONA_CARDS.find((persona) => persona.gender === "female"); if (female) onVoicePersonaChange(female.id); }} className="h-9">Female · নারী</Button>
              </div>
              <Select value={voicePersonaId} onValueChange={(value) => { if (isVoicePersonaId(value)) onVoicePersonaChange(value); }}>
                <SelectTrigger aria-label="Voice assistant চরিত্র" className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[150]">
                  {VOICE_PERSONA_CARDS.map((persona) => (
                    <SelectItem key={persona.id} value={persona.id}>
                      {persona.name} · {persona.gender === "female" ? "নারী কণ্ঠ" : "পুরুষ কণ্ঠ"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold">কথার গতি</legend>
              <Select value={String(settings.voiceSpeed)} onValueChange={(value) => {
                const speed = Number(value);
                if ([1, 1.25, 1.5, 1.75, 2].includes(speed)) updateSettings({ voiceSpeed: speed });
              }}>
                <SelectTrigger aria-label="কথার গতি" className="h-9 text-xs"><SelectValue placeholder="1×" /></SelectTrigger>
                <SelectContent className="z-[150]">
                  <SelectItem value="1">1× · স্বাভাবিক</SelectItem>
                  <SelectItem value="1.25">1.25×</SelectItem>
                  <SelectItem value="1.5">1.5×</SelectItem>
                  <SelectItem value="1.75">1.75×</SelectItem>
                  <SelectItem value="2">2× · দ্রুত</SelectItem>
                </SelectContent>
              </Select>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold">উত্তরের বিস্তারিত</legend>
              <Select value={String(settings.voiceResponseLength ?? 1)} onValueChange={(value) => {
                const length = Number(value);
                if (length === 1 || length === 2 || length === 3) updateSettings({ voiceResponseLength: length });
              }}>
                <SelectTrigger aria-label="ভয়েস উত্তরের দৈর্ঘ্য" className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="z-[150]">
                  <SelectItem value="1">1× · সংক্ষিপ্ত (ডিফল্ট)</SelectItem>
                  <SelectItem value="2">2× · একটু বিস্তারিত</SelectItem>
                  <SelectItem value="3">3× · বিস্তারিত ব্যাখ্যা</SelectItem>
                </SelectContent>
              </Select>
            </fieldset>

            <label className="block space-y-2 text-xs font-semibold">
              <span className="flex items-center justify-between gap-2"><span>কণ্ঠের শব্দ</span><span className="text-muted-foreground">{Math.round(settings.voiceVolume * 100)}%</span></span>
              <Slider value={[settings.voiceVolume]} min={0} max={1} step={0.05} aria-label="কণ্ঠের শব্দের মাত্রা" onValueChange={(values) => { const value = values[0]; if (typeof value === "number") updateSettings({ voiceVolume: value }); }} />
            </label>

            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
              <span className="text-xs font-semibold">উত্তর স্বয়ংক্রিয়ভাবে বলবে</span>
              <Switch checked={settings.voiceReply} onCheckedChange={(voiceReply) => updateSettings({ voiceReply })} aria-label="উত্তর স্বয়ংক্রিয়ভাবে বলবে" />
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border/70 pt-3 text-[10px]">
              <span className="text-muted-foreground">Microphone</span><span className="text-right">{micCopy}</span>
              <span className="text-muted-foreground">Audio output</span><span className="text-right">{audioCopy}</span>
              <span className="text-muted-foreground">Voice session</span><span className="text-right">{premium ? "Premium · no charge" : !voiceBillingEnabled ? "Billing off" : voiceSessionActive ? `${voiceCredits} credits · charged` : `${voiceCredits} credits on start`}</span>
            </div>
            {micPermission === "denied" && (
              <Button type="button" variant="outline" disabled={isRecording} onClick={() => void onListen(settings.voiceLanguage)} className="h-9 w-full">মাইক্রোফোন আবার চেষ্টা করো</Button>
            )}
            <Button type="button" variant="secondary" onClick={onTestVoice} className="h-9 w-full gap-2"><Volume2 className="h-4 w-4" />Test voice</Button>
            <MicrophoneCheck disabled={isRecording || isSpeaking || handsFree} />
          </div>
        </section>
      )}

      {personaPickerOpen && (
        <div className="fixed inset-0 z-[130] grid place-items-center bg-background/90 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="voice-persona-picker-title" className="w-full max-w-sm max-h-[80dvh] overflow-y-auto rounded-xl border border-border bg-card p-4 text-foreground shadow-elevated">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="voice-persona-picker-title" className="text-sm font-bold">Voice character</h2>
              <Button type="button" variant="ghost" size="icon" aria-label="চরিত্র তালিকা বন্ধ করো" onClick={() => setPersonaPickerOpen(false)} className="h-8 w-8 rounded-full"><X className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {VOICE_PERSONA_CARDS.map((persona) => {
                const selected = persona.id === voicePersonaId;
                return (
                  <Button key={persona.id} type="button" variant={selected ? "secondary" : "outline"} aria-pressed={selected} onClick={() => { onVoicePersonaChange(persona.id); setPersonaPickerOpen(false); }} className="relative h-auto min-h-24 flex-col gap-1.5 whitespace-normal px-2 py-2 text-center">
                    <span className="voice-persona-picker-orb">
                      <img src={persona.imageUrl} alt="" loading="lazy" decoding="async" className="voice-persona-picker-image" />
                    </span>
                    <span className="text-xs font-bold">{persona.name}</span>
                    <span className="text-[10px] text-muted-foreground">{persona.gender === "female" ? "নারী কণ্ঠ" : "পুরুষ কণ্ঠ"}</span>
                    {selected && <Check className="absolute right-2 top-2 h-3.5 w-3.5 text-primary" />}
                  </Button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      <main className={`voice-assistant-stage${messages.length || transcript ? " voice-assistant-stage--conversation" : ""}`}>
        <div
          className={`voice-assistant-orb voice-orb--${status}`}
          style={{
            "--voice-orb-scale": `${1 + level * 0.045}`,
            "--voice-glow-spread": `${22 + level * 44}px`,
          } as CSSProperties}
          role="img"
          aria-label={`${assistantName} voice assistant: ${status}`}
        >
          <div className="voice-orb-core">
            <CloudVoiceOrb key={voicePersonaId} personaId={voicePersonaId} state={status} inputLevel={inputLevel} outputLevel={outputLevel} smokeSpeed={settings.smokeSpeed ?? 1} />
          </div>
        </div>

        <div className="voice-assistant-status voice-heartbeat-row mt-4 flex items-center gap-2">
          <VoiceHeartbeat state={status} inputLevel={inputLevel} outputLevel={outputLevel} className="voice-heartbeat" />
          <span className="sr-only" role="status" aria-live="polite">{status === "idle" ? "" : STATUS_TEXT[status]}</span>
          {isSpeaking && (
            <Button type="button" variant="ghost" size="icon" aria-label="কথা থামাও" title="Stop speaking" onClick={onStopSpeaking} className="voice-control h-8 w-8 shrink-0 rounded-full">
              <VolumeX className="h-4 w-4" />
            </Button>
          )}
        </div>

        {(messages.length > 0 || transcript) && (
          <div className="voice-assistant-transcript" aria-label="Voice conversation">
            {transcript && <p className="voice-transcript-message text-muted-foreground" aria-live="polite"><span className="mr-1 font-semibold">শুনেছি:</span>{transcript}</p>}
            <Conversation className="voice-transcript-conversation">
              <ConversationContent className="gap-2 p-0">
                {messages.slice(-6).map((message, index) => (
                  <Message key={`${messages.length - Math.min(messages.length, 6) + index}-${message.role}`} from={message.role} className="voice-transcript-message">
                    <MessageContent className="py-0">
                      {message.role === "assistant"
                        ? <AIMessageRenderer mode="static">{message.content}</AIMessageRenderer>
                        : <MessageResponse mode="static">{message.content}</MessageResponse>}
                    </MessageContent>
                  </Message>
                ))}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
          </div>
        )}

        {(micPermission === "denied" || micPermission === "unsupported") && <p className="voice-assistant-hint mt-1 text-[10px] text-muted-foreground">{micPermission === "denied" ? "মাইক্রোফোনের অনুমতি বন্ধ আছে; সেটিংস থেকে আবার অনুমতি দাও।" : "এই ব্রাউজারে মাইক্রোফোনের কথাকে লেখায় রূপান্তর করা যায় না।"}</p>}

      </main>

      <footer className="voice-assistant-footer">
        {attachOpen && (
          <div className="voice-assistant-attach-menu" role="menu" aria-label="ফাইল যোগ করো">
            <Button type="button" variant="ghost" role="menuitem" onClick={() => { setAttachOpen(false); onSelectImage(); }} className="voice-control h-9 justify-start gap-2 px-2 text-xs"><ImageIcon className="h-4 w-4" />ছবি বা ক্যামেরা</Button>
            <Button type="button" variant="ghost" role="menuitem" onClick={() => { setAttachOpen(false); onSelectDocument(); }} className="voice-control h-9 justify-start gap-2 px-2 text-xs"><FileUp className="h-4 w-4" />ফাইল বা PDF</Button>
          </div>
        )}
        <form onSubmit={submitText} className="voice-assistant-composer">
          <Button type="button" variant="ghost" size="icon" aria-label="ফাইল যোগ করো" aria-expanded={attachOpen} onClick={() => setAttachOpen((value) => !value)} className="voice-control h-10 w-10 shrink-0 rounded-full">
            <Plus className="h-5 w-5" />
          </Button>
          <textarea
            aria-label="Ask SSC Master AI"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask SSC Master AI"
            rows={1}
            maxLength={200_000}
            className="voice-assistant-input"
          />
          <Button type="button" variant={handsFree && !isSpeaking ? "default" : "secondary"} size="icon" data-muted={handsFree && !isSpeaking ? "false" : "true"} aria-label={isSpeaking ? "কথা থামিয়ে বলো" : handsFree ? "মাইক্রোফোন মিউট করো" : "মাইক্রোফোন চালু করো"} title={isSpeaking ? "Interrupt and speak" : handsFree ? "Mute microphone" : "Unmute microphone"} aria-pressed={!handsFree || isSpeaking} disabled={micPermission === "unsupported"} onClick={() => {
            const action = voiceMicAction(handsFree, isSpeaking);
            if (action === "mute") onStopListening();
            else void onListen(settings.voiceLanguage, action === "interrupt");
          }} className={`voice-assistant-mic h-10 w-10 shrink-0 rounded-full ${handsFree && !isSpeaking ? "" : "text-destructive"}`}>
            {handsFree ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </Button>
          {draft.trim() ? (
            <Button type="submit" size="icon" aria-label="বার্তা পাঠাও" disabled={isLoading} className="voice-assistant-send h-10 w-10 shrink-0 rounded-full">
              {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          ) : null}
            <Button type="button" variant="secondary" size="icon" aria-label="Voice assistant বন্ধ করো" title="Close" onClick={onClose} className="voice-assistant-close h-10 w-10 shrink-0 rounded-full">
              <X className="h-5 w-5" />
            </Button>
        </form>
      </footer>
      {liveAgentOpen && <ElevenLabsLiveAgent voiceId={selectedPersona?.elevenLabsVoiceId} language={settings.voiceLanguage} onClose={() => setLiveAgentOpen(false)} />}
    </div>
  );
};

export default VoiceAssistantScreen;