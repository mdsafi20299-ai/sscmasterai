import { Award, BookOpen, Bookmark, ClipboardCheck, type LucideIcon } from "lucide-react";

export type McpToolInfo = {
  name: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export const MCP_SERVER_INFO = {
  name: "ssc-master-ai-35",
  title: "SSC Master Ai (35)",
  version: "0.1.0",
};

export const MCP_TOOL_CATALOG: McpToolInfo[] = [
  { name: "list_my_books", title: "আমার বই", description: "শিক্ষার্থীর saved Class ও School/Madrasa অনুযায়ী প্রকাশিত বইয়ের তালিকা।", icon: BookOpen },
  { name: "list_my_exam_results", title: "পরীক্ষার ফল", description: "নিজের সংরক্ষিত practice exam-এর ফল, নম্বর ও তারিখ।", icon: ClipboardCheck },
  { name: "list_my_ai_collection", title: "AI Collection", description: "নিজের Like, Save বা Download করা AI উত্তর।", icon: Bookmark },
  { name: "list_my_certificates", title: "আমার সার্টিফিকেট", description: "নিজের server-issued certificate-এর code, বিষয়, ফল ও বর্তমান status।", icon: Award },
];
