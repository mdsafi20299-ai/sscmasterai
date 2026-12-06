/** Future-ready skill catalogue (2026–2035) used by the Skills Hub. */
export type SkillCategory = { key: string; emoji: string; title: string; items: string[] };

export const SKILL_CATEGORIES: SkillCategory[] = [
  { key: "study", emoji: "📖", title: "Study Skills", items: ["Fast Reading", "Smart Note Taking", "Memory Techniques", "Mind Mapping", "Exam Strategy", "Time Management", "Focus Training", "Revision Planner"] },
  { key: "ai", emoji: "🤖", title: "AI Skills", items: ["AI Basics", "Prompt Writing", "AI Tools Usage", "AI Research", "AI Ethics", "AI Content Creation"] },
  { key: "digital", emoji: "💻", title: "Digital Skills", items: ["Computer Basics", "Typing Speed", "Microsoft Office", "Google Workspace", "Internet Research", "Email Writing", "Cyber Safety"] },
  { key: "money", emoji: "💰", title: "Money Skills", items: ["Financial Literacy", "Budget Planning", "Saving Habit", "Digital Banking", "Mobile Banking", "Investment Basics"] },
  { key: "language", emoji: "🌍", title: "Language Skills", items: ["English Speaking", "English Grammar", "Public Speaking", "Presentation Skills", "Communication Skills"] },
  { key: "thinking", emoji: "🧠", title: "Thinking Skills", items: ["Critical Thinking", "Problem Solving", "Logical Reasoning", "Decision Making", "Creativity"] },
  { key: "career", emoji: "💼", title: "Career Skills", items: ["CV Builder", "Interview Preparation", "Freelancing Basics", "Entrepreneurship", "Personal Branding", "LinkedIn Profile"] },
  { key: "creative", emoji: "🎨", title: "Creative Skills", items: ["Graphic Design", "UI/UX Basics", "Video Editing", "Canva Design", "Content Creation"] },
  { key: "coding", emoji: "👨‍💻", title: "Coding Skills", items: ["Scratch", "HTML", "CSS", "JavaScript Basics", "Python Basics", "App Development Basics"] },
  { key: "future", emoji: "🔬", title: "Future Skills (2030–2035)", items: ["Robotics Basics", "IoT Basics", "Drone Technology", "AR/VR Basics", "Blockchain Basics", "Data Analysis", "Cloud Computing Basics", "Green Technology", "Space Technology Awareness"] },
  { key: "life", emoji: "❤️", title: "Life Skills", items: ["Leadership", "Teamwork", "Emotional Intelligence (EQ)", "Habit Building", "Goal Setting", "Stress Management", "Healthy Lifestyle"] },
  { key: "daily", emoji: "🏆", title: "Daily Skill Challenge", items: ["5-Minute English", "Daily AI Prompt", "Daily Math Puzzle", "Daily GK", "Daily Coding Challenge", "Daily Vocabulary", "Daily Brain Training"] },
  { key: "premium", emoji: "🌟", title: "Premium Skill Modules", items: ["AI Career Coach", "AI Skill Assessment", "Skill Roadmap", "Skill Certificate", "Live Mentorship", "Internship Hub", "Scholarship Guide"] },
  { key: "ai_technology", emoji: "🤖", title: "AI & Technology", items: ["AI Expert Learning", "AI Engineering", "Prompt Engineering", "AI Automation", "AI Agent Development", "Machine Learning Basics", "Data Science", "Software Development", "Web Development", "App Development", "Game Development", "Programming"] },
  { key: "digital_marketing", emoji: "📣", title: "Digital Marketing", items: ["Digital Marketing", "Affiliate Marketing", "Social Media Marketing", "Facebook Marketing", "Google Marketing", "SEO", "Content Marketing", "Email Marketing", "Ads Marketing", "Marketing Strategy", "Brand Marketing", "E-commerce Marketing"] },
  { key: "creative_media", emoji: "🎨", title: "Creative & Media", items: ["Graphics Design", "Video Editing", "Motion Graphics", "3D Animation", "UI/UX Design", "Logo Design", "Thumbnail Design", "Photography", "Video Production", "Content Creation"] },
  { key: "business", emoji: "🚀", title: "Business & Entrepreneurship", items: ["Entrepreneurship", "Business Management", "Startup Development", "Freelancing", "E-commerce", "Business Strategy", "Product Management", "Project Management", "Personal Branding", "Client Management"] },
  { key: "professional_skills", emoji: "🎓", title: "Professional Skills", items: ["Communication Skills", "English Speaking", "Professional Writing", "Presentation Skills", "Leadership", "Problem Solving", "Critical Thinking", "Research Skills", "Productivity", "Career Development"] },
];

/** Full future-app feature universe (A–Z inside each group). */
export const FEATURE_GROUPS: SkillCategory[] = [
  { key: "aicore", emoji: "🤖", title: "AI CORE", items: ["AI Camera Learning", "AI Career Coach", "AI Exam Coach", "AI Health Reminder", "AI Homework Solver", "AI Personal Tutor", "AI Research Assistant", "AI Skill Coach", "AI Study Planner", "AI Voice Assistant"] },
  { key: "immersive", emoji: "🥽", title: "IMMERSIVE LEARNING", items: ["3D Human Anatomy", "3D Learning", "AR Learning", "Interactive Globe", "Solar System Explorer", "Virtual Science Lab", "VR Classroom"] },
  { key: "analytics", emoji: "📊", title: "SMART ANALYTICS", items: ["Exam Readiness", "Focus Score", "Learning Analytics", "Memory Score", "Productivity Dashboard", "Skill Growth", "Weak Topic Detection"] },
  { key: "global", emoji: "🌍", title: "GLOBAL LEARNING", items: ["AI Language Partner", "Cultural Learning", "Global Classroom", "International Courses", "Live Translation"] },
  { key: "jobs", emoji: "💼", title: "CAREER & JOBS", items: ["Freelancing Hub", "Internship Hub", "Remote Job Hub", "Scholarship Hub", "Startup Hub", "University Hub"] },
  { key: "digitallife", emoji: "💳", title: "DIGITAL LIFE", items: ["Achievement Portfolio", "Certificate Vault", "Digital ID", "Secure Cloud Backup", "Student Wallet"] },
  { key: "health", emoji: "❤️", title: "HEALTH & WELLBEING", items: ["Eye Care Reminder", "Focus Music", "Meditation", "Sleep Tracker", "Stretch Reminder", "Water Reminder"] },
  { key: "social", emoji: "👥", title: "SOCIAL LEARNING", items: ["AI Mentor Room", "Doubt Forum", "Friend Challenges", "Group Voice Study", "Leaderboard", "Study Groups"] },
  { key: "futuretech", emoji: "🚀", title: "FUTURE TECHNOLOGY", items: ["AI Agents", "Blockchain Basics", "Drone Learning", "IoT Lab", "Quantum Basics", "Robotics", "Smart City Basics", "Space Technology"] },
  { key: "gamification", emoji: "🎮", title: "GAMIFICATION", items: ["Achievement Badges", "Daily Rewards", "Levels", "Missions", "Streak Rewards", "Weekly Challenges", "XP System"] },
  { key: "privacy", emoji: "🔒", title: "PRIVACY & SECURITY", items: ["Encrypted Cloud", "Face Unlock", "Fingerprint Login", "Privacy Dashboard", "Secure Notes"] },
  { key: "premiumf", emoji: "⭐", title: "PREMIUM", items: ["AI Coding Assistant", "AI Mock Interview", "AI Premium Tutor", "AI Presentation Maker", "AI Project Builder", "AI Resume Builder", "Offline AI", "Unlimited AI Chat"] },
  { key: "unique", emoji: "🌟", title: "UNIQUE FEATURES", items: ["AI Habit Builder", "AI Productivity Coach", "AI Reading Companion", "Digital Portfolio", "Dream Career Simulator", "Emergency Study Mode", "Future Skill Roadmap", "Offline Learning Mode", "Parent Dashboard", "Real-Time OCR", "Smart Bookmark", "Smart Revision Engine", "Teacher Dashboard", "Universal Search", "Voice Notes to Text"] },
];

export const ADVANCED_5 = [
  { title: "AI Digital Twin", desc: "শিক্ষার্থীর শেখার ধরণ অনুযায়ী ব্যক্তিগত AI সহকারী।", emoji: "🧬" },
  { title: "Future Career Simulator", desc: "বিভিন্ন পেশার ভার্চুয়াল অভিজ্ঞতা।", emoji: "🎯" },
  { title: "Smart Revision Engine", desc: "ভুলে যাওয়ার আগে স্বয়ংক্রিয় রিভিশন প্ল্যান।", emoji: "🔁" },
  { title: "Skill Passport", desc: "শেখা সব দক্ষতার ডিজিটাল পোর্টফোলিও ও সার্টিফিকেট।", emoji: "🛂" },
  { title: "AI Life Coach", desc: "পড়াশোনা, সময়, অভ্যাস ও লক্ষ্য পূরণে ব্যক্তিগত গাইড।", emoji: "🧭" },
];

export const skillPrompt = (skill: string, level: string) =>
  `"${skill}" — এই স্কিলটা ${level} লেভেল থেকে A–Z বাংলায় শেখাও। ধাপে ধাপে রোডম্যাপ, প্রতিদিনের ৩০ মিনিট প্ল্যান, বাস্তব উদাহরণ, ৫টি প্র্যাকটিস টাস্ক এবং কীভাবে ২০২৬–২০৩৫ সালের চাকরির বাজারে এটি কাজে লাগবে — সব দাও।`;

export const featurePrompt = (feature: string) =>
  `"${feature}" ফিচারটির মতো করে আমাকে সাহায্য করো। প্রথমে ছোট করে বলো এটা কী ও কীভাবে কাজে লাগে, তারপর আমার জন্য এটি ব্যবহার করে একটি বাস্তব সেশন শুরু করো (ধাপে ধাপে, বাংলায়)।`;

/** Complete skill inventories transcribed from the two uploaded SSC Master AI briefs. */
export const PROMPT_SKILL_CATEGORIES: SkillCategory[] = [
  { key: "prompt_a_1", emoji: "🤖", title: "AI & Artificial Intelligence", items: ["Artificial Intelligence", "AI Engineering", "Generative AI", "Prompt Engineering", "AI Automation", "AI Agent Development", "AI Chatbot Development", "Machine Learning", "Deep Learning", "Natural Language Processing", "Computer Vision", "AI Image Generation", "AI Video Generation", "AI Voice Generation", "AI Model Integration", "AI API Development", "AI Product Development", "AI Research", "RAG Development", "AI Workflow Design"] },
  { key: "prompt_a_2", emoji: "💻", title: "Coding & Software Development", items: ["Vibe Coding", "Web Development", "Frontend Development", "Backend Development", "Full Stack Development", "Software Development", "Software Engineering", "App Development", "Android Development", "iOS Development", "React Development", "Next.js", "JavaScript", "TypeScript", "Python Programming", "Java Programming", "C Programming", "C++ Programming", "HTML & CSS", "API Development", "Database Development", "Git & GitHub", "Debugging", "Cloud Development", "No-Code Development", "Low-Code Development", "PWA Development", "Web-to-APK Development"] },
  { key: "prompt_a_3", emoji: "🎬", title: "Video Editing & Content Creation", items: ["Video Editing", "Professional Video Editing", "Mobile Video Editing", "Cinematic Video Editing", "Short Video Editing", "YouTube Video Editing", "Reels Editing", "TikTok Video Editing", "Motion Graphics", "2D Animation", "3D Animation", "Visual Effects", "Color Grading", "Audio Editing", "Sound Design", "Thumbnail Design", "Content Creation", "Storytelling", "Script Writing", "Video Production"] },
  { key: "prompt_a_4", emoji: "📣", title: "Digital Marketing & Business", items: ["Digital Marketing", "Affiliate Marketing", "Social Media Marketing", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "YouTube Marketing", "Google Marketing", "SEO", "Search Engine Marketing", "Email Marketing", "Content Marketing", "Influencer Marketing", "Performance Marketing", "Brand Marketing", "Marketing Strategy", "Marketing Analytics", "Lead Generation", "Sales Funnel Development", "Online Business Management"] },
  { key: "prompt_a_5", emoji: "🎨", title: "Graphic Design & UI/UX", items: ["Graphic Design", "Logo Design", "UI Design", "UX Design", "UI/UX Design", "Web Design", "App Interface Design", "Brand Identity Design", "Poster Design", "Banner Design", "Social Media Design", "Typography", "Illustration", "3D Design", "Product Design", "Figma", "Canva Design", "Photoshop", "Illustrator"] },
  { key: "prompt_a_6", emoji: "🛍️", title: "E-commerce & Online Business", items: ["E-commerce Development", "Online Store Management", "Dropshipping", "Product Research", "Product Listing", "E-commerce Marketing", "Shopify", "WooCommerce", "Marketplace Management", "Customer Support", "Order Management", "Business Automation", "Digital Product Creation", "Online Entrepreneurship"] },
  { key: "prompt_a_7", emoji: "🎮", title: "Game Development", items: ["Game Development", "2D Game Development", "3D Game Development", "Unity Development", "Unreal Engine", "Game Design", "Game Programming", "Game UI Design", "Game Animation", "Game Testing", "Game Asset Creation"] },
  { key: "prompt_a_8", emoji: "📊", title: "Data & Technology", items: ["Data Analysis", "Data Science", "Data Visualization", "Excel", "Advanced Excel", "SQL", "Database Management", "Power BI", "Statistics", "Cybersecurity Fundamentals", "Networking", "Linux Fundamentals", "Cloud Computing", "DevOps Fundamentals", "Blockchain Fundamentals"] },
  { key: "prompt_a_9", emoji: "💼", title: "Freelancing & Professional Skills", items: ["Freelancing", "Fiverr", "Upwork", "Client Communication", "Project Management", "Portfolio Building", "Personal Branding", "Professional Communication", "Business Communication", "Time Management", "Problem Solving", "Critical Thinking", "Negotiation", "Team Management", "Entrepreneurship"] },
  { key: "prompt_a_10", emoji: "✍️", title: "Writing & Language", items: ["Creative Writing", "Content Writing", "Copywriting", "Technical Writing", "Blog Writing", "SEO Writing", "English Communication", "English Speaking", "English Grammar", "Translation", "Story Writing", "Professional Email Writing"] },
  { key: "prompt_a_11", emoji: "🚀", title: "Future Technology Skills", items: ["Robotics", "Internet of Things (IoT)", "AR Development", "VR Development", "Mixed Reality", "3D Modeling", "3D Printing", "Quantum Computing Fundamentals", "Autonomous Systems", "Smart Device Development", "Advanced AI Automation", "Emerging Technology Research"] },
  { key: "prompt_b_1", emoji: "🎬", title: "Programming & Software Development", items: ["Coding & Programming", "HTML & CSS", "JavaScript", "Python Programming", "C Programming", "C++ Programming", "Java Programming", "TypeScript", "Software Development", "Software Engineering", "Vibe Coding with AI", "VS Code Style Coding Workspace", "Git & GitHub", "API Development", "Backend Development", "Frontend Development", "Full-Stack Development"] },
  { key: "prompt_b_2", emoji: "📣", title: "Web & App Development", items: ["Web Development", "App Development", "Android App Development", "iOS App Development", "PWA Development", "React Development", "Next.js Development", "Database Development", "Supabase Development", "Website Design & Building", "Website to APK"] },
  { key: "prompt_b_3", emoji: "🎨", title: "Artificial Intelligence", items: ["AI Development", "AI Engineering", "AI Assistant Building", "AI Agent Development", "Prompt Engineering", "AI Automation", "Machine Learning", "Deep Learning", "Generative AI", "LLM Development", "Chatbot Development", "AI API Integration"] },
  { key: "prompt_b_4", emoji: "🛍️", title: "Graphics & Creative Design", items: ["Graphics Design", "Logo Design", "Banner Design", "Poster Design", "Thumbnail Design", "Brand Identity Design", "UI/UX Design", "Figma Design", "3D Design", "3D Modeling", "3D Animation", "Motion Graphics"] },
  { key: "prompt_b_5", emoji: "🎮", title: "Video, Audio & Content Creation", items: ["Video Editing", "CapCut Style A–Z", "Professional Video Editing", "Mobile Video Editing", "Desktop Video Editing", "Reels & Shorts Creation", "YouTube Video Creation", "Content Creation", "Photography", "Cinematography", "Audio Production", "Sound Design", "Voice-over Production", "Animation & Cartoon Creation"] },
  { key: "prompt_b_6", emoji: "📊", title: "Digital & Online Marketing", items: ["Digital Marketing", "Online Marketing", "Affiliate Marketing", "Social Media Marketing", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "YouTube Marketing", "SEO", "Search Engine Marketing", "Email Marketing", "Content Marketing", "Influencer Marketing", "Brand Marketing", "Performance Marketing", "E-commerce Marketing", "Marketing Analytics", "Lead Generation", "Copywriting", "Sales & Conversion Strategy"] },
  { key: "prompt_b_7", emoji: "💼", title: "Freelancing & Online Business", items: ["Freelancing A–Z", "Fiverr", "Upwork", "Freelancer.com", "Client Communication", "Portfolio Building", "Personal Branding", "Business Development", "Entrepreneurship", "E-commerce Business", "Dropshipping", "Digital Product Creation", "Online Business Management", "Affiliate Business Management"] },
  { key: "prompt_b_8", emoji: "✍️", title: "Technology & Future Skills", items: ["Cybersecurity Education", "Ethical Hacking Education", "Data Science", "Data Analytics", "Cloud Computing", "Robotics", "Internet of Things (IoT)", "Game Development", "Unity Development", "Unreal Engine", "Blockchain Fundamentals", "AR/VR Development"] },
  { key: "prompt_b_9", emoji: "🚀", title: "Office & Professional Skills", items: ["Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Google Workspace", "Data Entry", "Documentation", "Project Management", "Communication Skills", "English for Professionals", "Research & Analysis", "Problem Solving", "Business Planning"] },
];

export type PromptSkillProgram = {
  name: string;
  category: string;
  categoryKey: string;
  emoji: string;
  modules: string[];
  practiceTasks: string[];
};

export const PROMPT_SKILL_PROGRAMS: PromptSkillProgram[] = [
  {
    name: "Vibe Coding Mastery", category: "Featured A–Z Programs", categoryKey: "prompt_programs", emoji: "⌨️",
    modules: ["Introduction to Vibe Coding", "AI-Assisted Coding Fundamentals", "Prompt Engineering for Coding", "AI Website Building", "Lovable AI A–Z", "Bolt AI A–Z", "Replit AI A–Z", "Cursor AI A–Z", "VS Code AI Workflow", "HTML Fundamentals", "CSS Fundamentals", "JavaScript Fundamentals", "React Fundamentals", "Tailwind CSS", "Responsive Website Design", "Landing Page Development", "Portfolio Website Building", "Business Website Building", "E-commerce Website Building", "Dashboard Development", "Authentication Systems", "Supabase Database", "API Integration", "Payment Gateway Integration", "Backend Fundamentals", "Database Management", "Debugging and Error Fixing", "Website Optimization", "PWA Development", "Website to APK", "GitHub Integration", "Project Deployment", "Professional Client Projects", "Complete Real-World Projects"],
    practiceTasks: ["একটি responsive study dashboard-এর screen, state ও expected behavior লিখে prototype plan করো।", "একটি নিরাপদ demo project-এর data ownership, login flow ও test checklist তৈরি করো।", "একটি AI-generated code suggestion-এর জন্য reproduction, test ও privacy review লেখো."],
  },
  {
    name: "Professional Video Editing Mastery", category: "Featured A–Z Programs", categoryKey: "prompt_programs", emoji: "🎬",
    modules: ["Introduction to Video Editing", "Editing Fundamentals", "Video Editing Terminology", "Mobile Video Editing", "Desktop Video Editing", "CapCut A–Z", "Professional Timeline Editing", "Cutting and Trimming", "Transitions", "Keyframe Animation", "Speed Ramping", "Slow Motion", "Color Correction", "Color Grading", "Cinematic Editing", "Text Animation", "Motion Graphics", "Green Screen Editing", "Background Removal", "Audio Editing", "Sound Effects", "Voice-over Editing", "Subtitles and Captions", "Reels Editing", "YouTube Video Editing", "Shorts Editing", "Documentary Editing", "Promotional Video Editing", "Advertisement Editing", "Wedding Video Editing", "AI Video Editing", "AI Video Generation", "Advanced Effects", "Professional Export Settings", "Client Project Workflow", "Portfolio Development"],
    practiceTasks: ["অনুমতিপ্রাপ্ত 10–20 সেকেন্ডের clip-এর shot order, captions ও audio balance plan করো।", "একটি 30-second educational edit-এর timeline, transition ও export review checklist তৈরি করো।", "একটি client brief থেকে scope, asset rights ও delivery milestones নির্ধারণ করো."],
  },
  {
    name: "Affiliate Marketing Professional Mastery", category: "Featured A–Z Programs", categoryKey: "prompt_programs", emoji: "🔗",
    modules: ["Introduction to Affiliate Marketing", "How Affiliate Marketing Works", "Affiliate Marketing Business Models", "Affiliate Networks", "Amazon Affiliate Fundamentals", "International Affiliate Programs", "Bangladesh Affiliate Opportunities", "Product Research", "Niche Selection", "Audience Research", "Competitor Research", "Affiliate Link Management", "Landing Page Creation", "Website for Affiliate Marketing", "SEO for Affiliate Marketing", "Keyword Research", "Content Marketing", "Product Review Writing", "Product Comparison Content", "YouTube Affiliate Marketing", "Facebook Affiliate Marketing", "Instagram Affiliate Marketing", "TikTok Affiliate Marketing", "Pinterest Marketing", "Email Marketing", "Conversion Optimization", "Analytics and Tracking", "Campaign Management", "Affiliate Funnel Building", "International Audience Targeting", "Affiliate Disclosure and Ethics", "Commission Tracking", "Affiliate Business Scaling", "Professional Affiliate Projects"],
    practiceTasks: ["একটি fictional product-এর niche, audience, comparison criteria ও ethical disclosure plan লেখো।", "Sample affiliate campaign-এর content calendar ও measurable conversion signal তৈরি করো।", "Fictional click/conversion data দিয়ে commission হিসাব ও limitation নথিবদ্ধ করো."],
  },
  {
    name: "Complete Online Marketing Mastery", category: "Featured A–Z Programs", categoryKey: "prompt_programs", emoji: "📣",
    modules: ["Introduction to Online Marketing", "Digital Marketing Fundamentals", "Marketing Strategy", "Customer Research", "Target Audience Identification", "Branding and Positioning", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "YouTube Marketing", "Social Media Management", "Facebook Page Management", "Social Media Content Planning", "SEO Fundamentals", "Advanced SEO", "Google Search Marketing", "Search Engine Advertising", "Content Marketing", "Email Marketing", "WhatsApp Business Marketing", "Influencer Marketing", "Affiliate Marketing Fundamentals", "Paid Advertising Fundamentals", "Campaign Planning", "Ad Creative Design", "Copywriting", "Landing Page Optimization", "Lead Generation", "Sales Funnel Development", "Conversion Rate Optimization", "Marketing Analytics", "Customer Relationship Management", "E-commerce Marketing", "International Marketing", "Marketing Automation", "AI-Powered Marketing", "Professional Marketing Projects"],
    practiceTasks: ["একটি fictional service-এর audience, channel, content calendar ও campaign goal পরিকল্পনা করো।", "নমুনা analytics data থেকে conversion funnel-এর একটি improvement hypothesis লেখো।", "Consent, disclosure ও privacy বজায় রেখে একটি marketing campaign review checklist তৈরি করো."],
  },
];
