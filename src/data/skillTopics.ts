export type SkillTopicItem = { title: string; desc?: string; prompt: string; icon: string };
export type SkillTopicSection = { title: string; emoji: string; headerClass: string; items: SkillTopicItem[] };

const azPrompt = (skill: string, topic: string, task?: string) =>
  `তুমি একজন অভিজ্ঞ ${skill} শিক্ষক। "${topic}" বিষয়টি বাংলায় ধাপে ধাপে শেখাও।${task ? `\nমূল কাজ: ${task}` : ""}\n\nদাও: কেন দরকার, দরকারি টুল, প্রথম অনুশীলন, বাস্তব উদাহরণ, সাধারণ ভুল, একটি নিরাপদ প্র্যাকটিস টাস্ক এবং পরের ধাপ।`;

const makeTopic = (skill: string) => (icon: string, title: string, desc: string): SkillTopicItem => ({
  icon,
  title,
  desc,
  prompt: azPrompt(skill, title, desc),
});

const web = makeTopic("Web & App Development");
const graphics = makeTopic("Graphic Design");
const freelancing = makeTopic("Freelancing");

export const SKILL_TOPIC_SECTIONS: Record<string, SkillTopicSection> = {
  webapp: {
    title: "🌐 Web & App Development (All Options)",
    emoji: "🌐",
    headerClass: "from-blue-600 to-indigo-600",
    items: [
      web("</>", "Frontend Development", "HTML structure, CSS design এবং JavaScript interaction তৈরি"),
      web("🟢", "Backend Development", "Login, user management এবং data processing-এর ভিত্তি"),
      web("🍃", "Database Management", "ব্যবহারকারীর বদলে নিরাপদ নমুনা data দিয়ে schema ও query অনুশীলন"),
      web("🧱", "Full Stack Development", "Frontend ও backend-এর দায়িত্ব আলাদা করে একটি app পরিকল্পনা"),
      web("☁️", "API Development", "App ও server-এর মধ্যে request এবং response বোঝা"),
      web("⛅", "Cloud Services", "hosting, storage ও access control-এর মৌলিক ধারণা"),
      web("🔥", "Firebase Development", "authentication, database ও storage-এর demo architecture"),
      web("🛒", "E-Commerce Development", "product, cart ও checkout-এর নিরাপদ flow"),
      web("📰", "CMS Development", "content model ও publishing workflow"),
      web("📲", "Progressive Web Apps (PWA)", "installable web app-এর manifest ও offline ধারণা"),
      web("📱", "Mobile App Development", "ছোট screen-এর navigation ও layout"),
      web("🦋", "Flutter Development", "widget tree ও responsive screen-এর ধারণা"),
      web("⚛️", "React Native Development", "component ও native navigation-এর ভিত্তি"),
      web("🤖", "Android Development", "activity, layout ও permission-এর মৌলিক ধারণা"),
      web("🍎", "iOS Development", "screen, navigation ও app lifecycle-এর ধারণা"),
      web("⚙️", "App Backend Development", "API, validation ও server-side authorization"),
      web("🎨", "UI/UX Development", "ব্যবহারকারীর কাজকে সহজ করে এমন flow ও layout"),
      web("🛡️", "Testing & QA", "repro steps, expected result ও regression check"),
      web("⚡", "Performance Optimization", "load time মাপা ও বড় resource কমানো"),
      web("🔒", "Security Implementation", "defensive validation, least privilege ও safe defaults"),
    ],
  },
  graphics: {
    title: "🎨 Graphics Design (All Options)",
    emoji: "🎨",
    headerClass: "from-fuchsia-600 to-purple-600",
    items: [
      graphics("🅰️", "Logo Design", "ছোট আকারেও পাঠযোগ্য mark ও wordmark তৈরি"),
      graphics("🏷️", "Brand Identity Design", "logo, type ও reusable brand rules সাজানো"),
      graphics("📱", "UI/UX Design", "একটি app screen-এর hierarchy ও user flow আঁকা"),
      graphics("🖨️", "Print Design", "banner, flyer ও brochure-এর print-ready layout"),
      graphics("👍", "Social Media Design", "একই brand-এর post ও thumbnail system"),
      graphics("🎞️", "Motion Graphics", "keyframe, timing ও readable movement পরিকল্পনা"),
      graphics("🖌️", "Illustration Design", "shape, silhouette ও visual storytelling অনুশীলন"),
      graphics("📦", "Packaging Design", "সামনের panel, information hierarchy ও dieline ভাবনা"),
      graphics("🔤", "Typography Design", "font pairing, hierarchy ও line length অনুশীলন"),
      graphics("📣", "Advertising Design", "একটি clear offer ও readable call-to-action সাজানো"),
    ],
  },
  freelancing: {
    title: "💼 Freelancing / Prelancing (All Options)",
    emoji: "💼",
    headerClass: "from-emerald-600 to-teal-600",
    items: [
      freelancing("💡", "Awareness", "কাজ, সময়, অনিশ্চয়তা ও client-এর দায়িত্ব বোঝা"),
      freelancing("🎓", "Basic Skill Learning", "একটি নির্দিষ্ট সেবার জন্য শেখার roadmap তৈরি"),
      freelancing("🎯", "Choosing Niche", "দক্ষতা, চাহিদা ও আগ্রহ মিলিয়ে niche নির্বাচন"),
      freelancing("📐", "Demo Practice", "বাস্তব client data ছাড়া sample project বানানো"),
      freelancing("🖥️", "Equipment Setup", "প্রয়োজনীয় device ও software-এর checklist"),
      freelancing("👤", "Account Creation", "platform-এর নিয়ম মেনে profile তথ্য প্রস্তুত"),
      freelancing("🟢", "Gig Creation", "সেবার scope, deliverables ও সীমা স্পষ্ট লেখা"),
      freelancing("💼", "Portfolio Building", "নিজস্ব বা অনুমোদিত sample কাজ সাজানো"),
      freelancing("🧑", "Profile Setup", "সত্য তথ্য দিয়ে পরিষ্কার professional profile"),
      freelancing("🔍", "Job Search (Upwork)", "নিরাপদ ও প্রাসঙ্গিক কাজ বাছাইয়ের checklist"),
      freelancing("🔎", "Keyword Research", "সেবার ভাষা দিয়ে search terms তুলনা"),
      freelancing("🅱️", "Logo / Branding", "নিজস্ব পরিচয়ের জন্য সংযত visual system"),
      freelancing("📊", "Market Research", "প্রকাশ্য তথ্য দিয়ে demand ও competition তুলনা"),
      freelancing("✅", "Niche Finalization", "একটি পরীক্ষাযোগ্য সেবা ও target client নির্ধারণ"),
      freelancing("🎁", "Offer Creation", "scope, revision ও delivery time একসঙ্গে লেখা"),
      freelancing("🌐", "Portfolio Website", "case study, contact ও accessibility সাজানো"),
      freelancing("💎", "Quality Work", "brief, review checklist ও handoff তৈরি"),
      freelancing("⭐", "Rating Strategy", "সৎ communication ও প্রত্যাশা ব্যবস্থাপনা"),
      freelancing("📈", "SEO Optimization", "সঠিক title ও description দিয়ে discoverability বাড়ানো"),
      freelancing("🧪", "Trial Projects", "নিজস্ব sample brief থেকে practice"),
      freelancing("⬆️", "Upload Gig / Portfolio", "platform guideline মেনে sample publish"),
      freelancing("🛡️", "Verification", "platform-এর official identity process অনুসরণ"),
      freelancing("🤝", "Winning First Client", "প্রাসঙ্গিক proposal ও বাস্তব delivery plan"),
      freelancing("🏅", "Experience Build", "completed work থেকে শেখা ও case study লেখা"),
      freelancing("📺", "YouTube Learning", "উৎস যাচাই করে শেখা ও নোট নেওয়া"),
      freelancing("🚀", "Zero to Pro Journey", "সাপ্তাহিক practice milestone স্থির করা"),
      freelancing("📝", "Proposal Writing", "client-এর brief ধরে ছোট, নির্দিষ্ট proposal"),
      freelancing("✉️", "Cover Letter Writing", "সত্য অভিজ্ঞতা ও deliverable দিয়ে পরিচিতি"),
      freelancing("💲", "Pricing Strategy", "সময়, scope ও revision ধরে quote হিসাব"),
      freelancing("💬", "Communication Skills", "clarifying questions ও written updates অনুশীলন"),
      freelancing("⏰", "Time Management", "milestone ও buffer ধরে কাজ পরিকল্পনা"),
      freelancing("💳", "Payment Setup", "platform-এর verified payment documentation পড়া"),
      freelancing("👥", "Client Retention", "handoff, follow-up ও support boundary নির্ধারণ"),
    ],
  },
};