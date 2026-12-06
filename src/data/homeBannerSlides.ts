import voiceAssistant from "@/assets/home/voice-assistant-labeled.webp.asset.json";
import vibeCoding from "@/assets/home/vibe-coding-labeled.webp.asset.json";
import credits from "@/assets/home/credits-labeled.webp.asset.json";
import aiFeatures from "@/assets/home/ai-features-labeled.webp.asset.json";
import azSkills from "@/assets/home/az-skills-labeled.webp.asset.json";
import askAi from "@/assets/home/ask-ai-labeled.webp.asset.json";
import allBooks from "@/assets/home/all-books-labeled.webp.asset.json";
import questionBank from "@/assets/home/question-bank-labeled.webp.asset.json";
import modelTest from "@/assets/home/model-test-labeled.webp.asset.json";
import imageCreate from "@/assets/home/image-create-labeled.webp.asset.json";
import videoEditing from "@/assets/home/video-editing-labeled.webp.asset.json";
import digitalMarketing from "@/assets/home/digital-marketing-labeled.webp.asset.json";
import imageStore from "@/assets/home/image-store-labeled.webp.asset.json";
import reelsCommunity from "@/assets/home/reels-community-labeled.webp.asset.json";
import learningLab from "@/assets/home/learning-lab-labeled.webp.asset.json";

export type HomeBannerSlide = {
  title: string;
  kicker: string;
  description: string;
  image: string;
  route: string;
  artwork: true;
};

export const HOME_BANNER_SLIDES: HomeBannerSlide[] = [
  { title: "AI Voice Assistant", kicker: "কথার মাধ্যমে শেখা", description: "কথা বলে পড়াশোনার সাহায্য নাও।", image: voiceAssistant.url, route: "/chat?mode=ask&action=voice", artwork: true },
  { title: "Vibe Coding Skill", kicker: "A–Z coding path", description: "ধাপে ধাপে coding শেখো ও project পরিকল্পনা করো।", image: vibeCoding.url, route: "/skills/vibe-coding-mastery", artwork: true },
  { title: "Credits & Coins", kicker: "Coin wallet", description: "Coin balance ও package options দেখো।", image: credits.url, route: "/coins", artwork: true },
  { title: "AI Features", kicker: "পড়া ও সৃজনশীলতার tools", description: "app-এর AI tools explore করো।", image: aiFeatures.url, route: "/features", artwork: true },
  { title: "A–Z Skill Programs", kicker: "শেখার চারটি পথ", description: "চারটি mastery path-এ lesson ধরে এগিয়ে চলো।", image: azSkills.url, route: "/skills-hub", artwork: true },
  { title: "Ask AI", kicker: "প্রশ্ন করো", description: "পড়াশোনা ও সাধারণ প্রশ্নে AI সহায়তা নাও।", image: askAi.url, route: "/chat?mode=ask", artwork: true },
  { title: "Class-wise Books", kicker: "Class অনুযায়ী বই", description: "তোমার saved class-এর প্রকাশিত বই দেখো।", image: allBooks.url, route: "/all-books", artwork: true },
  { title: "Question Bank", kicker: "প্রশ্নে অনুশীলন", description: "প্রশ্ন-অনুশীলনের সংগ্রহে যাও।", image: questionBank.url, route: "/questions", artwork: true },
  { title: "Model Test", kicker: "পরীক্ষার প্রস্তুতি", description: "উপলভ্য পরীক্ষায় নিজের প্রস্তুতি যাচাই করো।", image: modelTest.url, route: "/exam", artwork: true },
  { title: "AI Image Create", kicker: "AI image creation", description: "কল্পনাকে নতুন artwork-এ রূপ দাও।", image: imageCreate.url, route: "/image-create", artwork: true },
  { title: "Video Editing Mastery", kicker: "Video skills", description: "ধাপে ধাপে video editing skill শিখে নাও।", image: videoEditing.url, route: "/skills/video-editing", artwork: true },
  { title: "Online Marketing", kicker: "Marketing practice", description: "A–Z lesson ও practice task নিয়ে এগিয়ে চলো।", image: digitalMarketing.url, route: "/skills/complete-online-marketing-mastery", artwork: true },
  { title: "Image Store", kicker: "তোমার AI ছবি", description: "AI দিয়ে তৈরি ছবিগুলো নিজের collection-এ খুঁজে নাও।", image: imageStore.url, route: "/image-store", artwork: true },
  { title: "SSC Reels & Community", kicker: "Reels & community", description: "Reels ও community tools explore করো।", image: reelsCommunity.url, route: "/ssc-reels", artwork: true },
  { title: "Education Lab", kicker: "Curriculum & activities", description: "প্রকাশিত lesson ও শেখার activity browse করো।", image: learningLab.url, route: "/learning-lab/curriculum", artwork: true },
];