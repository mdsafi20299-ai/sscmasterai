export type UIBackground = "default" | "soft";
export type ChatBubbleStyle = "clean" | "outlined" | "soft";
export type ChatFontFamily = "app" | "serif" | "mono";
export type ChatFontSize = "small" | "medium" | "large";
export type MessageSpacing = "compact" | "standard" | "relaxed";
export type AskBarSize = "compact" | "standard";
export type HeaderStyle = "standard" | "minimal";
export type NavigationStyle = "standard" | "compact";
export type ChatLayout = "standard" | "wide";

export type UICustomization = {
  rgbLight: boolean;
  motion3d: boolean;
  chatBackground: UIBackground;
  bubbleStyle: ChatBubbleStyle;
  fontFamily: ChatFontFamily;
  fontSize: ChatFontSize;
  messageSpacing: MessageSpacing;
  askBarSize: AskBarSize;
  headerStyle: HeaderStyle;
  navigationStyle: NavigationStyle;
  layout: ChatLayout;
};

export const DEFAULT_UI_CUSTOMIZATION: UICustomization = {
  rgbLight: false,
  motion3d: true,
  chatBackground: "default",
  bubbleStyle: "clean",
  fontFamily: "app",
  fontSize: "medium",
  messageSpacing: "standard",
  askBarSize: "standard",
  headerStyle: "standard",
  navigationStyle: "standard",
  layout: "standard",
};

const STORAGE_KEY = "ssc-ui-customization-v1";
export const UI_CUSTOMIZATION_EVENT = "ssc-ui-customization";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isChoice = <T extends string>(value: unknown, options: readonly T[]): value is T =>
  typeof value === "string" && options.includes(value as T);

export const parseUICustomization = (value: unknown): UICustomization => {
  const saved = isRecord(value) ? value : {};
  return {
    rgbLight: saved.rgbLight === true,
    motion3d: saved.motion3d !== false,
    chatBackground: isChoice(saved.chatBackground, ["default", "soft"] as const) ? saved.chatBackground : DEFAULT_UI_CUSTOMIZATION.chatBackground,
    bubbleStyle: isChoice(saved.bubbleStyle, ["clean", "outlined", "soft"] as const) ? saved.bubbleStyle : DEFAULT_UI_CUSTOMIZATION.bubbleStyle,
    fontFamily: isChoice(saved.fontFamily, ["app", "serif", "mono"] as const) ? saved.fontFamily : DEFAULT_UI_CUSTOMIZATION.fontFamily,
    fontSize: isChoice(saved.fontSize, ["small", "medium", "large"] as const) ? saved.fontSize : DEFAULT_UI_CUSTOMIZATION.fontSize,
    messageSpacing: isChoice(saved.messageSpacing, ["compact", "standard", "relaxed"] as const) ? saved.messageSpacing : DEFAULT_UI_CUSTOMIZATION.messageSpacing,
    askBarSize: isChoice(saved.askBarSize, ["compact", "standard"] as const) ? saved.askBarSize : DEFAULT_UI_CUSTOMIZATION.askBarSize,
    headerStyle: isChoice(saved.headerStyle, ["standard", "minimal"] as const) ? saved.headerStyle : DEFAULT_UI_CUSTOMIZATION.headerStyle,
    navigationStyle: isChoice(saved.navigationStyle, ["standard", "compact"] as const) ? saved.navigationStyle : DEFAULT_UI_CUSTOMIZATION.navigationStyle,
    layout: isChoice(saved.layout, ["standard", "wide"] as const) ? saved.layout : DEFAULT_UI_CUSTOMIZATION.layout,
  };
};

export const readUICustomization = (): UICustomization => {
  try {
    return parseUICustomization(localStorage.getItem(STORAGE_KEY) ? JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") : null);
  } catch {
    return DEFAULT_UI_CUSTOMIZATION;
  }
};

export const applyUICustomization = (settings: UICustomization) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.rgbLight = settings.rgbLight ? "on" : "off";
  root.dataset.motion3d = settings.motion3d ? "on" : "off";
  root.dataset.chatBackground = settings.chatBackground;
  root.dataset.chatBubble = settings.bubbleStyle;
  root.dataset.chatFont = settings.fontFamily;
  root.dataset.chatFontSize = settings.fontSize;
  root.dataset.messageSpacing = settings.messageSpacing;
  root.dataset.askBarSize = settings.askBarSize;
  root.dataset.chatHeader = settings.headerStyle;
  root.dataset.navigationStyle = settings.navigationStyle;
  root.dataset.chatLayout = settings.layout;
};

export const saveUICustomization = (value: unknown): UICustomization => {
  const settings = parseUICustomization(value);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* The active appearance still applies without storage. */ }
  applyUICustomization(settings);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(UI_CUSTOMIZATION_EVENT));
  return settings;
};

export const initializeUICustomization = () => applyUICustomization(readUICustomization());