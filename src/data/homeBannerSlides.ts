import voiceAssistant from "@/assets/home-v2/voice-assistant-banner.webp.asset.json";
import mcpPlugins from "@/assets/home-v2/mcp-plugins-banner.webp.asset.json";
import guides from "@/assets/home-v2/guides-banner.webp.asset.json";
import testPaper from "@/assets/home-v2/test-paper-banner.webp.asset.json";
import books from "@/assets/home-v2/books-banner.webp.asset.json";
import mathSolver from "@/assets/home-v2/math-solver-banner.webp.asset.json";
import aiCollection from "@/assets/home-v2/ai-collection-banner.webp.asset.json";
import masterSkills from "@/assets/home-v2/master-skills-banner.webp.asset.json";
import certificates from "@/assets/home-v2/certificates-banner.webp.asset.json";
import reels from "@/assets/home-v2/reels-banner.webp.asset.json";
import song from "@/assets/home-v2/song-banner.webp.asset.json";
import learningLab from "@/assets/home-v2/learning-lab-banner.webp.asset.json";
import pdfGuide from "@/assets/home-v2/pdf-guide-banner.webp.asset.json";
import founder from "@/assets/home-v2/founder-banner.webp.asset.json";
import examRanking from "@/assets/home-v2/exam-ranking-banner.webp.asset.json";

export type HomeBannerSlide = {
  title: string;
  kicker: string;
  description: string;
  image: string;
  route: string;
  artwork: true;
};

export const HOME_BANNER_SLIDES: HomeBannerSlide[] = [
  { title: "AI Voice Assistant", kicker: "লাইভ কথা বলে শেখা", description: "Voice character বেছে নিয়ে কথা বলে পড়াশোনার সাহায্য নাও।", image: voiceAssistant.url, route: "/chat?mode=ask&action=voice", artwork: true },
  { title: "MCP & Plugins", kicker: "নতুন", description: "নিজের বই, ফলাফল, AI Collection ও Certificate tool এক জায়গায়।", image: mcpPlugins.url, route: "/mcp-plugins", artwork: true },
  { title: "Class 1-9 Guides", kicker: "নতুন", description: "Made Easy, Panjeree, Lecture বা Anupam বেছে নিয়ে বিষয় খোলো।", image: guides.url, route: "/test-paper", artwork: true },
  { title: "SSC Test Paper", kicker: "Class 10", description: "বই ধরে বোর্ড-স্টাইল Test Paper ও প্রকাশিত PDF দেখো।", image: testPaper.url, route: "/test-paper", artwork: true },
  { title: "Class 1-10 Books", kicker: "School & Madrasa", description: "তোমার Class ও শিক্ষাধারা অনুযায়ী NCTB বই।", image: books.url, route: "/all-books", artwork: true },
  { title: "AI Question Solver", kicker: "ছবি তুলে সমাধান", description: "প্রশ্নের ছবি দিলেই ধাপে ধাপে সমাধান, সুন্দর গাণিতিক সূত্রসহ।", image: mathSolver.url, route: "/solve-question", artwork: true },
  { title: "AI Collection", kicker: "Like · Save · Download", description: "পছন্দের AI উত্তরগুলো Profile-এ জমিয়ে রাখো।", image: aiCollection.url, route: "/profile/ai-collection", artwork: true },
  { title: "22 Master Skills", kicker: "একটার পর একটা", description: "Graphics Design থেকে Vibe Coding — ২২টি Skill ধারাবাহিকভাবে।", image: masterSkills.url, route: "/skills-hub", artwork: true },
  { title: "Certificate Exams", kicker: "আসল অর্জন", description: "পরীক্ষা দিয়ে যাচাইযোগ্য Certificate অর্জন করো।", image: certificates.url, route: "/certificates", artwork: true },
  { title: "SSC Reels", kicker: "Full screen", description: "পুরো স্ক্রিনে Reels; শেষ হলে আবার এলোমেলো ক্রমে আসে।", image: reels.url, route: "/ssc-reels", artwork: true },
  { title: "Song", kicker: "Background-এ চলে", description: "অ্যাপের ভেতরেই গান শোনো, অন্য স্ক্রিনে গেলেও চলবে।", image: song.url, route: "/music", artwork: true },
  { title: "3D Learning Lab", kicker: "বিজ্ঞান 3D-তে", description: "বই → অধ্যায় → টপিক ধরে 3D model দেখো।", image: learningLab.url, route: "/learning-lab", artwork: true },
  { title: "PDF Guide & Library", kicker: "Open · Download", description: "SSC Master AI-এর icon-ভিত্তিক PDF Guide ও প্রকাশিত PDF।", image: pdfGuide.url, route: "/certificates/guide", artwork: true },
  { title: "Meet Our Founder", kicker: "About Us", description: "SSC Master AI-এর প্রতিষ্ঠাতা Safi Shekh সম্পর্কে জানো।", image: founder.url, route: "/founder", artwork: true },
  { title: "Exam & Ranking", kicker: "Practice · Score · Rise", description: "পরীক্ষা দাও, ফল দেখো, Ranking-এ এগিয়ে যাও।", image: examRanking.url, route: "/exam", artwork: true },
];
