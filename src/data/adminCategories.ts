export type AdminCategory = {
  key: string;
  title: string;
  emoji: string;
  subtitle: string;
  gradient: string;
  items: string[];
};

export const ADMIN_CATEGORIES: AdminCategory[] = [
  {
    key: "dashboard",
    title: "Dashboard",
    emoji: "📊",
    subtitle: "Overview & Stats",
    gradient: "from-blue-500 to-indigo-600",
    items: ["Overview", "Analytics", "Reports", "Statistics", "System Status", "Quick Actions"],
  },
  {
    key: "users",
    title: "Users",
    emoji: "👥",
    subtitle: "Manage Users",
    gradient: "from-violet-500 to-purple-600",
    items: ["All Users", "Students", "Teachers", "Parents", "Admins", "Moderators", "Active Users", "New Users", "Suspended Users", "User Permissions", "User Profile", "User Activity", "Login History", "Active Devices", "Sessions", "User Reports"],
  },
  {
    key: "education",
    title: "Education",
    emoji: "📚",
    subtitle: "Courses & Content",
    gradient: "from-emerald-500 to-teal-600",
    items: ["Learning Content", "Courses", "Subjects", "Chapters", "Lessons", "Notes", "Textbooks", "PDF Books", "Video Classes", "Audio Classes", "Study Materials", "Mind Maps", "Formula Books", "Bookmarks", "Downloads", "Learning Progress"],
  },
  {
    key: "exams",
    title: "Exams",
    emoji: "📝",
    subtitle: "Tests & Results",
    gradient: "from-orange-500 to-amber-600",
    items: ["Exams", "Model Tests", "MCQ", "CQ", "Question Bank", "Board Questions", "Previous Questions", "Mock Exams", "Timed Tests", "Live Exams", "Results", "Rankings", "Exam Analytics", "Exam Readiness", "Exam History"],
  },
  {
    key: "ai-center",
    title: "AI Center",
    emoji: "🤖",
    subtitle: "AI Tools & Agents",
    gradient: "from-fuchsia-500 to-pink-600",
    items: ["AI Personal Tutor", "AI Voice Assistant", "AI Camera Learning", "AI Homework Solver", "AI Research Assistant", "AI Study Planner", "AI Exam Coach", "AI Career Coach", "AI Skill Coach", "AI Language Partner", "AI Translator", "AI PDF Summary", "AI Note Generator", "AI Question Generator", "AI Flashcard Generator", "AI Writing Assistant", "AI Grammar Checker", "AI Coding Assistant", "AI Image Solver", "AI Agents", "AI Digital Twin", "AI Life Coach", "AI Configuration", "AI Usage Analytics", "Multi-Model Control"],
  },
  {
    key: "skills",
    title: "Skills",
    emoji: "🧠",
    subtitle: "Skills & Roadmap",
    gradient: "from-sky-500 to-cyan-600",
    items: ["Skill Catalog", "Study Skills", "AI Skills", "Digital Skills", "Coding Skills", "Creative Skills", "Language Skills", "Thinking Skills", "Life Skills", "Career Skills", "Money Skills", "Future Skills", "Skill Assessment", "Skill Roadmap", "Skill Challenges"],
  },
  {
    key: "future-tech",
    title: "Future Technology",
    emoji: "🚀",
    subtitle: "AR, VR, Robotics",
    gradient: "from-indigo-500 to-blue-700",
    items: ["AI Agents", "Robotics", "Drone Technology", "IoT", "Blockchain Basics", "Quantum Computing", "Space Technology", "Green Technology", "Smart City", "AR Learning", "VR Classroom", "3D Learning", "Virtual Science Lab", "3D Human Anatomy", "Interactive Globe", "Solar System Explorer", "AI Digital Twin"],
  },
  {
    key: "career",
    title: "Career",
    emoji: "💼",
    subtitle: "Jobs & Roadmap",
    gradient: "from-teal-500 to-emerald-700",
    items: ["Career Center", "Career Roadmap", "University Guide", "Scholarship Hub", "Internship Hub", "Remote Job Hub", "Freelancing Hub", "Entrepreneurship", "Business Skills", "Sales & Marketing", "Personal Branding", "CV Builder", "Interview Preparation", "AI Mock Interview", "Future Career Simulator"],
  },
  {
    key: "community",
    title: "Community",
    emoji: "🌍",
    subtitle: "Groups & Forum",
    gradient: "from-pink-500 to-rose-600",
    items: ["Study Groups", "Group Voice Study", "Global Classroom", "AI Mentor Room", "Doubt Forum", "Friend Challenges", "Community Posts", "Reported Content", "Moderation", "Community Analytics"],
  },
  {
    key: "finance",
    title: "Premium & Finance",
    emoji: "💰",
    subtitle: "Payments & Revenue",
    gradient: "from-yellow-500 to-orange-600",
    items: ["Premium Users", "Subscription Plans", "Payments", "Transactions", "Payment History", "Orders", "Revenue", "Refunds", "Coupons", "Rewards", "Invoices", "Subscription History"],
  },
  {
    key: "achievements",
    title: "Achievements",
    emoji: "🏆",
    subtitle: "Certificates & Badges",
    gradient: "from-amber-500 to-yellow-600",
    items: ["Certificates", "Skill Certificates", "Course Certificates", "Achievement Badges", "Skill Passport", "Digital Portfolio", "Certificate Verification", "XP System", "Levels", "Missions", "Daily Rewards", "Weekly Challenges", "Streaks", "Leaderboard"],
  },
  {
    key: "communication",
    title: "Communication",
    emoji: "📢",
    subtitle: "Notifications & Mail",
    gradient: "from-purple-500 to-violet-700",
    items: ["Notifications", "Announcements", "Push Notifications", "Email", "Broadcast", "Targeted Messages", "Scheduled Messages", "Notification History"],
  },
  {
    key: "security",
    title: "Security",
    emoji: "🔐",
    subtitle: "Auth & Permissions",
    gradient: "from-red-500 to-rose-700",
    items: ["Authentication", "Admin Permissions", "User Permissions", "Active Devices", "Active Sessions", "Login History", "Security Alerts", "Security Logs", "Audit Logs", "Privacy", "Access Control", "2FA"],
  },
  {
    key: "data-system",
    title: "Data & System",
    emoji: "☁️",
    subtitle: "Database & Backup",
    gradient: "from-slate-500 to-blue-700",
    items: ["Database Overview", "Collections / Tables", "Data Usage", "Cloud Storage", "Storage Usage", "Files", "Backup", "Restore", "Backup History", "API Management", "API Status", "API Usage", "System Status", "System Logs", "Maintenance Mode", "App Configuration"],
  },
  {
    key: "support",
    title: "Support",
    emoji: "🎧",
    subtitle: "Tickets & Help",
    gradient: "from-green-500 to-emerald-700",
    items: ["Support Dashboard", "Support Tickets", "Open Tickets", "Closed Tickets", "Help Center", "FAQ", "User Reports", "Bug Reports", "Feedback", "Contact Support"],
  },
  {
    key: "coin-operations",
    title: "Coin Management",
    emoji: "🪙",
    subtitle: "Wallets, rewards & student rank",
    gradient: "from-lime-500 to-emerald-600",
    items: ["Wallets & send coins", "Reward rules, claims & ranking"],
  },
  {
    key: "banner-ads",
    title: "Banner & Ads",
    emoji: "📣",
    subtitle: "Campaign management",
    gradient: "from-cyan-500 to-sky-600",
    items: ["Banner Manager"],
  },
  {
    key: "payment-review",
    title: "Payment Review",
    emoji: "🧾",
    subtitle: "Review submitted payments",
    gradient: "from-orange-500 to-rose-600",
    items: ["Pending payment review"],
  },
  {
    key: "admin-ai",
    title: "Admin AI",
    emoji: "🧠",
    subtitle: "Authorized command center",
    gradient: "from-indigo-500 to-blue-700",
    items: ["Admin AI Assistant"],
  },
  {
    key: "certificates",
    title: "Certificates",
    emoji: "🎓",
    subtitle: "Issued certificates & exams",
    gradient: "from-amber-500 to-orange-600",
    items: ["Issued Certificates"],
  },
  {
    key: "founder",
    title: "About Us",
    emoji: "👤",
    subtitle: "Founder profile & projects",
    gradient: "from-slate-600 to-cyan-700",
    items: ["Founder Profile"],
  },
  {
    key: "analytics",
    title: "Analytics",
    emoji: "📈",
    subtitle: "Live application statistics",
    gradient: "from-teal-500 to-cyan-600",
    items: ["Live Analytics"],
  },
];

export const adminCategoryOptionPath = (categoryKey: string, optionIndex: number) => {
  const selectedOption = ADMIN_CATEGORIES.find((category) => category.key === categoryKey)?.items[optionIndex];
  if (categoryKey === "coin-operations") return selectedOption === "Reward rules, claims & ranking" ? "/admin/rewards" : "/admin/coins";
  if (categoryKey === "banner-ads") return "/admin/banners";
  if (categoryKey === "certificates") return "/admin/certificates";
  if (categoryKey === "education" && selectedOption === "Learning Content") return "/admin/learning-content";
  if (categoryKey === "skills" && selectedOption === "Skill Catalog") return "/admin/skills";
  if (categoryKey === "payment-review") return "/admin/payments";
  if (categoryKey === "admin-ai") return "/admin/chat";
  if (categoryKey === "founder") return "/admin/founder";
  if (categoryKey === "analytics") return "/admin/c/analytics/0";
  if (categoryKey === "ai-center" && ["Multi-Model Control", "AI Configuration"].includes(selectedOption ?? "")) return "/admin/models";
  if (categoryKey === "users" && optionIndex === 0) return "/admin/users";
  if (categoryKey === "security" && selectedOption === "Audit Logs") return "/admin/audit";
  if (categoryKey === "finance" && selectedOption === "Payments") return "/admin/payments";
  return `/admin/c/${categoryKey}/${optionIndex}`;
};

const ADMIN_STAT_ROUTES: Record<string, string> = {
  users: "/admin/users",
  students: "/admin/users",
  premium_users: "/admin/users",
  revenue: "/admin/payments",
  model_tests: "/admin/models",
  content: "/admin/c/education",
  new_users_7d: "/admin/users",
  admins: "/admin/users",
};

export const adminStatRoute = (metricKey: string) => ADMIN_STAT_ROUTES[metricKey] ?? "/admin";

export const ADMIN_STATS = [
  { label: "Total Users", key: "users" },
  { label: "Students", key: "students" },
  { label: "Teachers", key: "teachers" },
  { label: "Parents", key: "parents" },
  { label: "Courses", key: "courses" },
  { label: "Exams", key: "exams" },
  { label: "Questions", key: "questions" },
  { label: "Premium Users", key: "premium" },
  { label: "Certificates", key: "certificates" },
  { label: "Payments", key: "payments" },
  { label: "Revenue", key: "revenue" },
  { label: "Support Tickets", key: "tickets" },
  { label: "AI Actions", key: "ai" },
];

export const ADMIN_PROFILE_SECTIONS = [
  { key: "information", title: "Admin Information", desc: "Personal & account details", items: ["Full Name", "Display Name", "Username", "Email", "Phone", "Admin ID", "Role", "Account Status", "Verification Status", "Joined Date", "Last Login", "Last Active"] },
  { key: "permissions", title: "Role & Permissions", desc: "Manage roles and access", items: ["User Management", "Education", "Exams", "AI", "Skills", "Career", "Community", "Finance", "Security", "Database", "System", "Support"] },
  { key: "activity", title: "Activity Overview", desc: "Your activity and summary", items: ["Total Actions", "Users Managed", "Courses Created", "Exams Created", "Questions Created", "Notifications Sent", "Reports Generated", "AI Commands", "Login History"] },
  { key: "security", title: "Security Settings", desc: "Password, 2FA, devices & sessions", items: ["Change Password", "Two-Factor Authentication", "Biometric Login", "Login Alerts", "Active Devices", "Active Sessions", "Login History", "Security Activity", "Account Recovery"] },
  { key: "notifications", title: "Notification Settings", desc: "Alerts and preferences", items: ["Admin Alerts", "Security Alerts", "System Alerts", "Payment Alerts", "User Reports", "AI Alerts", "Push Notifications", "Email Notifications"] },
  { key: "appearance", title: "Appearance", desc: "Theme, color, display", items: ["Light Mode", "Dark Mode", "Premium Blue/White Theme", "Rounded Cards", "Soft Shadows", "Smooth Animation", "Typography"] },
  { key: "settings", title: "System Settings", desc: "App, AI, and system config", items: ["Language", "Time Zone", "Date Format", "Currency", "AI Model", "AI Permissions", "Voice", "Response Settings"] },
  { key: "data", title: "Data & Storage", desc: "Backup, restore, storage", items: ["Database", "Backup", "Restore", "Cloud Storage", "Export Data"] },
  { key: "logs", title: "Logs", desc: "AI actions & audit logs", items: ["AI Action History", "Audit Logs", "System Logs", "Security Logs"] },
];
