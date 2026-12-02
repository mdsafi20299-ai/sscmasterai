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
