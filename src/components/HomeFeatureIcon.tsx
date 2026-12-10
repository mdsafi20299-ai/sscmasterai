import {
  Activity,
  Award,
  BookCheck,
  BookMarked,
  BookOpen,
  Bot,
  Box,
  BriefcaseBusiness,
  CheckSquare,
  Clapperboard,
  CodeXml,
  FileCheck2,
  FileSignature,
  Film,
  Gamepad2,
  Gauge,
  GraduationCap,
  HelpCircle,
  ImagePlus,
  Languages,
  LayoutGrid,
  LibraryBig,
  MessageCircle,
  Mic2,
  Music2,
  NotebookTabs,
  Paintbrush,
  Palette,
  Search,
  ShoppingCart,
  Telescope,
  Terminal,
  TextSearch,
  TrendingUp,
  Trophy,
  UsersRound,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { HOME_FEATURE_ICON_KEYS } from "@/data/homeFeatureIcons";
import { getHomeFeatureImage } from "@/data/homeFeatureImages";

const ICONS: Record<string, LucideIcon> = {
  trophy: Trophy,
  messages: MessageCircle,
  "document-write": FileSignature,
  bookmarked: BookMarked,
  library: LibraryBig,
  "clipboard-check": CheckSquare,
  languages: Languages,
  "help-circle": HelpCircle,
  "notebook-tabs": NotebookTabs,
  palette: Palette,
  briefcase: BriefcaseBusiness,
  code: CodeXml,
  gamepad: Gamepad2,
  wand: WandSparkles,
  gauge: Gauge,
  "book-open": BookOpen,
  microphone: Mic2,
  activity: Activity,
  "trending-up": TrendingUp,
  "image-plus": ImagePlus,
  terminal: Terminal,
  "shopping-cart": ShoppingCart,
  telescope: Telescope,
  "layout-grid": LayoutGrid,
  "file-check": FileCheck2,
  search: Search,
  clapperboard: Clapperboard,
  "text-search": TextSearch,
  box: Box,
  paintbrush: Paintbrush,
  music: Music2,
  film: Film,
  "book-check": BookCheck,
  bot: Bot,
  users: UsersRound,
  award: Award,
  "graduation-cap": GraduationCap,
};

export const HomeFeatureIcon = ({ id }: { id: number }) => {
  const image = getHomeFeatureImage(id);
  if (image) {
    return <img src={image} alt="" width={64} height={64} loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-lg object-cover shadow-sm" aria-hidden="true" />;
  }
  const iconKey = HOME_FEATURE_ICON_KEYS[String(id) as keyof typeof HOME_FEATURE_ICON_KEYS];
  const Icon = ICONS[iconKey] ?? BookOpen;
  return (
    <span className="grid h-16 w-16 place-items-center rounded-lg border border-border bg-muted/40 text-primary shadow-sm" aria-hidden="true">
      <Icon className="h-8 w-8" strokeWidth={1.8} />
    </span>
  );
};