import {
  Activity,
  Archive,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  Brain,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Code2,
  Coins,
  CreditCard,
  Crown,
  FileText,
  Globe,
  GraduationCap,
  Headphones,
  History,
  Home,
  Image,
  MessageSquare,
  Music2,
  Palette,
  Pin,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";

export type ProfileCategoryId = "home" | "ai" | "premium";

export type ProfileCategoryItem = {
  label: string;
  description: string;
  route: string;
  icon: LucideIcon;
};

export type ProfileCategoryGroup = {
  title: string;
  description?: string;
  items: ProfileCategoryItem[];
  notice?: string;
};

export type ProfileCategory = {
  id: ProfileCategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
  groups: ProfileCategoryGroup[];
};

export const PROFILE_CATEGORIES: Record<ProfileCategoryId, ProfileCategory> = {
  home: {
    id: "home",
    label: "HOME",
    description: "পড়াশোনা, শেখা ও নিজের অগ্রগতি",
    icon: Home,
    groups: [
      {
        title: "Home ও SSC পড়াশোনা",
        items: [
          { label: "Home Dashboard", description: "প্রধান Home screen", route: "/", icon: Home },
          { label: "Student Ranking", description: "বাংলাদেশের শিক্ষার্থী ranking", route: "/ranking", icon: Trophy },
          { label: "Question Bank", description: "Admin-প্রকাশিত প্রশ্ন ও বিষয়ভিত্তিক filter", route: "/questions", icon: BookOpen },
          { label: "MCQ Practice", description: "প্রকাশিত MCQ resource filter", route: "/questions?type=mcq", icon: CheckCircle2 },
          { label: "CQ Practice", description: "প্রকাশিত CQ resource filter", route: "/questions?type=cq", icon: FileText },
          { label: "Model Test", description: "সময় ধরে পরীক্ষার অনুশীলন", route: "/exam", icon: Target },
          { label: "Admin Model Tests", description: "প্রকাশিত model-test resource", route: "/model-tests", icon: GraduationCap },
          { label: "SSC Marked Books", description: "গুরুত্বপূর্ণ অংশ চিহ্নিত করে পড়ো", route: "/group-select?next=marked", icon: Bookmark },
          { label: "Test Papers", description: "পরীক্ষার প্রশ্নপত্রের resource", route: "/group-select?next=test-paper", icon: Archive },
          { label: "All Books", description: "বিষয়ভিত্তিক বই ও resource", route: "/all-books", icon: BookOpen },
          { label: "Daily Study Goal", description: "দৈনিক পড়ার সময় ও পরীক্ষার লক্ষ্য", route: "/profile/goal", icon: Calendar },
        ],
      },
      {
        title: "Skills ও শেখার ল্যাব",
        items: [
          { label: "Skill Center", description: "Skill learning ও create পথ", route: "/skills-hub", icon: Sparkles },
          { label: "Graphics Design", description: "Graphic Design skill workspace", route: "/skills-hub?skill=Graphic%20Design", icon: Palette },
          { label: "Web & Apps Development", description: "ওয়েব ও অ্যাপ তৈরির skill path", route: "/skills-hub?skill=Web%20%26%20Apps%20Development", icon: Code2 },
          { label: "Coding Learning", description: "AI Coder learning path", route: "/skills-hub?skill=AI%20Coder", icon: Code2 },
          { label: "Freelancing Learning", description: "ফ্রিল্যান্সিং skill path", route: "/skills-hub?skill=Freelancing", icon: Briefcase },
          { label: "Trading Learning", description: "Trading Education skill path", route: "/skills-hub?skill=Trading%20Education", icon: BarChart3 },
          { label: "Language Learning", description: "ভাষা শেখার অনুশীলন", route: "/language-learning", icon: Globe },
          { label: "Word Mining", description: "শব্দার্থ ও grammar practice", route: "/word-mining", icon: Search },
          { label: "3D Learning Lab", description: "ইন্টারঅ্যাকটিভ, সরলীকৃত subject models", route: "/learning-lab", icon: GraduationCap },
        ],
      },
      {
        title: "আমার পড়াশোনা ও কার্যকলাপ",
        items: [
          { label: "Progress Chart", description: "নিজের অগ্রগতির সারাংশ", route: "/profile/progress", icon: BarChart3 },
          { label: "Exam History", description: "আগের পরীক্ষার ফল", route: "/profile/history", icon: History },
          { label: "Favorite Questions", description: "পছন্দের প্রশ্নগুলো", route: "/profile/favorites", icon: Award },
          { label: "Saved Questions", description: "সংরক্ষিত প্রশ্নগুলো", route: "/profile/saved", icon: Bookmark },
          { label: "Pinned Chats", description: "পিন করা chat conversations", route: "/chat-history?view=pinned", icon: Pin },
          { label: "My Skills", description: "নিজের Skill progress", route: "/profile/skills", icon: Sparkles },
          { label: "My Projects", description: "সংরক্ষিত Skill projects", route: "/profile/projects", icon: Briefcase },
          { label: "Achievements", description: "অর্জন ও badges", route: "/profile/achievements", icon: Award },
          { label: "Activity History", description: "নিজের app activity", route: "/profile/activity", icon: Activity },
          { label: "Mistake Tracker", description: "ভুল ও অধ্যায়ের অগ্রগতি", route: "/tracker", icon: Target },
          { label: "Notes", description: "নিজের পড়ার নোট", route: "/notes", icon: FileText },
        ],
      },
      {
        title: "আরও শেখার সুবিধা",
        items: [
          { label: "Notifications", description: "app notifications", route: "/notifications", icon: Bell },
          { label: "Theme Studio", description: "নিজের app theme সাজাও", route: "/theme-studio", icon: Palette },
          { label: "Music & Media", description: "অফিশিয়াল YouTube media player", route: "/music", icon: Music2 },
          { label: "SSC Reels", description: "নিজের education video ও playlist", route: "/reels", icon: Camera },
          { label: "Freelancing Tools", description: "ফ্রিল্যান্সিং বিষয়ক tools", route: "/freelancing", icon: Briefcase },
          { label: "Trading Tools", description: "Trading শেখার tools", route: "/trading", icon: BarChart3 },
          { label: "Profile Settings", description: "language, theme, AI preference ও account settings", route: "/profile#profile-settings", icon: UserRound },
        ],
      },
    ],
  },
  ai: {
    id: "ai",
    label: "AI",
    description: "চ্যাট, মডেল ও AI tools",
    icon: Brain,
    groups: [
      {
        title: "AI Chat",
        items: [
          { label: "AI Chat", description: "প্রশ্ন করো ও উত্তর নাও", route: "/chat", icon: MessageSquare },
          { label: "All-in-One AI", description: "সাধারণ AI assistant mode", route: "/chat?mode=omni-assistant", icon: WandSparkles },
          { label: "Voice Chat", description: "কথা বলে AI-এর সঙ্গে যোগাযোগ", route: "/chat?mode=ask&action=voice", icon: Headphones },
          { label: "AI History", description: "আগের chat conversations", route: "/chat-history", icon: History },
        ],
      },
      {
        title: "AI Models",
        items: [
          { label: "All AI Models", description: "উপলভ্য model profile ও নির্বাচন", route: "/profile/ai-models?view=all", icon: Brain },
          { label: "Prova AI Models", description: "Prova model profiles", route: "/profile/ai-models?view=prova", icon: Sparkles },
          { label: "Hena AI Models", description: "Hena model profiles", route: "/profile/ai-models?view=hena", icon: Users },
          { label: "Super Vision AI", description: "তালিকাভুক্ত Super Visation 4.5 model profile", route: "/profile/ai-models?view=super-vision", icon: Crown },
        ],
      },
      {
        title: "AI Tools",
        items: [
          { label: "AI Tools & Study Hub", description: "উপলভ্য AI ও study tools", route: "/features", icon: Search },
          { label: "Image Question Solver", description: "লিখে বা ছবিতে প্রশ্ন সমাধান", route: "/solve-question", icon: Image },
          { label: "AI Image Creator", description: "AI দিয়ে ছবি তৈরি", route: "/image-create", icon: Camera },
          { label: "AI Assistant", description: "Always-On AI screen", route: "/profile/always-on-ai", icon: Brain },
          { label: "Prompt Generator", description: "AI prompt তৈরি ও সাজানো", route: "/generate", icon: WandSparkles },
          { label: "Application Writer", description: "আবেদন ও দরখাস্ত লেখার সহায়তা", route: "/application-writer", icon: FileText },
          { label: "Coding Assistant", description: "কোড লেখা ও প্রোগ্রামিং tool", route: "/coder", icon: Code2 },
          { label: "AI Recommendations", description: "ব্যবহারকারীর জন্য AI recommendation", route: "/profile/ai-rec", icon: Sparkles },
        ],
      },
    ],
  },
  premium: {
    id: "premium",
    label: "PREMIUM",
    description: "প্ল্যান, payment, coin ও credit তথ্য",
    icon: Crown,
    groups: [
      {
        title: "Premium Plan ও Payment",
        items: [
          { label: "Buy Premium Plan", description: "বর্তমানে থাকা plan, bKash/Nagad ও transaction submission", route: "/subscription?tab=money#plan-options", icon: Crown },
          { label: "Monthly Plan", description: "মাসিক plan নির্বাচন", route: "/subscription?tab=money&plan=monthly#plan-options", icon: Calendar },
          { label: "Yearly Plan", description: "বার্ষিক plan নির্বাচন", route: "/subscription?tab=money&plan=yearly#plan-options", icon: Calendar },
          { label: "My Active Plan", description: "বর্তমান Premium status ও মেয়াদ", route: "/subscription?tab=money#active-plan", icon: ShieldCheck },
          { label: "Payment History", description: "সাম্প্রতিক subscription requests ও status", route: "/subscription?tab=money#payment-history", icon: History },
          { label: "bKash Payment", description: "bKash payment instructions ও submission", route: "/subscription?tab=money&method=bkash#payment-methods", icon: CreditCard },
          { label: "Nagad Payment", description: "Nagad payment instructions ও submission", route: "/subscription?tab=money&method=nagad#payment-methods", icon: CreditCard },
          { label: "Payment Verification", description: "Admin review status দেখো", route: "/subscription?tab=money#payment-history", icon: CheckCircle2 },
          { label: "Premium Benefits", description: "বর্তমান plan-এর সুবিধা দেখো", route: "/subscription?tab=money#premium-features", icon: Crown },
        ],
      },
      {
        title: "Master Coin",
        description: "বর্তমান ব্যবস্থা coin balance, platform rewards ও coin দিয়ে Premium trial চালায়।",
        notice: "টাকায় Master Coin package checkout বর্তমানে নেই; তাই কোনো coin purchase option দেখানো হচ্ছে না।",
        items: [
          { label: "Coin Balance & Rewards", description: "balance, reward marketplace ও request status", route: "/coins#coin-balance", icon: Coins },
          { label: "Coin Transaction History", description: "অর্জিত ও ব্যবহৃত coin-এর ledger", route: "/coins#coin-history", icon: History },
          { label: "Coin Premium Trial", description: "coin দিয়ে থাকা Premium trial redeem করো", route: "/subscription?tab=coins#coin-trial", icon: Crown },
        ],
      },
      {
        title: "AI Chat Credits",
        description: "বর্তমান daily credit balance ও ব্যবহারের ইতিহাস দেখো।",
        items: [
          { label: "AI Credit Balance", description: "AI Chat-এ বর্তমান daily balance ও message limit", route: "/chat#ai-credit-balance", icon: Sparkles },
          { label: "AI Credit Packages", description: "package amount ও price Admin প্রকাশ করলে দেখা যাবে", route: "/subscription?tab=ai-credits#credit-packages", icon: CreditCard },
          { label: "AI Credit History", description: "নিজের AI Chat credit transaction history", route: "/subscription?tab=ai-credits#credit-history", icon: History },
        ],
      },
    ],
  },
};

export const PROFILE_CATEGORY_ORDER: ProfileCategoryId[] = ["home", "ai", "premium"];