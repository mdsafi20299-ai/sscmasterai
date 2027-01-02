import { MAX_CHAT_IMAGES, mergeChatImages, messageImages, shrinkImageFile } from "@/lib/chatImages";
import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Send, Brain, Loader2, Image as ImageIcon, Mic, X, MicOff, Heart, Bookmark, Download, MoreHorizontal, Copy, Share2, Volume2, Camera, Plus, Code2, CheckCircle2, GitCompare, Headphones, FileUp, Search, UserRound, Bot, FileText, ShieldCheck, AudioLines, Plug } from "lucide-react";
import { resolveChatImageRequest } from "@/lib/chatImageCommands";
import { createAiImage, type GeneratedImageResult } from "@/lib/imageStore";
import GeneratedImageControls from "@/components/GeneratedImageControls";
import TypewriterText from "@/components/TypewriterText";
import AIMessageRenderer from "@/components/AIMessageRenderer";
import AppLayout from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { downloadNote } from "@/lib/notes";
import { addToAnswerCollection, answerTitle, removeAnswerByContent } from "@/lib/answerCollection";
import { useLang } from "@/contexts/LanguageContext";
import ImageCropDialog from "@/components/ImageCropDialog";
import VoiceAssistantScreen, { type MicrophonePermission, type VoiceAssistantStatus } from "@/components/VoiceAssistantScreen";
import CloudVoiceOrb from "@/components/CloudVoiceOrb";
import AnimatedBubbleOrb from "@/components/AnimatedBubbleOrb";
import ChatUpdateRequestPanel from "@/components/ChatUpdateRequestPanel";
import { REVIEW_ACTIONS } from "@/data/codePrompts";
import { AI_MODELS, getActiveModel, prefersSingleModel, saveModelMode, setActiveModel } from "@/data/aiModels";
import { Menu as MenuIcon, History as HistoryIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AnswerActions from "@/components/AnswerActions";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ensureVoiceSessionRequestId, parseChatCreditHeader, parseChatCreditStatus, type ChatCreditStatus, VOICE_CREDITS_PER_SESSION, CREDITS_PER_MESSAGE } from "@/lib/chatCredits";
import { parseAssistantStream } from "@/lib/chatResponse";
import { canShowAssistantResponseActions, type AssistantOutcomeStatus } from "@/lib/chatMessageActions";
import { aiFailureMessage, classifyAiFailure } from "../../supabase/functions/_shared/ai-failure";
import ChatCommandMenu, { type ChatCommandAction } from "@/components/ChatCommandMenu";
import { takePendingChatUpload } from "@/lib/chatUploadTransfer";
import { getChat, listChats, permanentlyDeleteChat, renameChat, replaceChatSession, upsertChat } from "@/lib/chatHistory";
import { deleteChatFromCloud, loadCloudChat, loadCloudChats, saveChatToCloud } from "@/lib/chatCloudHistory";
import { applyParallelAiEvent, type MultiModelResponse, type MultiModelStatus } from "@/lib/parallelAi";
import { isQuickChatQuestion, shouldUseAllModels } from "@/lib/chatModelSelection";
import { DEFAULT_PROFILE_PREFERENCES, parseProfilePreferences } from "@/lib/profilePreferences";
import { extractPdfText, formatChatAttachmentPrompt, MAX_CHAT_ATTACHMENT_TEXT_LENGTH, MAX_CHAT_TEXT_ATTACHMENT_BYTES, type ChatTextAttachment } from "@/lib/chatAttachments";
import { useColorMode } from "@/hooks/useColorMode";
import { resolveChatPrivacyMode, shouldPersistChatSession } from "@/lib/chatPrivacy";
import { matchChatSlashCommands, resolveChatSlashCommand } from "@/lib/chatSlashCommands";
import { UI_CUSTOMIZATION_EVENT, readUICustomization, saveUICustomization } from "@/lib/uiCustomization";
import { getAiSettings, speakSmart, stopSpeaking as stopAiSpeaking } from "@/lib/ssc-ai/text-to-speech";
import { DEFAULT_VOICE_PERSONA_ID, getVoicePersona, getVoicePersonaGreeting, loadSelectedVoicePersonaId, saveSelectedVoicePersonaId, type VoicePersonaId } from "@/lib/ssc-ai/voice-personality";
import { VoiceAssistant, type VoiceAssistantState } from "@/lib/ssc-ai/voice-assistant";
import { buildStudySuggestionPrompt } from "@/lib/ssc-ai/sma-suggestion";
import { validateAnswer } from "@/lib/ssc-ai/answer-validator";
import { beginVoiceAssistantSession, isVoiceConversationTitle, shouldSpeakVoiceReply, voiceConversationTitle } from "@/lib/voiceAssistantChat";
import { addAiMemoryEntry, AI_MEMORY_CATEGORY_LABELS, extractExplicitMemoryRequest, inferMemoryCategory, parseAiMemories, type AiMemoryEntry } from "@/lib/aiMemory";
import { buildAiUpdateDraft, type AiUpdateDraft } from "@/lib/aiUpdateRequests";
import { shouldCheckSavedHistory } from "@/lib/chatActivity";
import { buildChatRecallContext } from "@/lib/chatRecall";
import type { Json } from "@/integrations/supabase/types";
import { LiveSpeech } from "@/lib/speechSegments";
import { splitChatSpeechSegments } from "@/lib/chatSpeech";
import { ServerSpeechRecognition, canRecordAudio, prefersServerTranscription } from "@/lib/ssc-ai/speech-recognition";
import { MINIMUM_THINKING_MS, showsThinking } from "@/lib/chatThinking";


const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const PARALLEL_CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parallel-chat`;

type Message = { role: "user" | "assistant"; content: string; image?: string; extraImages?: string[]; version?: number; reviewLabel?: string; followUps?: string[]; multiResponses?: import("@/lib/parallelAi").MultiModelResponse[]; outcomeStatus?: AssistantOutcomeStatus };

type SpeechRecognitionResultItemLike = { transcript: string };
type SpeechRecognitionResultLike = { isFinal: boolean; 0: SpeechRecognitionResultItemLike };
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> };
type SpeechRecognitionErrorLike = { error: string };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const voiceErrorMessage = (code: string) => {
  if (code === "not-allowed" || code === "service-not-allowed") return "মাইক্রোফোনের অনুমতি দাও, তারপর আবার চেষ্টা করো।";
  if (code === "network") return "ইন্টারনেট সংযোগ যাচাই করো।";
  if (code === "login_required") return "আবার লগইন করো।";
  if (code === "workspace_credits_exhausted") return "AI পরিষেবার ক্রেডিট শেষ, তাই কথা লেখায় রূপান্তর হয়নি। এটি তোমার দৈনিক ক্রেডিট নয়।";
  if (code.startsWith("transcription")) return "কথা বোঝা যায়নি, আবার বলো।";
  return code || "আবার চেষ্টা করো।";
};

const getSpeechRecognitionConstructor = () => {
  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
};


// Strip markdown for TTS
const stripMd = (s: string) =>
  s.replace(/```[\s\S]*?```/g, " কোড ব্লক ")
    .replace(/[#*_`~>]/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);

const GAME_FAMILIES = ["রিডল", "২০ প্রশ্ন", "ওয়ার্ড চেইন", "ট্রিভিয়া", "গল্প-অ্যাডভেঞ্চার", "এমোজি গেস", "মাইন্ড রিডিং", "সংখ্যা গেস", "SSC কুইজ", "ভুল ধরো", "ধাঁধা ল্যাব", "মেমোরি চ্যালেঞ্জ", "দ্রুত উত্তর", "ভোকাব যুদ্ধ", "বিজ্ঞান মিশন", "গণিত বস ফাইট", "বাংলা শব্দ খেলা", "ইতিহাস টাইম ট্রাভেল", "জিওগ্রাফি ম্যাপ হান্ট", "ক্যারিয়ার সিমুলেশন"];
const GAME_THEMES = ["স্পেস", "স্কুল", "গোয়েন্দা", "জঙ্গল", "রোবট", "ক্রিকেট", "ফুটবল", "সমুদ্র", "ম্যাজিক", "টাইম মেশিন", "সাইবার সিটি", "ট্রেজার হান্ট", "পরীক্ষা হল", "ল্যাব", "লাইব্রেরি", "মার্কেট", "গ্রাম", "শহর", "পাহাড়", "স্টেডিয়াম"];
const GAME_MECHANICS = ["স্কোর + লেভেল", "৩ লাইফ", "টাইমার", "ক্লু আনলক", "চয়েস A/B/C", "হিন্ট কয়েন", "মিনি বস", "কম্বো পয়েন্ট", "স্টোরি ব্রাঞ্চ", "র‍্যাপিড ফায়ার"];

const buildGamePrompt = () => {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const totalGames = GAME_FAMILIES.length * GAME_THEMES.length * GAME_MECHANICS.length;
  return `Fun & Game AI চালু করো। তোমার ${totalGames}+ ইউনিক গেম কম্বিনেশন লাইব্রেরি থেকে আজকের জন্য নিজে একটি নতুন গেম বানাও।\nগেম টাইপ: ${pick(GAME_FAMILIES)}\nথিম: ${pick(GAME_THEMES)}\nমেকানিক: ${pick(GAME_MECHANICS)}\nনিয়ম ছোট করে বলো, স্কোরবোর্ড বানাও, তারপর প্রথম টার্ন/প্রশ্ন দাও। ইউজারের প্রতিটি উত্তরের পর নিজে স্কোর আপডেট করে পরের চাল দেবে।`;
};

const ChatPage = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { toast } = useToast();
  const board = searchParams.get("board");
  const subject = searchParams.get("subject");
  const guide = searchParams.get("guide");
  const year = searchParams.get("year");
  const chapter = searchParams.get("chapter");
  const topic = searchParams.get("topic");
  const requestedMode = searchParams.get("mode");
  const routePrivacyMode = location.pathname === "/chat/temporary" ? "temporary" : location.pathname === "/chat/incognito" ? "incognito" : null;
  const privacyMode = resolveChatPrivacyMode(routePrivacyMode || requestedMode);
  const isPrivateChat = privacyMode !== "normal";
  const [generatedImageResults, setGeneratedImageResults] = useState<Record<string, GeneratedImageResult>>({});
  const mode = isPrivateChat ? null : requestedMode;
  const [usesAutomaticCollaboration, setAllModelsState] = useState(() => (mode === null || mode === "ask") && !prefersSingleModel());
  // The student's own choice is remembered, so the model shown in the picker is the one that answers.
  const setAllModelsSelected = (all: boolean) => { saveModelMode(!all); setAllModelsState(all); };
  const qtype = searchParams.get("qtype");
  const action = searchParams.get("action");
  const queryQ = searchParams.get("q");

  const sessionParam = isPrivateChat ? null : searchParams.get("session");
  const commandRunId = searchParams.get("run");
  const [sessionId, setSessionId] = useState<string>(() => sessionParam || crypto.randomUUID());
  useEffect(() => { setGeneratedImageResults({}); }, [sessionId, privacyMode]);
  const [messages, setMessages] = useState<Message[]>(() =>
    sessionParam ? ((getChat(sessionParam)?.messages as Message[]) ?? []) : []);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [minimumThinking, setMinimumThinking] = useState(false);
  const thinkingTimerRef = useRef<number | null>(null);
  const beginThinkingIndicator = () => {
    if (thinkingTimerRef.current !== null) window.clearTimeout(thinkingTimerRef.current);
    setMinimumThinking(true);
    thinkingTimerRef.current = window.setTimeout(() => {
      setMinimumThinking(false);
      thinkingTimerRef.current = null;
    }, MINIMUM_THINKING_MS);
  };
  useEffect(() => () => {
    if (thinkingTimerRef.current !== null) window.clearTimeout(thinkingTimerRef.current);
  }, []);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [pendingExtraImages, setPendingExtraImages] = useState<string[]>([]);
  const [pendingTextAttachment, setPendingTextAttachment] = useState<ChatTextAttachment | null>(null);
  const [isReadingAttachment, setIsReadingAttachment] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [voicePanel, setVoicePanel] = useState(false);
  const [voiceMinimized, setVoiceMinimized] = useState(false);
  const voiceVisibleRef = useRef(false);
  const speechRunRef = useRef(0);
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
  const [voiceControllerState, setVoiceControllerState] = useState<VoiceAssistantState>("idle");
  const [chatActivityStatus, setChatActivityStatus] = useState("");
  const [pendingUpdateDraft, setPendingUpdateDraft] = useState<AiUpdateDraft | null>(null);
  const [transcript, setTranscript] = useState("");
  const [micReady, setMicReady] = useState(false);
  const [micPermission, setMicPermission] = useState<MicrophonePermission>("unknown");
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  // The browser remembers a granted microphone; read that state so voice starts without asking again.
  useEffect(() => {
    let status: PermissionStatus | null = null;
    const apply = () => {
      if (!status) return;
      if (status.state === "granted") setMicPermission("granted");
      else if (status.state === "denied") setMicPermission("denied");
    };
    void navigator.permissions?.query({ name: "microphone" as PermissionName }).then((result) => {
      status = result;
      apply();
      result.onchange = apply;
    }).catch(() => undefined);
    return () => { if (status) status.onchange = null; };
  }, []);
  const [voiceConversation, setVoiceConversation] = useState(() => {
    const cached = sessionParam ? getChat(sessionParam) : null;
    return Boolean(cached && isVoiceConversationTitle(cached.title));
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const versionRef = useRef(0);
  const pendingReviewRef = useRef<{ version: number; label: string } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false); // hands-free continuous voice chat
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);
  const plusButtonRef = useRef<HTMLButtonElement>(null);
  const modelButtonRef = useRef<HTMLButtonElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceAssistantRef = useRef<VoiceAssistant | null>(null);
  const sendVoiceQuestionRef = useRef<((question: string) => Promise<void>) | null>(null);
  const voiceRequestAbortRef = useRef<AbortController | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const microphoneStreamRef = useRef<MediaStream | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const inputAudioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const inputMeterFrameRef = useRef<number | null>(null);
  const startingVoiceRef = useRef(false);
  const voiceBillingSessionRef = useRef<string | null>(null);
  const voiceBillingRequestIdRef = useRef<string | null>(null);
  const voiceBillingStartPromiseRef = useRef<Promise<string | null> | null>(null);
  const voiceSessionGenerationRef = useRef(0);
  const autoStartedRef = useRef(false);
  const readAloudHandledRef = useRef(false);
  const voiceModeRef = useRef(false);
  const lastSpokenRef = useRef<string>("");
  const suppressVoiceRestartRef = useRef(false);
  const liveSpeechRef = useRef<LiveSpeech | null>(null);
  const silentListenRestartsRef = useRef(0);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [historyPreferenceLoaded, setHistoryPreferenceLoaded] = useState(false);
  const [uiCustomization, setUiCustomization] = useState(readUICustomization);
  const [parallelMode, setParallelMode] = useState(false);
  const [headerMenu, setHeaderMenu] = useState(false);
  const [creditStatus, setCreditStatus] = useState<ChatCreditStatus | null>(null);
  const [creditLoading, setCreditLoading] = useState(true);
  const [assistantName, setAssistantName] = useState(DEFAULT_PROFILE_PREFERENCES.assistantName);
  const [aiMemoryContext, setAiMemoryContext] = useState<string[]>([]);
  const [selectedVoicePersonaId, setSelectedVoicePersonaId] = useState<VoicePersonaId>(() => loadSelectedVoicePersonaId(null));
  const [aiModel, setAiModel] = useState(() => getActiveModel());
  const navigate = useNavigate();
  const { user, session } = useAuth();
  useEffect(() => { setGeneratedImageResults({}); }, [user?.id]);
  const { colorMode, setColorMode } = useColorMode();
  const [webSearch, setWebSearch] = useState(false);
  const [codeMode, setCodeMode] = useState(mode === "coder");
  const [thinkingMode, setThinkingMode] = useState(false);
  const shouldAutoScrollRef = useRef(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!toolsMenuOpen && !modelOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (plusButtonRef.current?.contains(target) || modelButtonRef.current?.contains(target) || toolsMenuRef.current?.contains(target) || modelMenuRef.current?.contains(target)) return;
      setToolsMenuOpen(false);
      setModelOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setToolsMenuOpen(false);
        setModelOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [toolsMenuOpen, modelOpen]);

  const refreshCreditStatus = useCallback(async () => {
    if (!user || !session?.access_token) {
      setCreditStatus(null);
      setCreditLoading(false);
      return;
    }
    setCreditLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("chat", { body: { action: "credit-status" } });
      setCreditStatus(error ? null : parseChatCreditStatus(data));
    } catch {
      setCreditStatus(null);
    } finally {
      setCreditLoading(false);
    }
  }, [session?.access_token, user]);

  const startVoiceBillingSession = async (): Promise<string | null> => {
    if (voiceBillingSessionRef.current) return voiceBillingSessionRef.current;
    const pendingStart = voiceBillingStartPromiseRef.current;
    if (pendingStart) {
      const activeId = await pendingStart;
      if (activeId && voiceBillingSessionRef.current === activeId) return activeId;
      if (voiceBillingSessionRef.current) return voiceBillingSessionRef.current;
    }
    if (!user?.id || !session?.access_token) {
      toast({ title: "লগইন দরকার", description: "Voice Assistant session শুরু করতে account-এ sign in করো।", variant: "destructive" });
      return null;
    }

    const sessionId = ensureVoiceSessionRequestId(voiceBillingRequestIdRef.current, () => crypto.randomUUID());
    voiceBillingRequestIdRef.current = sessionId;
    const generation = voiceSessionGenerationRef.current;
    const request = (async () => {
      try {
        const { data, error } = await supabase.functions.invoke<Record<string, unknown>>("voice-session", {
          body: { action: "start", sessionId },
        });
        const status = parseChatCreditStatus(data);
        if (status) setCreditStatus(status);
        if (error || !data || data.allowed !== true) {
          await refreshCreditStatus();
          const insufficient = data?.error === "insufficient_credits";
          toast({
            title: insufficient ? "Insufficient Credits" : "Voice session শুরু হয়নি",
            description: insufficient
              ? `একটি নতুন session শুরু করতে ${status?.voice_credits_per_session ?? VOICE_CREDITS_PER_SESSION} credits দরকার।`
              : "Credit status যাচাই করে আবার চেষ্টা করো।",
            variant: "destructive",
          });
          return null;
        }
        if (generation !== voiceSessionGenerationRef.current) {
          if (voiceBillingRequestIdRef.current === sessionId) voiceBillingRequestIdRef.current = null;
          void supabase.functions.invoke("voice-session", { body: { action: "end", sessionId } });
          return null;
        }
        voiceBillingSessionRef.current = sessionId;
        voiceBillingRequestIdRef.current = null;
        setVoiceSessionActive(true);
        return sessionId;
      } catch {
        toast({ title: "Voice session শুরু হয়নি", description: "সংযোগ যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
        return null;
      }
    })();
    voiceBillingStartPromiseRef.current = request;
    try {
      return await request;
    } finally {
      if (voiceBillingStartPromiseRef.current === request) voiceBillingStartPromiseRef.current = null;
    }
  };

  const endVoiceBillingSession = () => {
    voiceSessionGenerationRef.current += 1;
    const sessionId = voiceBillingSessionRef.current ?? voiceBillingRequestIdRef.current;
    voiceBillingSessionRef.current = null;
    voiceBillingRequestIdRef.current = null;
    setVoiceSessionActive(false);
    if (sessionId) {
      void supabase.functions.invoke("voice-session", { body: { action: "end", sessionId } }).catch(() => undefined);
    }
  };

  useEffect(() => { void refreshCreditStatus(); }, [refreshCreditStatus]);

  useEffect(() => {
    let active = true;
    const loadHistoryPreference = () => {
      if (!user?.id) {
        setHistoryEnabled(true);
        setHistoryPreferenceLoaded(true);
        return;
      }
      setHistoryPreferenceLoaded(false);
      void supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
        if (!active) return;
        setHistoryEnabled(!error && parseProfilePreferences(data?.preferences).chatHistoryEnabled);
        setHistoryPreferenceLoaded(true);
      });
    };
    loadHistoryPreference();
    window.addEventListener("ssc-chat-history-preference", loadHistoryPreference);
    return () => {
      active = false;
      window.removeEventListener("ssc-chat-history-preference", loadHistoryPreference);
    };
  }, [user?.id]);

  useEffect(() => {
    const refresh = () => setUiCustomization(readUICustomization());
    window.addEventListener(UI_CUSTOMIZATION_EVENT, refresh);
    return () => window.removeEventListener(UI_CUSTOMIZATION_EVENT, refresh);
  }, []);

  useEffect(() => {
    if (!user) {
      setAssistantName(DEFAULT_PROFILE_PREFERENCES.assistantName);
      return;
    }
    let active = true;
    void supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active || error) return;
        const preferences = parseProfilePreferences(data?.preferences);
        setAssistantName(preferences.assistantName);
        const raw = typeof data?.preferences === "object" && data.preferences !== null && !Array.isArray(data.preferences)
          ? data.preferences as Record<string, unknown> : {};
        setAiMemoryContext(raw.aiMemoryEnabled === true
          ? parseAiMemories(raw.aiMemories).slice(0, 12).map((entry) => "[" + entry.category + "] " + entry.content)
          : []);
      });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    setSelectedVoicePersonaId(loadSelectedVoicePersonaId(user?.id ?? null));
  }, [user?.id]);

  useEffect(() => {
    if (!sessionParam || !user?.id || isPrivateChat) return;
    let active = true;
    void loadCloudChat(user.id, sessionParam)
      .then((chat) => {
        if (!active || !chat) return;
        replaceChatSession(chat);
        setSessionId(chat.id);
        setMessages(chat.messages as Message[]);
        setVoiceConversation(isVoiceConversationTitle(chat.title));
      })
      .catch(() => {
        if (active) toast({ title: "চ্যাট লোড হয়নি", description: "ইন্টারনেট যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
      });
    return () => { active = false; };
  }, [sessionParam, user?.id, toast, isPrivateChat]);

  useEffect(() => {
    if (headerMenu) void refreshCreditStatus();
  }, [headerMenu, refreshCreditStatus]);

  useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);
  useEffect(() => { voiceVisibleRef.current = voicePanel || voiceMinimized; }, [voicePanel, voiceMinimized]);

  useEffect(() => {
    if (autoStartedRef.current) return;
    autoStartedRef.current = true;
    if (queryQ && (messages.length === 0 || commandRunId)) {
      const requestKey = commandRunId ? `ssc_chat_command_run_${commandRunId}` : "";
      let alreadySent = false;
      if (requestKey) {
        try {
          alreadySent = sessionStorage.getItem(requestKey) === "1";
          if (!alreadySent) sessionStorage.setItem(requestKey, "1");
        } catch { /* Continue without the browser's optional duplicate-submit cache. */ }
      }
      if (!alreadySent) {
        const upload = action === "attach-upload" ? takePendingChatUpload() : null;
        if (upload?.kind === "image") sendMessage(queryQ, upload.dataUrl, { extraImages: upload.extraDataUrls?.slice(0, MAX_CHAT_IMAGES - 1) });
        else if (upload?.kind === "file") sendMessage(`${queryQ}\n\n[File: ${upload.name}]\n${upload.text}`);
        else sendMessage(queryQ);
      }
    } else if (mode === "funny-game" && messages.length === 0) {
      sendMessage(buildGamePrompt());
    } else if (mode === "trading" && messages.length === 0) {
      sendMessage(
        `তুমি একজন Trading Chart Analysis AI। ইউজার চার্ট/ক্যান্ডেলস্টিক ছবি বা প্রশ্ন দিলে সহায়ক বিশ্লেষণ দাও — নিশ্চিত ভবিষ্যদ্বাণী নয়।

প্রতিটি বিশ্লেষণে দেখাবে:
• Market Trend: Bullish / Bearish / Sideways
• Confidence Score (%) + Up Probability / Down Probability
• Pattern Detection (Double Top, Head & Shoulders, Triangle, Flag, Wedge, Cup & Handle, Breakout ইত্যাদি)
• Candlestick (Doji, Hammer, Engulfing, Morning/Evening Star, Marubozu…)
• Indicators (RSI, MACD, EMA, Bollinger, VWAP, Ichimoku…)
• Entry Zone / Stop Loss / TP1 / TP2 / Risk Level
• Timeframe suggestion
• Final Signal: Strong Buy / Buy / Neutral / Sell / Strong Sell

সবসময় শেষে ডিসক্লেইমার দাও: "⚠️ এটি সম্ভাব্য বিশ্লেষণ, নিশ্চিত সংকেত নয়। বিনিয়োগের আগে নিজে যাচাই করো।"

এখন নিজেকে ছোট করে পরিচয় দাও এবং জিজ্ঞেস করো — চার্ট আপলোড করবে নাকি টেক্সটে প্রশ্ন করবে।`
      );
    } else if (mode === "do-anything" && messages.length === 0) {
      sendMessage("হ্যালো! তুমি আমার পার্সোনাল অ্যাসিস্ট্যান্ট — পড়ালেখা, লেখা, কোডিং, প্ল্যান, ট্রান্সলেট, আইডিয়া, গবেষণা — যা বলব তাই করে দিবে। নিজেকে শর্টভাবে পরিচয় দাও, তারপর জিজ্ঞেস করো আজ কী করতে চাই।");
    } else if ((board || subject) && messages.length === 0) {
      let prompt = "";
      if (mode === "question-bank") {
        prompt = `${board || "সব"} বোর্ডের ${subject || "SSC"} বিষয়ের ${qtype || "সব প্রশ্ন"} Question Bank দাও। অধ্যায়/সাল উল্লেখ না থাকলে বোর্ডে বেশি আসা গুরুত্বপূর্ণ অধ্যায় থেকে সাজিয়ে প্রশ্ন দাও — আগে প্রশ্ন, পরে উত্তরমালা।`;
      } else if (mode === "basic" && chapter) {
        prompt = `${subject || ""} বিষয়ের "${chapter}" অধ্যায়ের সকল মূল সূত্র, সংজ্ঞা ও ধারণা ${guide ? `${guide} গাইডের জন্য স্বাধীন AI পাঠ-সহায়তা হিসেবে` : "Made Easy গাইড স্টাইলে"} দাও।${guide ? " প্রকাশকের মূল গাইডের কপি নয়।" : ""}`;
      } else if (mode === "basic") {
        prompt = `${subject || ""} বিষয়ের Basic ধারণা, সূত্র ও সংজ্ঞা ${guide ? `${guide} গাইডের জন্য স্বাধীন AI পাঠ-সহায়তা হিসেবে` : "Made Easy স্টাইলে"} দাও।${guide ? " প্রকাশকের মূল গাইডের কপি নয়।" : ""}`;
      } else if (mode === "revision") {
        prompt = `${subject || ""}${chapter ? `, "${chapter}"` : ""} এর দ্রুত রিভিশন নোট — গুরুত্বপূর্ণ পয়েন্ট, সূত্র ও সম্ভাব্য প্রশ্ন।`;
      } else if (mode === "test-paper") {
        prompt = `${board} বোর্ডের ${subject || ""}${chapter ? `, ${chapter}` : ""}${year ? `, ${year} সাল` : ""} এর Test Paper স্টাইলে পূর্ণাঙ্গ প্রশ্নপত্র (MCQ + CQ + SQ) দাও।`;
      } else if (mode === "marked") {
        prompt = `${subject || ""} বইয়ের${chapter ? ` "${chapter}"` : ""}${topic ? ` (টপিক: ${topic})` : ""} সবচেয়ে গুরুত্বপূর্ণ "দাগানো" অংশসমূহ — বোর্ডে বারবার আসা প্রশ্ন ও উত্তর Made Easy স্টাইলে দাও।`;
      } else {
        const qtypeLabel = qtype === "mcq" ? "MCQ" : qtype === "cq" ? "সৃজনশীল প্রশ্ন (CQ)" : qtype === "sq" ? "সংক্ষিপ্ত প্রশ্ন (SQ)" : "প্রশ্ন";
        prompt = `${board} বোর্ড${subject ? `, ${subject}` : ""}${chapter ? `, ${chapter}` : ""}${year ? `, ${year} সাল` : ""} এর SSC পরীক্ষার ${qtypeLabel} ও উত্তর দাও।`;
      }
      sendMessage(prompt);
    } else if (action === "scan") {
      setTimeout(() => fileRef.current?.click(), 300);
    } else if (action === "camera") {
      setTimeout(() => cameraRef.current?.click(), 300);
    } else if (action === "file") {
      setTimeout(() => docRef.current?.click(), 300);
    } else if (action === "attach-upload") {
      const upload = takePendingChatUpload();
      if (!upload) toast({ title: "Upload expired", description: "Choose the file again from the tool screen.", variant: "destructive" });
      else if (upload.kind === "image" && upload.extraDataUrls?.length) { setPendingImage(upload.dataUrl); setPendingExtraImages(upload.extraDataUrls.slice(0, MAX_CHAT_IMAGES - 1)); }
      else if (upload.kind === "image") setCropSrc(upload.dataUrl);
      else setInput((value) => `${value}\n\n[File: ${upload.name}]\n${upload.text}`.trim());
    } else if (action === "web") {
      setWebSearch(true);
    } else if (action === "code") {
      setCodeMode(true);
    } else if (action === "model") {
      setModelOpen(true);
      setToolsMenuOpen(true);
    } else if (action === "voice") {
      setTimeout(() => openVoiceAssistant({ preserveConversation: true }), 300);
    }
  }, []);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const onImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length > 1) {
      const allowed = files.filter((file) => file.type.startsWith("image/") && file.size <= 15 * 1024 * 1024);
      try {
        const picked = await Promise.all(allowed.map((file) => shrinkImageFile(file)));
        const current = [pendingImage, ...pendingExtraImages].filter((value): value is string => Boolean(value));
        const { images, dropped } = mergeChatImages(current, picked);
        setPendingImage(images[0] ?? null);
        setPendingExtraImages(images.slice(1));
        if (dropped > 0 || allowed.length < files.length) toast({ title: `একসাথে সর্বোচ্চ ${MAX_CHAT_IMAGES}টি ছবি`, description: "বাড়তি বা খুব বড় ছবি বাদ দেওয়া হয়েছে।" });
      } catch {
        toast({ title: "ছবি পড়া যায়নি", description: "অন্য ছবি দিয়ে চেষ্টা করো।", variant: "destructive" });
      }
      return;
    }
    const f = files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      toast({ title: "ফাইল বড়", description: "৫MB এর কম ছবি দাও", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(f);
  };

  const onDocPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_CHAT_TEXT_ATTACHMENT_BYTES) {
      toast({ title: "ফাইল বড়", description: "২ MB-এর কম টেক্সট বা PDF ফাইল দাও।", variant: "destructive" });
      return;
    }

    setIsReadingAttachment(true);
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const extractedText = isPdf ? await extractPdfText(file) : await file.text();
      const text = extractedText.trim().slice(0, MAX_CHAT_ATTACHMENT_TEXT_LENGTH);
      if (!text) {
        toast({ title: "ফাইলের লেখা পাওয়া যায়নি", description: "ফাইলটি খোলা বা পড়া যাচ্ছে না।", variant: "destructive" });
        return;
      }
      setPendingTextAttachment({ name: file.name, text });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "attachment_unavailable";
      const description = reason === "pdf_has_no_selectable_text"
        ? "স্ক্যান করা PDF-এর লেখা পড়া যায়নি; শুধু নির্বাচনযোগ্য লেখা থাকা PDF সমর্থিত।"
        : reason === "attachment_too_large"
          ? "২ MB-এর কম PDF ফাইল দাও।"
          : "ফাইলটি পড়া যায়নি। অন্য ফাইল দিয়ে চেষ্টা করো।";
      toast({ title: "ফাইল যুক্ত হয়নি", description, variant: "destructive" });
    } finally {
      setIsReadingAttachment(false);
    }
  };

  useEffect(() => {
    if (isLoading || !messages.length || !historyPreferenceLoaded || !shouldPersistChatSession(privacyMode, historyEnabled)) return;
    const existing = getChat(sessionId);
    const canSync = !existing || existing.ownerId === user?.id;
    upsertChat(sessionId, messages, canSync ? user?.id : undefined);
    if (!user?.id || !canSync) return;
    let chat = getChat(sessionId);
    if (chat && voiceConversation) {
      const nextTitle = voiceConversationTitle(chat.title);
      if (nextTitle !== chat.title) {
        renameChat(sessionId, nextTitle);
        chat = getChat(sessionId);
      }
    }
    if (chat) {
      void saveChatToCloud(user.id, chat).catch(() => {
        toast({ title: "চ্যাট এই ডিভাইসে রাখা হয়েছে", description: "ইন্টারনেট ফিরলে আবার সিঙ্ক করার চেষ্টা করো।" });
      });
    }
  }, [messages, isLoading, sessionId, user?.id, toast, historyPreferenceLoaded, historyEnabled, privacyMode, voiceConversation]);

  const newChat = () => {
    setToolsMenuOpen(false);
    if ((input.trim() || pendingImage || pendingTextAttachment || messages.length) &&
      !window.confirm("নতুন চ্যাট শুরু করলে বর্তমান লেখা ও কথোপকথন মুছে যাবে। চালিয়ে যাবে?")) return;
    closeVoiceAssistant();
    setMessages([]); setInput(""); setPendingImage(null); setPendingExtraImages([]); setPendingTextAttachment(null);
    setSessionId(crypto.randomUUID());
    setVoiceConversation(false);
    versionRef.current = 0;
    toast({ title: "🆕 নতুন চ্যাট শুরু" });
  };

  const reviewResult = (content: string, actionKey: string) => {
    const act = REVIEW_ACTIONS.find((a) => a.key === actionKey) || REVIEW_ACTIONS[0];
    versionRef.current += 1;
    pendingReviewRef.current = { version: versionRef.current, label: act.label };
    sendMessage(`${act.prompt}\n\n---\n${content.slice(0, 4000)}`);
  };




  // ---- VOICE: browser transcription + authenticated chat + shared TTS ----
  const stopMicrophoneCapture = () => {
    if (inputMeterFrameRef.current !== null) window.cancelAnimationFrame(inputMeterFrameRef.current);
    inputMeterFrameRef.current = null;
    inputAudioSourceRef.current?.disconnect();
    inputAnalyserRef.current?.disconnect();
    inputAudioSourceRef.current = null;
    inputAnalyserRef.current = null;
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== "closed") {
      void inputAudioContextRef.current.close().catch(() => undefined);
    }
    inputAudioContextRef.current = null;
    microphoneStreamRef.current?.getTracks().forEach((track) => track.stop());
    microphoneStreamRef.current = null;
    setInputLevel(0);
  };

  const stopSpeaking = () => {
    speechRunRef.current += 1;
    // An interruption also drops the sentences of a live reply that were waiting to be spoken.
    liveSpeechRef.current?.cancel();
    stopAiSpeaking();
    setIsSpeaking(false);
    setOutputLevel(0);
  };

  const getActiveVoiceSettings = useCallback(() => {
    const settings = getAiSettings();
    const persona = getVoicePersona(selectedVoicePersonaId);
    if (!persona) return settings;
    return {
      ...settings,
      aiName: persona.name,
      voiceGender: persona.gender,
      voicePitch: persona.pitch,
      voicePersonaId: persona.id,
    };
  }, [selectedVoicePersonaId]);

  const speak = useCallback((text: string, onEnd?: () => void, voiceSettings?: ReturnType<typeof getActiveVoiceSettings>) => {
    const clean = stripMd(text);
    if (!clean) { onEnd?.(); return; }
    const segments = splitChatSpeechSegments(clean);
    if (!segments.length) { onEnd?.(); return; }
    const sequence = ++speechRunRef.current;
    const baseSettings = voiceSettings ?? getActiveVoiceSettings();
    let segmentIndex = 0;
    let finished = false;
    const finish = () => {
      if (finished || speechRunRef.current !== sequence) return;
      finished = true;
      setIsSpeaking(false);
      setOutputLevel(0);
      onEnd?.();
    };
    const speakNextSegment = () => {
      if (speechRunRef.current !== sequence) return;
      const segment = segments[segmentIndex++];
      if (!segment) { finish(); return; }
      void speakSmart(segment.text, { ...baseSettings, voiceLanguage: segment.language }, {
        onStart: () => { if (speechRunRef.current === sequence) setIsSpeaking(true); },
        onAmplitude: (level) => { if (speechRunRef.current === sequence) setOutputLevel(level); },
        onEnd: speakNextSegment,
        onUnavailable: () => {
          if (speechRunRef.current === sequence) {
            setIsSpeaking(false);
            setOutputLevel(0);
          }
        },
      }).catch(() => speakNextSegment());
    };
    speakNextSegment();
  }, [getActiveVoiceSettings]);

  const selectVoicePersona = (id: VoicePersonaId) => {
    const persona = getVoicePersona(id);
    if (!persona) return;
    stopSpeaking();
    setSelectedVoicePersonaId(id);
    saveSelectedVoicePersonaId(user?.id ?? null, id);
  };

  const playVoicePersonaGreeting = (id: VoicePersonaId, introduction = false, onEnd?: () => void) => {
    const persona = getVoicePersona(id);
    if (!persona) { onEnd?.(); return; }
    const settings = getAiSettings();
    const voiceSettings = {
      ...settings,
      aiName: persona.name,
      voiceGender: persona.gender,
      voicePitch: persona.pitch,
      voicePersonaId: persona.id,
      ...(introduction && settings.voiceLanguage.toLowerCase().startsWith("bn") ? { voiceLanguage: "bn-BD" } : {}),
    };
    speak(getVoicePersonaGreeting(id, voiceSettings.voiceLanguage), onEnd, voiceSettings);
  };

  useEffect(() => {
    if (action !== "read-aloud" || readAloudHandledRef.current) return;
    readAloudHandledRef.current = true;
    const latestAnswer = [...messages].reverse().find((message) => message.role === "assistant")?.content;
    if (latestAnswer) speak(latestAnswer);
    else toast({ title: "No answer to read aloud yet", variant: "destructive" });
  }, [action, messages, speak, toast]);

  const startVoice = async (auto = false, language = getAiSettings().voiceLanguage) => {
    if (voiceVisibleRef.current) {
      if (startingVoiceRef.current) return;
      startingVoiceRef.current = true;
      try {
        let assistant = voiceAssistantRef.current;
        if (!assistant) {
          assistant = new VoiceAssistant({
            language: language.toLowerCase().startsWith("en") ? "en-US" : "bn-BD",
            onStateChange: (state) => {
              setVoiceControllerState(state);
              setIsRecording(state === "listening");
              setIsTranscribing(state === "processing");
              if (state === "listening") {
                setMicPermission("granted");
                setMicReady(true);
              }
            },
            onInterimTranscript: setTranscript,
            onTranscript: (turn) => {
              if (turn.role === "user") setTranscript(turn.content);
            },
            onInputLevel: setInputLevel,
            onError: (error) => {
              const code = error.message;
              if (code.includes("permission_denied")) setMicPermission("denied");
              else if (code.includes("unsupported")) setMicPermission("unsupported");
              toast({
                title: code.includes("permission_denied") ? "মাইক্রোফোন চালু হয়নি" : "Voice ত্রুটি",
                description: code.includes("permission_denied")
                  ? "Browser permission দিন, তারপর আবার চেষ্টা করো।"
                  : code.includes("unsupported")
                    ? "এই browser-এ voice recognition বা audio recording সমর্থিত নয়।"
                    : voiceErrorMessage(code),
                variant: "destructive",
              });
            },
            onQuestion: async (question) => {
              assistant?.pause();
              const sendQuestion = sendVoiceQuestionRef.current;
              if (!sendQuestion) throw new Error("voice_request_unavailable");
              try {
                await sendQuestion(question);
              } finally {
                if (!liveSpeechRef.current) assistant?.resume();
              }
            },
          });
          voiceAssistantRef.current = assistant;
        }
        assistant.setLanguage(language.toLowerCase().startsWith("en") ? "en-US" : "bn-BD");
        await assistant.start();
        setMicPermission("granted");
        setMicReady(true);
      } catch {
        setIsRecording(false);
        setIsTranscribing(false);
        setMicReady(false);
        voiceModeRef.current = false;
        setVoiceMode(false);
      } finally {
        startingVoiceRef.current = false;
      }
      return;
    }

    const SpeechRecognition = getSpeechRecognitionConstructor();
    const useServerTranscription = prefersServerTranscription(Boolean(SpeechRecognition)) && canRecordAudio();
    if (!SpeechRecognition && !useServerTranscription) {
      setMicPermission("unsupported");
      toast({ title: "Voice সাপোর্ট নেই", description: "এই ডিভাইসে কণ্ঠ রেকর্ড করা যাচ্ছে না।", variant: "destructive" });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicPermission("unsupported");
      toast({ title: "মাইক্রোফোন সাপোর্ট নেই", description: "এই browser-এ microphone access চালু করা যায়নি।", variant: "destructive" });
      return;
    }
    if (startingVoiceRef.current) return;
    startingVoiceRef.current = true;
    stopMicrophoneCapture();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      microphoneStreamRef.current = stream;
      setMicPermission("granted");
      setMicReady(true);

      if (typeof window.AudioContext === "function") {
        try {
          const context = new window.AudioContext();
          const source = context.createMediaStreamSource(stream);
          const analyser = context.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          inputAudioContextRef.current = context;
          inputAudioSourceRef.current = source;
          inputAnalyserRef.current = analyser;
          const samples = new Uint8Array(analyser.fftSize);
          let lastUpdate = 0;
          const readInputLevel = () => {
            if (inputAnalyserRef.current !== analyser || !stream.active) return;
            analyser.getByteTimeDomainData(samples);
            const meanSquare = samples.reduce((sum, sample) => {
              const centered = (sample - 128) / 128;
              return sum + centered * centered;
            }, 0) / samples.length;
            const now = performance.now();
            if (now - lastUpdate > 70) {
              setInputLevel(Math.min(1, Math.sqrt(meanSquare) * 3));
              lastUpdate = now;
            }
            inputMeterFrameRef.current = window.requestAnimationFrame(readInputLevel);
          };
          void context.resume().then(readInputLevel).catch(() => setInputLevel(0));
        } catch {
          setInputLevel(0);
        }
      }

      try { const active = recogRef.current; if (active?.abort) active.abort(); else active?.stop(); } catch { /* Recognition may already be stopped. */ }
      const recognition: SpeechRecognitionLike = useServerTranscription ? new ServerSpeechRecognition(stream) : new SpeechRecognition();
      if (recognition instanceof ServerSpeechRecognition) {
        recognition.onprocessing = () => { setIsRecording(false); setIsTranscribing(true); };
      }
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      let delivered = false;
      let failed = false;
      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        setTranscript((finalText || interim).trim());
        const text = finalText.trim();
        if (!text) return;
        if (auto || voiceModeRef.current) {
          delivered = true;
          silentListenRestartsRef.current = 0;
          sendMessage(text, undefined, { voiceRequest: voiceVisibleRef.current });
        } else {
          setInput((previous) => previous + (previous ? " " : "") + text);
        }
      };
      recognition.onend = () => {
        setIsRecording(false);
        setIsTranscribing(false);
        recogRef.current = null;
        stopMicrophoneCapture();
        // A voice call keeps listening through silence until the student mutes or closes it.
        // Device recognition only: recorded audio is not re-sent for transcription on every pause.
        if (!delivered && !failed && !useServerTranscription && voiceModeRef.current && voiceVisibleRef.current && !suppressVoiceRestartRef.current && silentListenRestartsRef.current < 20) {
          silentListenRestartsRef.current += 1;
          window.setTimeout(() => {
            if (voiceModeRef.current && voiceVisibleRef.current && !recogRef.current && !submittingRef.current) void startVoice(true, language);
          }, 400);
        }
      };
      recognition.onerror = (event) => {
        if (event.error !== "no-speech") failed = true;
        setIsRecording(false);
        if (event.error === "no-speech") setTranscript("");
        if (event.error !== "no-speech" && event.error !== "aborted") {
          toast({ title: "Voice ত্রুটি", description: voiceErrorMessage(event.error), variant: "destructive" });
        }
        stopMicrophoneCapture();
      };
      recogRef.current = recognition;
      // The voice session is charged when the first spoken question is sent, not when the microphone opens.
      recognition.start();
      setIsRecording(true);
    } catch (error) {
      if (voicePanel) endVoiceBillingSession();
      stopMicrophoneCapture();
      // No microphone: show the call as muted instead of pretending to listen.
      voiceModeRef.current = false;
      setVoiceMode(false);
      setMicReady(false);
      setMicPermission(error instanceof DOMException && ["NotAllowedError", "PermissionDeniedError"].includes(error.name) ? "denied" : "unknown");
      toast({
        title: "মাইক্রোফোন চালু হয়নি",
        description: error instanceof DOMException && ["NotAllowedError", "PermissionDeniedError"].includes(error.name)
          ? "Browser permission দিন, তারপর আবার চেষ্টা করো।"
          : "মাইক্রোফোন যাচাই করে আবার চেষ্টা করো।",
        variant: "destructive",
      });
    } finally {
      startingVoiceRef.current = false;
    }
  };

  const stopVoice = () => {
    const voiceRequest = voiceRequestAbortRef.current;
    voiceRequestAbortRef.current = null;
    voiceRequest?.abort(new DOMException("Voice request cancelled", "AbortError"));
    voiceAssistantRef.current?.stop();
    voiceAssistantRef.current = null;
    setVoiceControllerState("idle");
    const recognition = recogRef.current;
    recogRef.current = null;
    try { recognition?.stop(); } catch { /* Recognition may already be stopped. */ }
    setIsRecording(false);
    stopMicrophoneCapture();
  };

  const toggleVoiceMode = () => {
    if (voiceMode || voiceModeRef.current) {
      voiceModeRef.current = false;
      setVoiceMode(false);
      stopVoice();
      stopSpeaking();
      toast({ title: "🎙️ Voice মোড বন্ধ" });
    } else {
      voiceModeRef.current = true;
      setVoiceMode(true);
      toast({ title: "🎙️ Voice মোড চালু", description: "কথা বলো — AI ভয়েসে উত্তর দিবে" });
      void startVoice(true, getAiSettings().voiceLanguage);
    }
  };

  const openVoiceAssistant = (options: { announceWelcome?: boolean; preserveConversation?: boolean } = {}) => {
    const { announceWelcome = true, preserveConversation = false } = options;
    setToolsMenuOpen(false);
    if (!preserveConversation && !voiceConversation && messages.length > 0 && !isLoading) {
      setMessages([]);
      setSessionId(crypto.randomUUID());
      setInput("");
      removeSessionParameter();
    }
    setVoiceMinimized(false);
    setVoiceConversation(true);
    setVoicePanel(true);
    // Like a call: the microphone starts with the assistant (the browser asks for permission the first time).
    voiceVisibleRef.current = true;
    voiceModeRef.current = true;
    silentListenRestartsRef.current = 0;
    setVoiceMode(true);
    const startListening = () => {
      if (!voiceVisibleRef.current || !voiceModeRef.current) return;
      void startVoice(true, getAiSettings().voiceLanguage);
    };
    beginVoiceAssistantSession(
      announceWelcome,
      (onWelcomeEnd) => playVoicePersonaGreeting(selectedVoicePersonaId, true, onWelcomeEnd),
      startListening,
    );
  };

  const closeVoiceAssistant = () => {
    voiceVisibleRef.current = false;
    voiceModeRef.current = false;
    setVoiceMode(false);
    endVoiceBillingSession();
    stopVoice();
    stopSpeaking();
    setVoicePanel(false);
    setVoiceMinimized(false);
    setTranscript("");
  };

  const removeSessionParameter = () => {
    const nextParams = new URLSearchParams(location.search);
    nextParams.delete("session");
    const suffix = nextParams.toString();
    navigate(`${location.pathname}${suffix ? `?${suffix}` : ""}`, { replace: true });
  };

  const newVoiceConversation = () => {
    if (isLoading) return;
    closeVoiceAssistant();
    setMessages([]);
    setInput("");
    setPendingImage(null);
    setPendingExtraImages([]);
    setPendingTextAttachment(null);
    setTranscript("");
    setSessionId(crypto.randomUUID());
    setVoiceConversation(true);
    lastSpokenRef.current = "";
    versionRef.current = 0;
    removeSessionParameter();
    setVoicePanel(true);
  };

  const clearVoiceConversation = async () => {
    if (isLoading || !window.confirm("বর্তমান voice conversation এবং এর সংরক্ষিত history মুছে যাবে। চালিয়ে যাবে?")) return;
    const currentChat = getChat(sessionId);
    if (currentChat?.ownerId && currentChat.ownerId !== user?.id) {
      toast({ title: "এই কথোপকথন মুছতে পারবে না", variant: "destructive" });
      return;
    }
    try {
      if (user?.id && !isPrivateChat) await deleteChatFromCloud(user.id, sessionId);
    } catch {
      toast({ title: "সংরক্ষিত history মুছতে পারেনি", description: "ইন্টারনেট যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    permanentlyDeleteChat(sessionId);
    closeVoiceAssistant();
    setMessages([]);
    setInput("");
    setPendingImage(null);
    setPendingExtraImages([]);
    setPendingTextAttachment(null);
    setSessionId(crypto.randomUUID());
    setVoiceConversation(true);
    lastSpokenRef.current = "";
    versionRef.current = 0;
    removeSessionParameter();
    setVoicePanel(true);
  };

  useEffect(() => () => {
    voiceSessionGenerationRef.current += 1;
    const activeVoiceSession = voiceBillingSessionRef.current ?? voiceBillingRequestIdRef.current;
    voiceBillingSessionRef.current = null;
    voiceBillingRequestIdRef.current = null;
    if (activeVoiceSession) {
      void supabase.functions.invoke("voice-session", { body: { action: "end", sessionId: activeVoiceSession } });
    }
    voiceModeRef.current = false;
    try { const active = recogRef.current; if (active?.abort) active.abort(); else active?.stop(); } catch { /* Recognition may already be stopped during unmount. */ }
    microphoneStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== "closed") {
      void inputAudioContextRef.current.close().catch(() => undefined);
    }
    speechRunRef.current += 1;
    stopAiSpeaking();
  }, []);

  // Per-mode wallpaper behind the Ask bar
  const modeBg: Record<string, string> = {
    "funny-game": "linear-gradient(135deg,#ff9a9e 0%,#fad0c4 50%,#fbc2eb 100%)",
    "do-anything": "linear-gradient(135deg,#0f172a 0%,#1e3a8a 50%,#7c3aed 100%)",
    "trading": "linear-gradient(135deg,#052e16 0%,#065f46 40%,#7c2d12 100%)",
    "question-bank": "linear-gradient(135deg,#1e3a8a 0%,#4338ca 60%,#0e7490 100%)",
    "ask": "linear-gradient(135deg,#0b1120 0%,#1e293b 50%,#4c1d95 100%)",
  };
  const bg = modeBg[mode || ""] || "linear-gradient(135deg,#0b1120 0%,#1e293b 60%,#312e81 100%)";

  const sendParallelMessage = async (text: string, imageData?: string, options: { voiceRequest?: boolean; extraImages?: string[] } = {}) => {
    const img = imageData ?? pendingImage;
    const extras = imageData ? (options.extraImages ?? []) : pendingExtraImages;
    const restoreImages = () => { setPendingImage(img ?? null); setPendingExtraImages(extras); };
    const textAttachment = pendingTextAttachment;
    const messageText = formatChatAttachmentPrompt(text, textAttachment);
    if ((!messageText.trim() && !img) || submittingRef.current) return;
    if (!user || !session?.access_token) {
      setInput(text);
      toast({ title: "লগইন করো", description: "Multi-Model AI ব্যবহারে অ্যাকাউন্ট দরকার।", variant: "destructive" });
      return;
    }

    submittingRef.current = true;
    const requestId = crypto.randomUUID();
    const displayContent = [text.trim(), textAttachment ? `📎 ${textAttachment.name}` : ""].filter(Boolean).join("\n\n") || (img ? "📷 ছবি বিশ্লেষণ" : messageText);
    const userMsg: Message = { role: "user", content: displayContent, image: img || undefined, extraImages: extras.length ? extras : undefined };
    const nextMessages: Message[] = [...messages, userMsg, { role: "assistant", content: "", multiResponses: [] }];
    setMessages(nextMessages);
    setInput("");
    setPendingImage(null);
    setPendingExtraImages([]);
    setIsLoading(true);
    beginThinkingIndicator();

    let parallelAssistantRaw = "";
    let parallelCompleted = false;
    let parallelFailed = false;
    const updateResponses = (event: unknown) => {
      const eventRecord = typeof event === "object" && event !== null && !Array.isArray(event)
        ? event as Record<string, unknown>
        : {};
      if (eventRecord.type === "credit-refunded") {
        const refundedStatus = parseChatCreditStatus(eventRecord.creditStatus);
        if (refundedStatus) setCreditStatus(refundedStatus);
      }
      if (eventRecord.type === "final-delta" && typeof eventRecord.content === "string") parallelAssistantRaw += eventRecord.content;
      if (eventRecord.type === "final-complete") parallelCompleted = true;
      if (eventRecord.type === "final-error") parallelFailed = true;
      setMessages((previous) => {
        const lastIndex = previous.length - 1;
        const last = previous[lastIndex];
        if (!last || last.role !== "assistant") return previous;
        const multiResponses = applyParallelAiEvent(last.multiResponses ?? [], event);
        let content = last.content;
        if (eventRecord.type === "final-delta" && typeof eventRecord.content === "string") content += eventRecord.content;
        if (eventRecord.type === "final-error" && typeof eventRecord.message === "string") content = content ? `${content}\n\n${eventRecord.message}` : eventRecord.message;
        const outcomeStatus = eventRecord.type === "final-error"
          ? parallelAssistantRaw.trim() ? "partial" : "failed"
          : eventRecord.type === "final-complete" ? "complete" : last.outcomeStatus;
        const updated: Message = { ...last, multiResponses, content, outcomeStatus };
        return previous.map((message, index) => index === lastIndex ? updated : message);
      });
    };

    try {
      const response = await fetch(PARALLEL_CHAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          requestId,
          mode,
          assistantPersonaId: selectedVoicePersonaId,
          ...(options.voiceRequest ? { voiceResponseLength: getAiSettings().voiceResponseLength ?? 1 } : {}),
          privacyMode,
          sessionId,
          voiceRequest: options.voiceRequest === true,
          ...(options.voiceRequest && voiceBillingSessionRef.current ? { voiceSessionId: voiceBillingSessionRef.current } : {}),
          modes: { webSearch, codeMode, thinkingMode },
          messages: [...messages, userMsg].map((message, index) => {
            const isLatest = index === messages.length;
            const content = isLatest ? messageText || message.content : message.content;
            return message.image
              ? { role: message.role, content: [{ type: "text", text: content }, ...messageImages(message).map((url) => ({ type: "image_url", image_url: { url } }))] }
              : { role: message.role, content };
          }),
        }),
      });
      const status = parseChatCreditHeader(response.headers);
      if (status) setCreditStatus(status);
      if (response.status === 403) {
        setMessages([...messages, userMsg, { role: 'assistant', content: 'এই অনুরোধ তোমার অ্যাকাউন্টে পাওয়া যাচ্ছে না। ক্লাস ১–৮-এর জন্য নিজের বইয়ের অনুশীলন বেছে নাও।', outcomeStatus: "failed" }]);
        return;
      }

      if (response.status === 401) {
        setMessages(messages);
        setInput(text);
        restoreImages();
        toast({ title: "আবার লগইন করো", description: "তোমার সেশন যাচাই করা যায়নি।", variant: "destructive" });
        return;
      }
      if (response.status === 402) {
        const body: unknown = await response.json().catch(() => null);
        const updated = parseChatCreditStatus(body);
        if (updated) setCreditStatus(updated);
        setMessages(messages);
        setInput(text);
        restoreImages();
        const isLearnerLimit = typeof body === "object" && body !== null && "error" in body && body.error === "insufficient_credits";
        toast({ title: isLearnerLimit ? "আজকের Free credits শেষ" : "AI পরিষেবার ক্রেডিট শেষ", description: isLearnerLimit ? `বাকি: ${updated?.remaining ?? 0}/100 credits.` : "এটি তোমার দৈনিক চ্যাট ক্রেডিটের সীমা নয়।", variant: "destructive" });
        return;
      }
      if (!response.ok || !response.body) {
        setMessages(messages);
        setInput(text);
        restoreImages();
        toast({ title: "Multi-Model উত্তর শুরু হয়নি", description: "পরে আবার চেষ্টা করো।", variant: "destructive" });
        return;
      }

      setPendingTextAttachment(null);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try { updateResponses(JSON.parse(data)); } catch { /* Ignore incomplete stream frames. */ }
        }
      }
      if (!parallelCompleted && !parallelFailed) {
        parallelFailed = true;
        updateResponses({ type: "final-error", message: "উত্তর সম্পূর্ণ হওয়ার আগে সংযোগ শেষ হয়েছে। আংশিক উত্তর রাখা হয়েছে; পরে নিজে আবার চেষ্টা করো।" });
      }
    } catch {
      parallelFailed = true;
      if (!parallelAssistantRaw) setMessages(messages);
      else setMessages((previous) => previous.map((message, index) => index === previous.length - 1 && message.role === "assistant" ? { ...message, outcomeStatus: "partial" } : message));
      setInput(text);
      restoreImages();
      setPendingTextAttachment(textAttachment);
      toast({ title: "Multi-Model উত্তর থেমে গেছে", description: "যে উত্তরগুলো এসেছে সেগুলো রাখা হয়েছে; আবার পাঠাতে নতুন করে চেষ্টা করো।", variant: "destructive" });
    } finally {
      setIsLoading(false);
      submittingRef.current = false;
    }

    const spokenAnswer = parseAssistantStream(parallelAssistantRaw).content;
    const shouldSpeak = shouldSpeakVoiceReply({ userRequested: true, voicePanel: voiceVisibleRef.current, voiceMode: voiceModeRef.current, voiceReplyEnabled: getAiSettings().voiceReply });
    if (shouldSpeak && parallelCompleted && !parallelFailed && spokenAnswer && spokenAnswer !== lastSpokenRef.current) {
      lastSpokenRef.current = spokenAnswer;
      speak(spokenAnswer, () => {
        if (voiceModeRef.current && !suppressVoiceRestartRef.current) window.setTimeout(() => void startVoice(true, getAiSettings().voiceLanguage), 250);
      });
    } else if (voiceModeRef.current) {
      window.setTimeout(() => void startVoice(true, getAiSettings().voiceLanguage), 250);
    }
  };

  const generateChatImage = async (text: string, prompt: string) => {
    if (submittingRef.current) return;
    if (!user || !session?.access_token) {
      toast({ title: "লগইন করো", description: "ছবি বানাতে অ্যাকাউন্ট দরকার।", variant: "destructive" });
      return;
    }
    submittingRef.current = true;
    const base = [...messages, { role: "user" as const, content: text.trim() }];
    shouldAutoScrollRef.current = true;
    setMessages([...base, { role: "assistant", content: "🎨 ছবি তৈরি হচ্ছে..." }]);
    setInput("");
    setIsLoading(true);
    try {
      const data = await createAiImage(prompt, privacyMode);
      setGeneratedImageResults((current) => ({ ...current, [data.image]: data }));
      if (privacyMode === 'normal' && !data.saved) toast({ title: 'ছবি তৈরি হয়েছে, সংগ্রহে জমা হয়নি', description: 'Save to Image Store চাপলে নতুন AI খরচ ছাড়াই জমা হবে।' });
      setMessages([...base, { role: "assistant", content: "তোমার ছবি তৈরি হয়েছে ✨", image: data.image }]);
    } catch (error) {
      setMessages([...base, { role: "assistant", content: error instanceof Error ? error.message : "ছবি তৈরি করা যায়নি, ইন্টারনেট দেখে আবার চেষ্টা করো।" }]);
    } finally {
      setIsLoading(false);
      submittingRef.current = false;
      setChatActivityStatus("");
    }
  };

  const saveExplicitMemoryFromMessage = async (message: string) => {
    const request = extractExplicitMemoryRequest(message);
    if (!request) return;
    if (request.sensitive) {
      toast({ title: "গোপন তথ্য Memory-তে রাখা হয়নি", description: "Password, code, key বা contact detail মনে রাখা হবে না।", variant: "destructive" });
      return;
    }
    if (privacyMode !== "normal") {
      toast({ title: "Private Chat-এ Memory রাখা হয় না", description: "Normal Chat-এ ফিরে AI Memory চালু করে আবার বলো।", variant: "destructive" });
      return;
    }
    if (!user?.id) {
      toast({ title: "সাইন ইন দরকার", description: "Memory তোমার account-এ সংরক্ষণ করতে sign in করো।", variant: "destructive" });
      return;
    }
    setChatActivityStatus("Memory Updating…");
    const { data, error: readError } = await supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle();
    if (readError || !data) {
      setChatActivityStatus("");
      toast({ title: "Memory সংরক্ষণ হয়নি", description: "Profile setting যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    const preferences = typeof data.preferences === "object" && data.preferences !== null && !Array.isArray(data.preferences)
      ? data.preferences as Record<string, unknown>
      : {};
    if (preferences.aiMemoryEnabled !== true) {
      setChatActivityStatus("");
      toast({ title: "AI Memory বন্ধ আছে", description: "AI Memory পাতায় গিয়ে আগে এটি চালু করো।", variant: "destructive" });
      return;
    }
    const now = new Date().toISOString();
    const entry: AiMemoryEntry = {
      id: crypto.randomUUID(),
      category: inferMemoryCategory(request.content),
      content: request.content,
      createdAt: now,
      updatedAt: now,
    };
    const existing = parseAiMemories(preferences.aiMemories);
    const aiMemories = addAiMemoryEntry(existing, entry);
    setAiMemoryContext(aiMemories.slice(0, 12).map((item) => "[" + item.category + "] " + item.content));
    const oldLogs = Array.isArray(preferences.memoryUpdateLogs) ? preferences.memoryUpdateLogs.filter((item) => typeof item === "object" && item !== null && !Array.isArray(item)) : [];
    const memoryUpdateLogs = [{ id: crypto.randomUUID(), action: "saved", category: entry.category, createdAt: now }, ...oldLogs].slice(0, 20);
    const { error: saveError } = await supabase.from("profiles").update({
      preferences: { ...preferences, aiMemories, memoryUpdateLogs } as unknown as Json,
    }).eq("user_id", user.id);
    if (saveError) {
      setChatActivityStatus("");
      toast({ title: "Memory সংরক্ষণ হয়নি", description: "সংযোগ যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    setChatActivityStatus("Memory Saved");
    toast({ title: "Memory সংরক্ষণ হয়েছে", description: AI_MEMORY_CATEGORY_LABELS[entry.category] });
  };

  const sendMessage = async (text: string, imageData?: string, options: { forceSingle?: boolean; displayContent?: string; voiceRequest?: boolean; extraImages?: string[] } = {}) => {
    if (isReadingAttachment) return;
    const imagePrompt = !imageData && !pendingImage ? resolveChatImageRequest(text) : null;
    if (imagePrompt) {
      await generateChatImage(text, imagePrompt);
      return;
    }
    if (options.voiceRequest && !await startVoiceBillingSession()) return;
    await saveExplicitMemoryFromMessage(text);
    const suggestionMatch = text.trim().match(/^\/suggest(?:\s+([\s\S]+))?$/iu);
    const suggestionTopic = suggestionMatch?.[1]?.trim();
    let requestText = suggestionMatch
      ? suggestionTopic
        ? buildStudySuggestionPrompt({ topic: suggestionTopic })
        : "শিক্ষার্থীকে কোন বিষয় বা অধ্যায়ের জন্য অনুশীলনের পরামর্শ দরকার, তা একবার জিজ্ঞেস করো।"
      : resolveChatSlashCommand(text);
    const recallRequested = shouldCheckSavedHistory(requestText, privacyMode, historyEnabled && historyPreferenceLoaded);
    if (recallRequested && user?.id) {
      try {
        const [cloudChats, localChats] = await Promise.all([loadCloudChats(user.id), Promise.resolve(listChats({ includeArchived: true, includeDeleted: true }))]);
        const byId = new Map([...cloudChats, ...localChats.filter((chat) => !chat.ownerId || chat.ownerId === user.id)].map((chat) => [chat.id, chat]));
        const recalled = buildChatRecallContext(requestText, [...byId.values()], sessionId);
        if (recalled) requestText = requestText + "\n\n[Relevant previous conversation context]\n" + recalled;
      } catch { /* Current question still proceeds when history sync is unavailable. */ }
    }
    const memoryPrompt = privacyMode === "normal" && historyEnabled && historyPreferenceLoaded && aiMemoryContext.length
      ? "\n\n[Relevant opt-in study memory; use only if it helps answer the current question]\n" + aiMemoryContext.join("\n").slice(0, 2200)
      : "";
    requestText += memoryPrompt;
    const updateDraft = privacyMode === "normal" ? buildAiUpdateDraft(text) : null;
    if (updateDraft) {
      setPendingUpdateDraft(updateDraft);
      setChatActivityStatus("Preparing Update…");
    } else if (shouldCheckSavedHistory(requestText, privacyMode, historyEnabled && historyPreferenceLoaded)) {
      setChatActivityStatus("Chat History Checking…");
    } else {
      setChatActivityStatus("");
    }
    const fastSingle = {
      voice: options.voiceRequest === true || voiceVisibleRef.current || voiceModeRef.current,
      automatic: !parallelMode,
      quickQuestion: isQuickChatQuestion(requestText, Boolean(imageData || pendingImage || pendingTextAttachment || options.extraImages?.length)),
    };
    if (shouldUseAllModels(usesAutomaticCollaboration || parallelMode, options.forceSingle, fastSingle)) {
      await sendParallelMessage(requestText, imageData, { voiceRequest: options.voiceRequest, extraImages: options.extraImages });
      return;
    }
    const img = imageData ?? pendingImage;
    const extras = imageData ? (options.extraImages ?? []) : pendingExtraImages;
    const restoreImages = () => { setPendingImage(img ?? null); setPendingExtraImages(extras); };
    const textAttachment = pendingTextAttachment;
    const messageText = formatChatAttachmentPrompt(requestText, textAttachment);
    if ((!messageText && !img) || submittingRef.current) return;
    if (!user || !session?.access_token) {
      setInput(text);
      toast({ title: "লগইন করো", description: "দৈনিক ক্রেডিট নিরাপদে গণনার জন্য অ্যাকাউন্ট দরকার।", variant: "destructive" });
      return;
    }

    submittingRef.current = true;
    const visibleMessage = [text.trim(), textAttachment ? `📎 ${textAttachment.name}` : ""].filter(Boolean).join("\n\n");
    const displayContent = options.displayContent ?? visibleMessage;
    const requestId = crypto.randomUUID();
    const userMsg: Message = {
      role: "user",
      content: displayContent || (img ? "এই প্রশ্নটা সলভ করে দাও 📷" : ""),
      image: img || undefined,
      extraImages: extras.length ? extras : undefined,
    };
    const newMessages = [...messages, userMsg];
    shouldAutoScrollRef.current = true;
    setMessages(newMessages);
    setInput("");
    setPendingImage(null);
    setPendingExtraImages([]);
    setIsLoading(true);
    beginThinkingIndicator();

    const payloadMessages = newMessages.map((message, index) => message.image
      ? {
        role: message.role,
        content: [
          { type: "text", text: message.content },
          ...messageImages(message).map((url) => ({ type: "image_url", image_url: { url } })),
        ],
      }
      : { role: message.role, content: index === newMessages.length - 1 && message.role === "user" ? messageText : message.content });

    let assistantRaw = "";
    let streamFailure = "";
    // Voice replies start speaking sentence by sentence while the answer is still arriving.
    const speaksLive = shouldSpeakVoiceReply({ userRequested: true, voicePanel: voiceVisibleRef.current, voiceMode: voiceModeRef.current, voiceReplyEnabled: getAiSettings().voiceReply });
    const liveSpeech = speaksLive ? new LiveSpeech((segment, onEnd) => speak(segment, onEnd), () => {
      if (liveSpeechRef.current === liveSpeech) liveSpeechRef.current = null;
      if (voiceAssistantRef.current) {
        if (voiceAssistantRef.current.isActive) voiceAssistantRef.current.resume();
        return;
      }
      if (voiceModeRef.current && !suppressVoiceRestartRef.current && !recogRef.current) window.setTimeout(() => { if (voiceModeRef.current && !recogRef.current) void startVoice(true, getAiSettings().voiceLanguage); }, 250);
    }) : null;
    liveSpeechRef.current = liveSpeech;
    const voiceRequestController = options.voiceRequest ? new AbortController() : null;
    const voiceRequestTimeout = voiceRequestController
      ? window.setTimeout(() => voiceRequestController.abort(new DOMException("Voice request timed out", "TimeoutError")), 120_000)
      : null;
    if (voiceRequestController) voiceRequestAbortRef.current = voiceRequestController;
    try {
      const response = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        signal: voiceRequestController?.signal,
        body: JSON.stringify({
          messages: payloadMessages,
          message: messageText,
          requestId,
          mode,
          assistantPersonaId: selectedVoicePersonaId,
          ...(options.voiceRequest ? { voiceResponseLength: getAiSettings().voiceResponseLength ?? 1 } : {}),
          // With no model picked by the student, the server uses its default model (the fastest one only for calls).
          ...(usesAutomaticCollaboration ? {} : { aiModel: aiModel.id }),
          privacyMode,
          sessionId,
          voiceRequest: options.voiceRequest === true,
          ...(options.voiceRequest && voiceBillingSessionRef.current ? { voiceSessionId: voiceBillingSessionRef.current } : {}),
          modes: { webSearch, codeMode, thinkingMode },
        }),
      });

      const responseStatus = parseChatCreditHeader(response.headers);
      if (responseStatus) setCreditStatus(responseStatus);
      if (response.status === 403) {
        setMessages([...newMessages, { role: 'assistant', content: 'এই অনুরোধ তোমার অ্যাকাউন্টে পাওয়া যাচ্ছে না। ক্লাস ১–৮-এর জন্য নিজের বইয়ের অনুশীলন বেছে নাও।', outcomeStatus: "failed" }]);
        return;
      }

      if (response.status === 401) {
        setMessages(messages);
        setInput(text);
        restoreImages();
        toast({ title: "আবার লগইন করো", description: "তোমার সেশন যাচাই করা যায়নি।", variant: "destructive" });
        return;
      }

      if (response.status === 402) {
        const body: unknown = await response.json().catch(() => null);
        const updatedStatus = parseChatCreditStatus(body);
        if (updatedStatus) setCreditStatus(updatedStatus);
        const errorCode = typeof body === "object" && body !== null && "error" in body
          ? String((body as Record<string, unknown>).error)
          : "";
        if (errorCode === "insufficient_credits") {
          setMessages(messages);
          setInput(text);
          restoreImages();
          toast({ title: "আজকের Free credits শেষ", description: `বাকি: ${updatedStatus?.remaining ?? 0}/100 credits. Premium পরিকল্পনা দেখে নিতে পারো।`, variant: "destructive" });
          return;
        }
        throw new Error(errorCode || "ai_payment_required");
      }

      if (response.status === 409) {
        setMessages(messages);
        setInput(text);
        restoreImages();
        toast({ title: "এই অনুরোধটি আগে গ্রহণ করা হয়েছে", description: "একই অনুরোধ দ্বিতীয়বার পাঠানো হয়নি।", variant: "destructive" });
        return;
      }
      if (!response.ok) {
        const failure: unknown = await response.json().catch(() => null);
        const code = typeof failure === "object" && failure !== null && "error" in failure ? failure.error : "ai_unavailable";
        throw new Error(classifyAiFailure(code));
      }
      if (!response.body) throw new Error("ai_unavailable");

      setPendingTextAttachment(null);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") break;
          try {
            const parsedEvent: unknown = JSON.parse(data);
            if (typeof parsedEvent !== "object" || parsedEvent === null) continue;
            const event = parsedEvent as Record<string, unknown>;
            if (event.error || event.type === "error" || event.type === "response.failed") {
              streamFailure = "ai_unavailable";
              continue;
            }
            const choices = event.choices;
            const firstChoice = Array.isArray(choices) ? choices[0] : null;
            const delta = typeof firstChoice === "object" && firstChoice !== null && "delta" in firstChoice
              ? (firstChoice as Record<string, unknown>).delta
              : null;
            const content = typeof delta === "object" && delta !== null && "content" in delta
              ? (delta as Record<string, unknown>).content
              : null;
            if (typeof content !== "string" || !content) continue;

            assistantRaw += content;
            const parsedResponse = parseAssistantStream(assistantRaw);
            liveSpeech?.update(parsedResponse.content);
            setMessages((previous) => {
              const last = previous[previous.length - 1];
              if (last?.role === "assistant") {
                return previous.map((message, index) => index === previous.length - 1
                  ? { ...message, content: parsedResponse.content, followUps: parsedResponse.followUps }
                  : message);
              }
              const review = pendingReviewRef.current;
              pendingReviewRef.current = null;
              return [...previous, {
                role: "assistant",
                content: parsedResponse.content,
                followUps: parsedResponse.followUps,
                version: review?.version,
                reviewLabel: review?.label,
              }];
            });
          } catch {
            streamFailure = "ai_unavailable";
          }
        }
      }

      if (assistantRaw) {
        const parsedResponse = parseAssistantStream(assistantRaw);
        setMessages((previous) => previous.map((message, index) =>
          index === previous.length - 1 && message.role === "assistant"
            ? { ...message, content: parsedResponse.content, followUps: parsedResponse.followUps, outcomeStatus: streamFailure ? "partial" : "complete" }
            : message));
      }
      if (streamFailure) {
        toast({ title: "উত্তরটি সম্পূর্ণ হয়নি", description: assistantRaw ? "আংশিক উত্তর রাখা হয়েছে; স্বয়ংক্রিয়ভাবে আবার পাঠানো হয়নি।" : "AI পরিষেবাটি এখন উত্তর দিতে পারেনি।", variant: "destructive" });
        if (!assistantRaw) setMessages((previous) => [...previous, { role: "assistant", content: "দুঃখিত, এখন উত্তর তৈরি করা যায়নি। ক্রেডিটের অবস্থা দেখে পরে নিজে আবার চেষ্টা করো।", outcomeStatus: "failed" }]);
      } else if (!assistantRaw) {
        setMessages((previous) => [...previous, { role: "assistant", content: "এবার কোনো উত্তর পাওয়া যায়নি। পরে আবার চেষ্টা করো।", outcomeStatus: "failed" }]);
      }
    } catch (error) {
      const abortReason = voiceRequestController?.signal.reason;
      if (abortReason instanceof DOMException && abortReason.name === "AbortError") return;
      const timedOut = abortReason instanceof DOMException && abortReason.name === "TimeoutError";
      const reason = timedOut ? "voice_request_timeout" : error instanceof Error ? error.message : "ai_unavailable";
      streamFailure = "ai_unavailable";
      if (timedOut) toast({ title: "Voice request-এর সময় শেষ", description: "সংযোগ ধীর ছিল; আবার শুনে বা লিখে নতুন করে চেষ্টা করো।", variant: "destructive" });
      else if (reason === "provider_quota_exhausted") toast({ title: "AI কী-এর ব্যালান্স শেষ", description: "অ্যাপের মালিককে OpenAI বা AI পরিষেবার ক্রেডিট যোগ করতে হবে।", variant: "destructive" });
      else if (reason === "rate_limited") toast({ title: "অনুরোধের সীমা পূর্ণ", description: "কিছুক্ষণ পর নিজে আবার চেষ্টা করো।", variant: "destructive" });
      else if (reason === "workspace_credits_exhausted" || reason === "ai_payment_required") toast({ title: "AI পরিষেবার ক্রেডিট শেষ", description: "এটি SSC Master AI-এর দৈনিক ১০ মেসেজ ক্রেডিট নয়।", variant: "destructive" });
      else toast({ title: "AI উত্তর সম্পূর্ণ হয়নি", description: assistantRaw ? "আংশিক উত্তর রাখা হয়েছে; স্বয়ংক্রিয়ভাবে আবার পাঠানো হয়নি।" : "ক্রেডিটের অবস্থা দেখে পরে নিজে আবার চেষ্টা করো।", variant: "destructive" });
      setInput(text);
      restoreImages();
      if (textAttachment) setPendingTextAttachment(textAttachment);
      if (assistantRaw) setMessages((previous) => previous.map((message, index) => index === previous.length - 1 && message.role === "assistant" ? { ...message, outcomeStatus: "partial" } : message));
      else setMessages((previous) => [...previous, {
        role: "assistant",
        content: timedOut ? "ভয়েস অনুরোধে সময়সীমা পেরিয়ে গেছে। সংযোগ যাচাই করে নিজে আবার চেষ্টা করো।" : aiFailureMessage(classifyAiFailure(reason)),
        outcomeStatus: "failed",
      }]);
    } finally {
      if (voiceRequestTimeout !== null) window.clearTimeout(voiceRequestTimeout);
      if (voiceRequestAbortRef.current === voiceRequestController) voiceRequestAbortRef.current = null;
      setIsLoading(false);
      submittingRef.current = false;
      setChatActivityStatus("");
    }

    const spokenAnswer = parseAssistantStream(assistantRaw).content;
    const validatedAnswer = validateAnswer(requestText, spokenAnswer);
    if (liveSpeech) {
      // Sentences already started during streaming; say the rest (nothing more after a failure), then listen again.
      if (streamFailure || !validatedAnswer.valid) liveSpeech.cancel();
      if ("reason" in validatedAnswer && validatedAnswer.reason === "answer_too_long") {
        toast({ title: "উত্তরটি খুব বড়", description: "শোনানোর সীমার মধ্যে ছোট করে আবার উত্তর চাইতে পারো।", variant: "destructive" });
      }
      lastSpokenRef.current = spokenAnswer;
      liveSpeech.finish(validatedAnswer.valid ? validatedAnswer.answer : "");
      return;
    }
    const shouldSpeak = shouldSpeakVoiceReply({ userRequested: true, voicePanel: voiceVisibleRef.current, voiceMode: voiceModeRef.current, voiceReplyEnabled: getAiSettings().voiceReply });
    if ("reason" in validatedAnswer && validatedAnswer.reason === "answer_too_long") {
      toast({ title: "উত্তরটি খুব বড়", description: "শোনানোর সীমার মধ্যে ছোট করে আবার উত্তর চাইতে পারো।", variant: "destructive" });
    }
    if (validatedAnswer.valid && !streamFailure && shouldSpeak && validatedAnswer.answer && validatedAnswer.answer !== lastSpokenRef.current) {
      lastSpokenRef.current = spokenAnswer;
      speak(validatedAnswer.answer, () => {
        if (voiceModeRef.current && !suppressVoiceRestartRef.current) window.setTimeout(() => void startVoice(true, getAiSettings().voiceLanguage), 250);
      });
    } else if (voiceModeRef.current) {
      window.setTimeout(() => void startVoice(true, getAiSettings().voiceLanguage), 250);
    }
  };

  sendVoiceQuestionRef.current = async (question) => {
    await sendMessage(question, undefined, { voiceRequest: true });
  };

  const sendVoiceAssistantMessage = async (text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    if (resolveChatImageRequest(cleanText)) {
      await sendMessage(cleanText);
      return;
    }
    if (!getAiSettings().voiceReply) {
      await sendMessage(cleanText, undefined, { voiceRequest: true });
      return;
    }
    if (!await startVoiceBillingSession()) return;
    await sendMessage(cleanText, undefined, { voiceRequest: true });
  };

  const handleCommand = (action: ChatCommandAction) => {
    if (action.type === "navigate") {
      if (action.path.split('?')[0] === '/image-create' && isPrivateChat) {
        const destination = new URL(action.path, window.location.origin);
        destination.searchParams.set('privacy', privacyMode);
        navigate(destination.pathname + destination.search);
      } else navigate(action.path);
      return;
    }
    if (action.type === "theme") {
      if (action.value !== "auto") setColorMode(action.value);
      return;
    }
    if (action.type === "upload") {
      const inputRef = action.kind === "image" ? fileRef : action.kind === "camera" ? cameraRef : docRef;
      window.setTimeout(() => inputRef.current?.click(), 150);
      return;
    }
    if (action.type === "new-chat") {
      newChat();
      return;
    }
    if (action.type !== "toggle") return;

    if (action.key === "web") setWebSearch((value) => !value);
    else if (action.key === "code") setCodeMode((value) => !value);
    else if (action.key === "thinking") setThinkingMode((value) => !value);
    else if (action.key === "parallel") {
      setAllModelsSelected(!(usesAutomaticCollaboration || parallelMode));
      setParallelMode(false);
    }
    else if (action.key === "model") {
      setToolsMenuOpen(true);
      setModelOpen(true);
    } else if (action.key === "voice") {
      if (isRecording) stopVoice();
      else startVoice(false);
    } else if (action.key === "voice-panel") {
      if (voicePanel) closeVoiceAssistant();
      else openVoiceAssistant();
    } else if (action.key === "rgb-light") {
      setUiCustomization(saveUICustomization({ ...uiCustomization, rgbLight: !uiCustomization.rgbLight }));
    } else if (action.key === "motion-3d") {
      setUiCustomization(saveUICustomization({ ...uiCustomization, motion3d: !uiCustomization.motion3d }));
    }
  };

  const slashSuggestions = matchChatSlashCommands(input);
  const slashInputActive = input.trimStart().startsWith("/") && !/^\s*\/\S+\s/u.test(input);
  const chooseSlashCommand = (command: string) => {
    setInput(`${command} `);
    setSlashIndex(0);
  };

  return (
    <AppLayout>
      <div data-chat-header={uiCustomization.headerStyle} className="chat-page-header header-dark px-5 pt-7 pb-5 rounded-b-3xl relative">
        <div className="grid grid-cols-[40px_1fr_40px] items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setHeaderMenu(true)} aria-label="Open AI command menu"
            className="w-10 h-10 rounded-lg bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground">
            <MenuIcon className="w-5 h-5 text-primary-foreground" />
          </Button>
          <div className="flex min-w-0 items-center justify-center gap-2">
            {messages.length > 0 && (
              <motion.div layoutId="chat-assistant-logo" transition={{ type: "spring", stiffness: 145, damping: 19, mass: 0.86 }} className="relative h-9 w-9 shrink-0" data-testid="chat-header-logo">
                <AnimatedBubbleOrb className="h-full w-full" alt={`${assistantName} logo`} blinking />
                <motion.span aria-hidden="true" initial={{ opacity: 0, x: -2, scale: 0.6 }} animate={{ opacity: [0, 1, 1, 0], x: [-2, 10, 12, 8], scale: [0.6, 1, 1, 0.8] }} transition={{ duration: 0.9, delay: 0.35, times: [0, 0.3, 0.7, 1] }}
                  className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 text-sm">🫲</motion.span>
              </motion.div>
            )}
            <motion.div layout transition={{ layout: { type: "spring", stiffness: 220, damping: 18 }, x: { duration: 0.6, ease: "easeOut", delay: 0.35 } }} animate={messages.length > 0 ? { x: [0, 10, 0] } : { x: 0 }} className="min-w-0 text-center">
              <h1 className="text-sm font-black text-primary-foreground leading-tight truncate">{assistantName}</h1>
              <p className="text-[9px] text-primary-foreground/65 tracking-wide truncate">SSC MASTER AI • {usesAutomaticCollaboration ? creditStatus?.premium ? "3 Prova + Super Vision" : "3 Prova models" : `${aiModel.name} · ${aiModel.power}`}</p>
            </motion.div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate("/profile")} aria-label="Open profile"
            className="w-10 h-10 rounded-full bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground overflow-hidden">
            {user?.user_metadata?.avatar_url
              ? <img src={user.user_metadata.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              : <UserRound className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      <ChatCommandMenu
        open={headerMenu}
        onOpenChange={setHeaderMenu}
        onAction={handleCommand}
        sessionId={sessionId}
        creditStatus={creditStatus}
        creditLoading={creditLoading}
        isAuthenticated={Boolean(user && session?.access_token)}
        colorMode={colorMode}
        selectedVoicePersonaId={selectedVoicePersonaId}
        voiceLanguage={getAiSettings().voiceLanguage}
        onSelectVoicePersona={selectVoicePersona}
        onTestVoicePersona={playVoicePersonaGreeting}
        activeTools={{ webSearch, thinkingMode, codeMode, parallelMode: usesAutomaticCollaboration || parallelMode, isRecording, rgbLight: uiCustomization.rgbLight, motion3d: uiCustomization.motion3d }}
      />

      {isPrivateChat && (
        <div className="mx-auto w-full max-w-5xl px-4 pt-3">
          <div className="flex items-center gap-2 border-b border-border pb-2 text-xs" role="status" aria-label={`${privacyMode} chat privacy`}>
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span className="font-semibold text-foreground">{privacyMode === "incognito" ? "Incognito Chat" : "Temporary Chat"}</span>
            <span className="min-w-0 flex-1 text-[10px] leading-snug text-muted-foreground">এখানকার বার্তা History বা Memory-তে রাখা হয় না।</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => navigate("/chat")} className="h-7 shrink-0 px-2 text-[10px]">সাধারণ Chat</Button>
          </div>
        </div>
      )}

      <div ref={scrollRef} data-chat-background={uiCustomization.chatBackground} data-message-spacing={uiCustomization.messageSpacing} onScroll={(event) => {
        const element = event.currentTarget;
        shouldAutoScrollRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 140;
      }} className={`chat-conversation-list mx-auto w-full ${uiCustomization.layout === "wide" ? "max-w-6xl" : "max-w-5xl"} flex-1 overflow-y-auto px-4 pt-4 pb-40 space-y-3`} style={{ height: "calc(100vh - 350px)" }}>
        {messages.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-full text-center py-12">
            <motion.div layoutId="chat-assistant-logo" transition={{ type: "spring", stiffness: 145, damping: 19, mass: 0.86 }} className="h-28 w-28" data-testid="chat-center-logo">
              <AnimatedBubbleOrb className="h-full w-full" alt={`${assistantName} logo`} blinking />
            </motion.div>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((msg, i) => {
            const isLastAssistant = msg.role === "assistant" && i === messages.length - 1;
            const streaming = isLastAssistant && (isLoading || minimumThinking);
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`chat-message-body max-w-[92%] text-base leading-[1.75] ${
                  msg.role === "user" ? "chat-message-user rounded-2xl px-4 py-3 gradient-primary text-primary-foreground rounded-br-md" : "chat-message-assistant w-full bg-transparent px-0 py-0 text-foreground"
                }`}>
                  {msg.extraImages?.length ? (
                    <div className="mb-2 grid max-w-xs grid-cols-3 gap-1.5">
                      {messageImages(msg).map((url, index) => <img key={index} src={url} alt={`সংযুক্ত ছবি ${index + 1}`} className="aspect-square w-full rounded-md object-cover" />)}
                    </div>
                  ) : msg.image && (
                    <img src={msg.image} alt={msg.role === "assistant" ? "AI তৈরি ছবি" : "uploaded"} className={`mb-2 rounded-lg object-contain ${msg.role === "assistant" ? "max-h-96 w-full max-w-sm" : "max-h-48"}`} />
                  )}
                  {msg.image && msg.role === "assistant" && <p className="mb-2 text-xs text-muted-foreground" role="status">100% · ছবি তৈরি সম্পূর্ণ</p>}
                  {msg.image && msg.role === "assistant" && <GeneratedImageControls image={msg.image} result={generatedImageResults[msg.image]} />}
                    {msg.role === "assistant" ? (
                    <>
                      {msg.version && (
                        <span className="inline-block mb-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500">
                          v{msg.version} • {msg.reviewLabel}
                        </span>
                      )}
                        {showsThinking(streaming, msg.content) ? <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Thinking…</p> : (
                          <AIMessageRenderer mode={streaming ? "streaming" : "static"} className="h-auto">
                            {msg.content || " "}
                          </AIMessageRenderer>
                        )}
                      {!streaming && canShowAssistantResponseActions(msg) && (
                        <AnswerActions
                          content={msg.content}
                          sessionId={sessionId}
                          source={subject ? `${subject}${chapter ? " · " + chapter : ""}` : "AI Chat"}
                          question={[...messages.slice(0, i)].reverse().find((entry) => entry.role === "user")?.content}
                          subject={subject || undefined}
                          questionType={qtype || mode || undefined}
                          onReview={reviewResult}
                          onCompare={versionRef.current > 0 ? () => setCompareOpen(true) : undefined}
                          creditStatus={creditStatus}
                        />
                      )}
                      {!streaming && msg.followUps?.length === 3 && (
                        <section aria-label="Related questions" className="mt-4 border-t border-border/70 pt-3">
                          <p className="mb-2 text-[10px] font-bold text-muted-foreground">RELATED QUESTIONS</p>
                          <div className="grid gap-1.5">
                            {msg.followUps.map((question) => (
                              <Button
                                key={question}
                                type="button"
                                variant="outline"
                                onClick={() => sendMessage(question)}
                                className="h-auto min-h-9 justify-start whitespace-normal rounded-md px-2.5 py-2 text-left text-xs leading-relaxed"
                              >
                                {question}
                              </Button>
                            ))}
                          </div>
                          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                            আপনি কি এগুলো জানতে চান? কোনটি জানতে চান? তাহলে হ্যাঁ বলুন।
                          </p>
                        </section>
                      )}
                    </>

                  ) : msg.content}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-card shadow-card rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span role="status" className="text-xs text-muted-foreground">{chatActivityStatus.startsWith("ছবি") || chatActivityStatus.startsWith("Image") ? "ছবি তৈরি হচ্ছে…" : "Thinking…"}</span>
            </div>
          </motion.div>
        )}
        {!isLoading && chatActivityStatus && <p role="status" aria-live="polite" className="px-3 py-2 text-[11px] text-muted-foreground">{chatActivityStatus}</p>}
        {pendingUpdateDraft && <ChatUpdateRequestPanel initialDraft={pendingUpdateDraft} onClose={() => setPendingUpdateDraft(null)} />}
      </div>

      <div className="chat-composer-fixed fixed bottom-16 left-0 right-0 px-3 py-3">
        <div className="mx-auto max-w-7xl">
          {voiceMinimized && !voicePanel && <div className="mb-2 flex justify-center">
            <Button type="button" variant="ghost" aria-label={`${getVoicePersona(selectedVoicePersonaId)?.name ?? assistantName} voice assistant আবার চালু করো`} title="Voice assistant" onClick={() => openVoiceAssistant({ announceWelcome: false })} className="h-14 w-14 rounded-full p-1">
              <CloudVoiceOrb personaId={selectedVoicePersonaId} state={isRecording ? "listening" : isSpeaking ? "speaking" : isLoading || isTranscribing ? "thinking" : "idle"} inputLevel={inputLevel} outputLevel={outputLevel} />
            </Button>
          </div>}
          {(pendingImage || pendingTextAttachment || isReadingAttachment) && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {pendingImage && (
                <div className="relative inline-block">
                  <img src={pendingImage} alt="সংযুক্ত ছবি" className="h-14 w-14 rounded-md border border-border object-cover" />
                  <Button type="button" variant="destructive" size="icon" aria-label="ছবি সরাও" title="ছবি সরাও" onClick={() => { setPendingImage(pendingExtraImages[0] ?? null); setPendingExtraImages(pendingExtraImages.slice(1)); }} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full">
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
              {pendingExtraImages.map((url, index) => (
                <div key={index} className="relative inline-block">
                  <img src={url} alt={`সংযুক্ত ছবি ${index + 2}`} className="h-14 w-14 rounded-md border border-border object-cover" />
                  <Button type="button" variant="destructive" size="icon" aria-label={`ছবি ${index + 2} সরাও`} title="ছবি সরাও" onClick={() => setPendingExtraImages(pendingExtraImages.filter((_, i) => i !== index))} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full">
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {pendingImage && <span className="text-xs text-muted-foreground">{1 + pendingExtraImages.length}/{MAX_CHAT_IMAGES}</span>}
              {pendingTextAttachment && (
                <div className="flex max-w-full items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5">
                  <FileText className="h-4 w-4 shrink-0 text-primary" />
                  <span className="max-w-[200px] truncate text-xs text-foreground">{pendingTextAttachment.name}</span>
                  <Button type="button" variant="ghost" size="icon" aria-label={`${pendingTextAttachment.name} সরাও`} title="ফাইল সরাও" onClick={() => setPendingTextAttachment(null)} className="h-6 w-6 shrink-0">
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {isReadingAttachment && <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />ফাইল পড়া হচ্ছে</span>}
            </div>
          )}

          <div className={`rounded-2xl ${uiCustomization.rgbLight ? "rgb-glow" : ""}`}>
            <div data-ask-bar-size={uiCustomization.askBarSize} className="chat-composer-surface relative rounded-2xl border border-border/60 bg-card p-2.5">
              <input ref={fileRef} type="file" accept="image/*" multiple onChange={(event) => void onImagePick(event)} className="hidden" />
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={(event) => void onImagePick(event)} className="hidden" />
              <input ref={docRef} type="file" accept=".txt,.md,.json,.csv,.js,.ts,.py,.html,.css,.pdf,application/pdf" onChange={(event) => void onDocPick(event)} className="hidden" />

              <AnimatePresence>
                {modelOpen && !toolsMenuOpen && (
                  <motion.div
                    ref={modelMenuRef}
                    role="menu"
                    aria-label="AI model"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.16 }}
                    className="absolute bottom-full left-0 right-0 z-50 mb-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-elevated"
                  >
                    <Button type="button" role="menuitemradio" aria-checked={usesAutomaticCollaboration} variant={usesAutomaticCollaboration ? "secondary" : "ghost"} onClick={() => { setAllModelsSelected(true); setParallelMode(false); setModelOpen(false); }} className="h-10 w-full justify-start gap-2 px-3"><GitCompare className="h-4 w-4" />All Model</Button>
                    {AI_MODELS.map((model) => (
                      <Button key={model.id} variant="ghost" type="button" role="menuitemradio" aria-checked={!usesAutomaticCollaboration && model.id === aiModel.id} onClick={() => {
                        setModelOpen(false);
                        if (model.premium && !creditStatus?.premium) {
                          navigate("/subscription");
                          toast({ title: "Super Vision হলো Pro মডেল", description: "Premium plan দেখো, তারপর Super Vision ব্যবহার করো।" });
                          return;
                        }
                        setActiveModel(model.id);
                        setAiModel(model);
                        setAllModelsSelected(false);
                        setParallelMode(false);
                        toast({ title: `${model.name} সিলেক্ট হয়েছে` });
                      }} className={`flex h-auto w-full items-center justify-start gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-muted ${!usesAutomaticCollaboration && model.id === aiModel.id ? "bg-muted" : ""}`}>
                        <span className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${!usesAutomaticCollaboration && model.id === aiModel.id ? "border-primary" : "border-muted-foreground"}`}>{!usesAutomaticCollaboration && model.id === aiModel.id && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
                        {model.imageUrl && <img src={model.imageUrl} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 shrink-0 rounded-md object-cover" />}
                        <span className="flex-1 text-xs font-bold text-foreground">{model.name}</span>
                        {model.premium && <span className="text-[9px] text-muted-foreground">Pro</span>}
                      </Button>
                    ))}
                  </motion.div>
                )}
                {toolsMenuOpen && (
                  <motion.div
                    ref={toolsMenuRef}
                    role="menu"
                    aria-label="চ্যাট টুলস"
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute bottom-full left-0 z-50 mb-2 max-h-[60dvh] w-[min(90vw,360px)] overflow-y-auto rounded-lg border border-border bg-card p-3 shadow-elevated"
                  >
                    <section className="space-y-2">
                      <p className="px-1 text-[10px] font-bold uppercase text-muted-foreground">ফাইল ও ছবি</p>
                      <div className="grid grid-cols-2 gap-1">
                        <Button type="button" variant="ghost" onClick={() => { setToolsMenuOpen(false); fileRef.current?.click(); }} className="h-9 justify-start gap-2 px-2 text-xs"><ImageIcon className="h-4 w-4 text-primary" />ছবি যুক্ত করো</Button>
                        <Button type="button" variant="ghost" onClick={() => { setToolsMenuOpen(false); cameraRef.current?.click(); }} className="h-9 justify-start gap-2 px-2 text-xs"><Camera className="h-4 w-4 text-primary" />ক্যামেরা</Button>
                        <Button type="button" variant="ghost" onClick={() => { setToolsMenuOpen(false); docRef.current?.click(); }} className="h-9 justify-start gap-2 px-2 text-xs"><FileUp className="h-4 w-4 text-primary" />ফাইল বা PDF</Button>
                      </div>
                    </section>

                    <section className="mt-3 space-y-2 border-t border-border pt-3">
                      <p className="px-1 text-[10px] font-bold uppercase text-muted-foreground">AI টুলস</p>
                      <div className="grid grid-cols-2 gap-1">
                        <Button type="button" variant={webSearch ? "default" : "ghost"} aria-pressed={webSearch} onClick={() => setWebSearch((value) => !value)} className="h-9 justify-start gap-2 px-2 text-xs"><Search className="h-4 w-4" />ওয়েব খোঁজা</Button>
                        <Button type="button" variant={thinkingMode ? "default" : "ghost"} aria-pressed={thinkingMode} onClick={() => setThinkingMode((value) => !value)} className="h-9 justify-start gap-2 px-2 text-xs"><Brain className="h-4 w-4" />Thinking</Button>
                        <Button type="button" variant={codeMode ? "default" : "ghost"} aria-pressed={codeMode} onClick={() => setCodeMode((value) => !value)} className="h-9 justify-start gap-2 px-2 text-xs"><Code2 className="h-4 w-4" />কোড মোড</Button>
                        <Button type="button" variant={usesAutomaticCollaboration || parallelMode ? "default" : "ghost"} aria-pressed={usesAutomaticCollaboration || parallelMode} onClick={() => { setAllModelsSelected(!(usesAutomaticCollaboration || parallelMode)); setParallelMode(false); }} className="h-9 justify-start gap-2 px-2 text-xs"><GitCompare className="h-4 w-4" />All Model</Button>
                        <Button type="button" variant={modelOpen ? "secondary" : "ghost"} aria-expanded={modelOpen} onClick={() => setModelOpen((value) => !value)} className="h-9 justify-start gap-2 px-2 text-xs"><Bot className="h-4 w-4 text-primary" /><span className="truncate">{aiModel.name}</span></Button>
                        <Button type="button" variant="ghost" onClick={() => { setToolsMenuOpen(false); navigate("/mcp-plugins"); }} className="h-9 justify-start gap-2 px-2 text-xs"><Plug className="h-4 w-4 text-primary" />MCP & Plugins</Button>
                      </div>
                      {modelOpen && (
                        <div className="max-h-56 overflow-y-auto rounded-md border border-border p-1">
                          <Button type="button" variant={usesAutomaticCollaboration ? "secondary" : "ghost"} aria-pressed={usesAutomaticCollaboration} onClick={() => { setAllModelsSelected(true); setParallelMode(false); setModelOpen(false); setToolsMenuOpen(false); }} className="h-9 w-full justify-start gap-2 px-2 text-xs"><GitCompare className="h-4 w-4" />All Model</Button>
                          {AI_MODELS.map((model) => (
                            <Button key={model.id} type="button" variant={model.id === aiModel.id ? "secondary" : "ghost"} aria-pressed={model.id === aiModel.id} onClick={() => {
                              if (model.premium && !creditStatus?.premium) {
                                setModelOpen(false);
                                setToolsMenuOpen(false);
                                navigate("/subscription");
                                toast({ title: "Super Vision হলো Pro মডেল", description: "Premium plan দেখো, তারপর Super Vision ব্যবহার করো।" });
                                return;
                              }
                              setActiveModel(model.id);
                              setAiModel(model);
                              setAllModelsSelected(false);
                              setParallelMode(false);
                              setModelOpen(false);
                              setToolsMenuOpen(false);
                              toast({ title: `${model.name} নির্বাচিত`, description: "এই মডেলটি একাই উত্তর দেবে।" });
                            }} className="h-9 w-full justify-start gap-2 px-2 text-left text-xs">
                              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${model.id === aiModel.id ? "border-primary" : "border-muted-foreground"}`}>{model.id === aiModel.id && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
                              <span className="min-w-0 flex-1 truncate">{model.name}</span>
                              {model.premium && <span className="shrink-0 text-[9px] text-muted-foreground">Pro</span>}
                            </Button>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="mt-3 space-y-2 border-t border-border pt-3">
                      <p className="px-1 text-[10px] font-bold uppercase text-muted-foreground">চ্যাট</p>
                      <div className="grid grid-cols-2 gap-1">
                        <Button type="button" variant="ghost" onClick={newChat} className="h-9 justify-start gap-2 px-2 text-xs"><Plus className="h-4 w-4 text-primary" />নতুন চ্যাট</Button>
                        <Button type="button" variant="ghost" onClick={() => { setToolsMenuOpen(false); setHeaderMenu(true); }} className="h-9 justify-start gap-2 px-2 text-xs"><MenuIcon className="h-4 w-4 text-primary" />সব AI টুলস</Button>
                        <Button type="button" variant="ghost" onClick={() => openVoiceAssistant({ preserveConversation: true })} className="h-9 justify-start gap-2 px-2 text-xs"><Headphones className="h-4 w-4 text-primary" />Voice Panel</Button>
                      </div>
                    </section>
                  </motion.div>
                )}
              </AnimatePresence>

              {slashInputActive && slashSuggestions.length > 0 && (
                <div role="listbox" aria-label="Slash commands" className="absolute bottom-full left-0 z-[60] mb-2 max-h-[45dvh] w-[min(90vw,340px)] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-elevated">
                  {slashSuggestions.map((command, index) => (
                    <Button key={command.command} type="button" role="option" aria-selected={index === slashIndex} variant={index === slashIndex ? "secondary" : "ghost"} onMouseEnter={() => setSlashIndex(index)} onClick={() => chooseSlashCommand(command.command)} className="h-10 w-full justify-start gap-3 px-2 text-left">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-[10px] font-bold text-primary">/</span>
                      <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{command.command}</span><span className="block truncate text-[10px] text-muted-foreground">{command.label}</span></span>
                    </Button>
                  ))}
                </div>
              )}

                <div className="relative">
                <textarea
                  value={input}
                  aria-label="Ask anything"
                  aria-autocomplete={slashInputActive ? "list" : "none"}
                  aria-expanded={slashInputActive && slashSuggestions.length > 0}
                  onChange={(event) => { setInput(event.target.value); setSlashIndex(0); }}
                  onKeyDown={(event) => {
                    if (slashInputActive && slashSuggestions.length > 0 && event.key === "ArrowDown") {
                      event.preventDefault();
                      setSlashIndex((index) => (index + 1) % slashSuggestions.length);
                      return;
                    }
                    if (slashInputActive && slashSuggestions.length > 0 && event.key === "ArrowUp") {
                      event.preventDefault();
                      setSlashIndex((index) => (index - 1 + slashSuggestions.length) % slashSuggestions.length);
                      return;
                    }
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      const selected = slashSuggestions[Math.min(slashIndex, slashSuggestions.length - 1)];
                      if (slashInputActive && selected && !/\s/u.test(input.trim())) chooseSlashCommand(selected.command);
                      else sendMessage(input);
                    }
                  }}
                  rows={1}
                  className="relative z-10 max-h-28 min-h-9 w-full resize-none bg-transparent px-1 py-1.5 text-sm text-foreground placeholder:text-transparent focus:outline-none"
                  placeholder="Ask AI • All Question Solved"
                />
                {!input && (
                  <span className="pointer-events-none absolute left-1 top-1.5 z-0 text-sm text-muted-foreground">
                    <TypewriterText text="Ask AI • All Question Solved" />
                  </span>
                )}
                </div>
              <div className="chat-composer-actions mt-1.5 flex items-center gap-1.5">
                <Button
                  ref={plusButtonRef}
                  type="button"
                  variant={toolsMenuOpen ? "secondary" : "ghost"}
                  size="icon"
                  aria-label="টুলস যোগ করো"
                  aria-expanded={toolsMenuOpen}
                  onClick={() => { setToolsMenuOpen((value) => !value); setModelOpen(false); }}
                  className="chat-composer-plus h-8 w-8 shrink-0 rounded-lg"
                >
                  <Plus className="h-5 w-5" />
                </Button>
                <Button type="button" variant={isRecording ? "destructive" : "ghost"} size="icon" title="Voice input" aria-label={isRecording ? "ভয়েস ইনপুট বন্ধ করো" : "ভয়েস ইনপুট"} aria-pressed={isRecording} onClick={() => (isRecording ? stopVoice() : startVoice(false))} className={`chat-composer-mic h-8 w-8 shrink-0 rounded-lg ${isRecording ? "animate-pulse" : ""}`}>
                  {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
                <Button
                  ref={modelButtonRef}
                  type="button"
                  variant={modelOpen ? "secondary" : "ghost"}
                  title={`AI model: ${usesAutomaticCollaboration || parallelMode ? "All Model" : aiModel.name}`}
                  aria-label={`AI model নির্বাচন: ${usesAutomaticCollaboration || parallelMode ? "All Model" : aiModel.name}`}
                  aria-expanded={modelOpen}
                  onClick={() => { setToolsMenuOpen(false); setModelOpen((value) => !value); }}
                  className="chat-composer-model h-8 shrink-0 gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground"
                >
                  <span className="max-w-[96px] truncate">{usesAutomaticCollaboration || parallelMode ? "All Model" : aiModel.name}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${modelOpen ? "rotate-180" : ""}`} />
                </Button>
                <Button type="button" variant="default" size="icon" title="Voice assistant" aria-label="Voice assistant চালু করো" onClick={() => openVoiceAssistant()} className="chat-composer-voice h-8 w-8 shrink-0 rounded-full gradient-primary text-primary-foreground shadow-card">
                  <AudioLines className="h-4 w-4" />
                </Button>
                <Button type="button" aria-label="বার্তা পাঠাও" title="Send" onClick={() => sendMessage(input)} disabled={(!input.trim() && !pendingImage && !pendingTextAttachment) || isLoading || isReadingAttachment} size="icon" className="chat-composer-send ml-auto h-8 w-8 shrink-0 rounded-full gradient-primary">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {cropSrc && (
        <ImageCropDialog
          src={cropSrc}
          onCancel={() => setCropSrc(null)}
          onConfirm={(url) => { setPendingImage(url); setCropSrc(null); }}
        />
      )}

      <VoiceAssistantScreen
        open={voicePanel}
        assistantName={getVoicePersona(selectedVoicePersonaId)?.name ?? assistantName}
        voicePersonaId={selectedVoicePersonaId}
        sessionId={sessionId}
        userId={user?.id ?? null}
        messages={messages.map(({ role, content }) => ({ role, content }))}
        status={isRecording ? "listening" : isSpeaking ? "speaking" : isLoading || isTranscribing ? "thinking" : micPermission === "denied" || micPermission === "unsupported" ? "blocked" : voiceControllerState === "error" || (voicePanel && messages[messages.length - 1]?.role === "assistant" && (messages[messages.length - 1]?.outcomeStatus === "failed" || messages[messages.length - 1]?.outcomeStatus === "partial")) ? "error" : voiceMode || (voicePanel && micReady) ? "paused" : "idle"}
        transcript={transcript}
        handsFree={voiceMode}
        isRecording={isRecording}
        isLoading={isLoading}
        isSpeaking={isSpeaking}
        micReady={micReady}
        micPermission={micPermission}
        inputLevel={inputLevel}
        outputLevel={outputLevel}
        voiceCredits={creditStatus?.voice_credits_per_session ?? VOICE_CREDITS_PER_SESSION}
        voiceBillingEnabled={creditStatus?.voice_billing_enabled ?? true}
        voiceSessionActive={voiceSessionActive}
        premium={creditStatus?.premium ?? false}
        historyEnabled={historyEnabled}
        isPrivateChat={isPrivateChat}
        onClose={closeVoiceAssistant}
        onSendMessage={sendVoiceAssistantMessage}
        onListen={(language, interrupt) => {
          if (interrupt) {
            voiceRequestAbortRef.current?.abort(new DOMException("Voice request interrupted", "AbortError"));
            suppressVoiceRestartRef.current = true;
            stopSpeaking();
            suppressVoiceRestartRef.current = false;
            if (voiceAssistantRef.current?.isActive) {
              voiceAssistantRef.current.setLanguage(language.toLowerCase().startsWith("en") ? "en-US" : "bn-BD");
              voiceAssistantRef.current.interrupt();
              return;
            }
          }
          voiceModeRef.current = true;
          setVoiceMode(true);
          void startVoice(true, language);
        }}
        onStopListening={() => { voiceModeRef.current = false; setVoiceMode(false); stopVoice(); }}
        onHandsFreeChange={(enabled) => { if (enabled !== voiceMode) toggleVoiceMode(); }}
        onStopSpeaking={stopSpeaking}
        onRepeatResponse={() => {
          const previousAnswer = [...messages].reverse().find((message) => message.role === "assistant" && message.outcomeStatus !== "failed" && message.outcomeStatus !== "partial" && message.content.trim());
          if (previousAnswer) speak(previousAnswer.content);
          else toast({ title: "আবার বলার মতো উত্তর নেই", variant: "destructive" });
        }}
        onTestVoice={() => playVoicePersonaGreeting(selectedVoicePersonaId)}
        onNewConversation={newVoiceConversation}
        onClearConversation={clearVoiceConversation}
        onOpenConversation={(chatId) => {
          closeVoiceAssistant();
          const chat = getChat(chatId);
          if (chat) {
            setMessages(chat.messages as Message[]);
            setSessionId(chat.id);
            setVoiceConversation(isVoiceConversationTitle(chat.title));
          }
          openVoiceAssistant({ preserveConversation: true });
          navigate(`/chat?session=${encodeURIComponent(chatId)}`);
        }}
        onOpenHistory={() => {
          closeVoiceAssistant();
          navigate(`/chat-history?session=${encodeURIComponent(sessionId)}`);
        }}
        onSelectImage={() => { closeVoiceAssistant(); window.setTimeout(() => fileRef.current?.click(), 150); }}
        onSelectDocument={() => { closeVoiceAssistant(); window.setTimeout(() => docRef.current?.click(), 150); }}
        onVoicePersonaChange={selectVoicePersona}
      />

      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCompareOpen(false)}>
          <div className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-2xl bg-card border border-border p-4"
            onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-bold mb-2">🔍 ভার্সন তুলনা</p>
            {messages.filter(m => m.role === "assistant").slice(-3).map((m, i) => (
              <div key={i} className="mb-3 rounded-xl border border-border p-2.5">
                <p className="text-[10px] font-bold text-primary mb-1">{m.version ? `v${m.version} • ${m.reviewLabel}` : "মূল আউটপুট"}</p>
                <AIMessageRenderer>{m.content.slice(0, 900)}</AIMessageRenderer>
              </div>
            ))}
            <button onClick={() => setCompareOpen(false)} className="w-full py-2 rounded-xl bg-muted text-xs font-bold">বন্ধ করো</button>
          </div>
        </div>
      )}
    </AppLayout>

  );
};

export default ChatPage;
