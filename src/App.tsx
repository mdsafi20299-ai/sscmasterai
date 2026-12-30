import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import SplashScreen from "@/components/SplashScreen";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import ActivityTracker from "@/components/ActivityTracker";
import { TrialProvider } from "@/contexts/TrialContext";
import PaywallModal from "@/components/PaywallModal";
import Index from "./pages/Index";
import FunGamesPage from "./pages/FunGamesPage";
import ChatPage from "./pages/ChatPage";
import ChatMemoryPage from "./pages/ChatMemoryPage";
import ChatCommandCategoryPage from "./pages/ChatCommandCategoryPage";
import ChatCommandDestinationPage from "./pages/ChatCommandDestinationPage";
import QuestionsPage from "./pages/QuestionsPage";
import ProfilePage from "./pages/ProfilePage";
import ProfileCategoryPage from "./pages/ProfileCategoryPage";
import ProfileProgressPage from "./pages/ProfileProgressPage";
import ProfileSectionPage from "./pages/ProfileSectionPage";
import SubscriptionPage from "./pages/SubscriptionPage";
import AuthPage from "./pages/AuthPage";
import ExamPage from "./pages/ExamPage";
import ModelTestsPage from "./pages/ModelTestsPage";
import AdminChatPage from "./pages/AdminChatPage";
import FreelancingPage from "./pages/FreelancingPage";
import AllBooksPage from "./pages/AllBooksPage";
import GroupSelectPage from "./pages/GroupSelectPage";
import BookOptionsPage from "./pages/BookOptionsPage";
import BookPdfPage from "./pages/BookPdfPage";
import PdfReaderPage from "./pages/PdfReaderPage";
import TestPaperPage from "./pages/TestPaperPage";
import SkillTopicsPage from "./pages/SkillTopicsPage";
import TrackerPage from "./pages/TrackerPage";
import NotesPage from "./pages/NotesPage";
import AnswerCollectionPage from "./pages/AnswerCollectionPage";
import AnswerCollectionLogPage from "./pages/AnswerCollectionLogPage";
import ImageCreatePage from "./pages/ImageCreatePage";
import ImageStorePage from "./pages/ImageStorePage";
import TradingPage from "./pages/TradingPage";
import AiCoderPage from "./pages/AiCoderPage";
import SkillsHubPage from "./pages/SkillsHubPage";
import SkillChoicePage from "./pages/SkillChoicePage";
import SkillLearnPage from "./pages/SkillLearnPage";
import SkillCreatePage from "./pages/SkillCreatePage";
import SkillPracticePage from "./pages/SkillPracticePage";
import ProgrammingMasterPage from "./pages/ProgrammingMasterPage";
import MasterCoinPage from "./pages/MasterCoinPage";
import FeatureHubPage from "./pages/FeatureHubPage";
import DropshippingPage from "./pages/DropshippingPage";
import AlwaysOnAIPage from "./pages/AlwaysOnAIPage";
import PremiumDebugPage from "./pages/PremiumDebugPage";
import AiModelsPage from "./pages/AiModelsPage";
import ApplicationWriterPage from "./pages/ApplicationWriterPage";
import LanguageLearningPage from "./pages/LanguageLearningPage";
import ThemeStudioPage from "./pages/ThemeStudioPage";
import WordMiningPage from "./pages/WordMiningPage";
import MusicPage from "./pages/MusicPage";
import CommunityPage from "./pages/CommunityPage";
import { MusicPlayerProvider } from "@/contexts/MusicPlayerContext";
import ChatHistoryPage from "./pages/ChatHistoryPage";
import PromptGeneratorPage from "./pages/PromptGeneratorPage";
import NotificationsPage from "./pages/NotificationsPage";
import RankingPage from "./pages/RankingPage";
import CertificateHubPage from "./pages/certificates/CertificateHubPage";
import CertificateCenterPage from "./pages/certificates/CertificateCenterPage";
import CertificateExamPage from "./pages/certificates/CertificateExamPage";
import CertificateViewPage from "./pages/certificates/CertificateViewPage";
import CertificateVerifyPage from "./pages/certificates/CertificateVerifyPage";
import AppGuidePage from "./pages/certificates/AppGuidePage";
import AdminCertificatesPage from "./pages/admin/AdminCertificatesPage";
import QuestionSolverPage from "./pages/QuestionSolverPage";
import ReelsPage from "./pages/ReelsPage";
import SscReelsPage from "./pages/SscReelsPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import LegalPage from "./pages/LegalPage";
import LifetimeFreeBanner from "./components/LifetimeFreeBanner";
import AdminVerifyPage from "./pages/admin/AdminVerifyPage";
import AdminAuthPage from "./pages/admin/AdminAuthPage";
import AdminHomePage from "./pages/admin/AdminHomePage";
import AdminCategoryPage from "./pages/admin/AdminCategoryPage";
import AdminOptionPage from "./pages/admin/AdminOptionPage";
import AdminAiChatPage from "./pages/admin/AdminAiChatPage";
import AdminProfilePage from "./pages/admin/AdminProfilePage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminCoinsPage from "./pages/admin/AdminCoinsPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminUserDetailsPage from "./pages/admin/AdminUserDetailsPage";
import AdminAuditPage from "./pages/admin/AdminAuditPage";
import AdminModelsPage from "./pages/admin/AdminModelsPage";
import AdminBannersPage from "./pages/admin/AdminBannersPage";
import AdminRewardsPage from "./pages/admin/AdminRewardsPage";
import AdminReelsPage from "./pages/admin/AdminReelsPage";
import AdminSkillCatalogPage from "./pages/admin/AdminSkillCatalogPage";
import AdminAiUpdateRequestsPage from "./pages/admin/AdminAiUpdateRequestsPage";
import AiUpdateRequestsPage from "./pages/AiUpdateRequestsPage";
import { AdminProvider, useAdmin } from "@/contexts/AdminContext";

import FloatingAiBubble from "./components/FloatingAiBubble";
import NotFound from "./pages/NotFound";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { getAdminPathState } from "@/lib/adminAccess";
import AdminAccessDeniedPage from "./pages/admin/AdminAccessDeniedPage";
import McpPluginsPage from "./pages/McpPluginsPage";
import FounderPage from "./pages/FounderPage";
import AdminFounderPage from "./pages/admin/AdminFounderPage";

const EducationLabPage = lazy(() => import("./pages/EducationLabPage"));
const EducationCurriculumPage = lazy(() => import("./pages/EducationCurriculumPage"));
const AdminEducationContentPage = lazy(() => import("./pages/admin/AdminEducationContentPage"));

const OAuthConsentPage = lazy(() => import("./pages/OAuthConsentPage"));

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { pathname } = useLocation();
  const { user, loading, isGuest } = useAuth();
  const { isSuperAdmin, checking, verified, mainAppMode } = useAdmin();
  const adminPathState = getAdminPathState(pathname, {
    authLoading: loading,
    hasUser: Boolean(user),
    roleChecking: checking,
    isSuperAdmin,
  });

  if (pathname === "/forgot-password") return <ForgotPasswordPage />;
  if (pathname === "/reset-password") return <ResetPasswordPage />;
  if (pathname === "/privacy-policy") return <LegalPage kind="privacy" />;
  if (pathname === "/terms") return <LegalPage kind="terms" />;
  if (pathname === "/verify-certificate") return <CertificateVerifyPage />;
  if (pathname === "/admin/login" || pathname === "/admin/register") return <AdminAuthPage />;

  if (adminPathState === "auth-loading" || adminPathState === "role-checking") return null;
  if (adminPathState === "sign-in") return <AdminAuthPage />;
  if (adminPathState === "denied") return <AdminAccessDeniedPage />;
  if (adminPathState === "allowed") {
    if (!verified) return <AdminVerifyPage />;
    return (
      <Routes>
        <Route path="/admin" element={<AdminHomePage />} />
        <Route path="/admin/dashboard" element={<AdminHomePage />} />
        <Route path="/admin/c/:key" element={<AdminCategoryPage />} />
        <Route path="/admin/c/:key/:idx" element={<AdminOptionPage />} />
        <Route path="/admin/chat" element={<AdminAiChatPage />} />
        <Route path="/admin/profile" element={<AdminProfilePage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/users/:userId" element={<AdminUserDetailsPage />} />
        <Route path="/admin/coins" element={<AdminCoinsPage />} />
        <Route path="/admin/rewards" element={<AdminRewardsPage />} />
        <Route path="/admin/reels" element={<AdminReelsPage />} />
        <Route path="/admin/skills" element={<AdminSkillCatalogPage />} />
        <Route path="/admin/payments" element={<AdminPaymentsPage />} />
        <Route path="/admin/audit" element={<AdminAuditPage />} />
        <Route path="/admin/models" element={<AdminModelsPage />} />
        <Route path="/admin/update-requests" element={<AdminAiUpdateRequestsPage />} />
        <Route path="/admin/banners" element={<AdminBannersPage />} />
        <Route path="/admin/certificates" element={<AdminCertificatesPage />} />
        <Route path="/admin/learning-content" element={<Suspense fallback={<div className="p-6 text-center text-sm text-muted-foreground">লোড হচ্ছে…</div>}><AdminEducationContentPage /></Suspense>} />
        <Route path="/admin/founder" element={<AdminFounderPage />} />
        <Route path="*" element={<AdminHomePage />} />
      </Routes>
    );
  }

  if (loading) return null;

  if (!user && !isGuest) {
    return <AuthPage />;
  }

  // Outside-assistant sign-in approval; signed-out visitors see AuthPage above at this same URL.
  if (pathname === "/.lovable/oauth/consent") {
    return <Suspense fallback={null}><OAuthConsentPage /></Suspense>;
  }

  if (user && checking) return null;

  if (isSuperAdmin && !mainAppMode) {
    if (!verified) return <AdminVerifyPage />;
    return (
      <Routes>
        <Route path="/admin" element={<AdminHomePage />} />
        <Route path="/admin/dashboard" element={<AdminHomePage />} />
        <Route path="/admin/c/:key" element={<AdminCategoryPage />} />
        <Route path="/admin/c/:key/:idx" element={<AdminOptionPage />} />
        <Route path="/admin/chat" element={<AdminAiChatPage />} />
        <Route path="/admin/profile" element={<AdminProfilePage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/users/:userId" element={<AdminUserDetailsPage />} />
        <Route path="/admin/coins" element={<AdminCoinsPage />} />
        <Route path="/admin/rewards" element={<AdminRewardsPage />} />
        <Route path="/admin/reels" element={<AdminReelsPage />} />
        <Route path="/admin/skills" element={<AdminSkillCatalogPage />} />
        <Route path="/admin/payments" element={<AdminPaymentsPage />} />
        <Route path="/admin/audit" element={<AdminAuditPage />} />
        <Route path="/admin/models" element={<AdminModelsPage />} />
        <Route path="/admin/update-requests" element={<AdminAiUpdateRequestsPage />} />
        <Route path="/admin/banners" element={<AdminBannersPage />} />
        <Route path="/admin/certificates" element={<AdminCertificatesPage />} />
        <Route path="/admin/learning-content" element={<Suspense fallback={<div className="p-6 text-center text-sm text-muted-foreground">লোড হচ্ছে…</div>}><AdminEducationContentPage /></Suspense>} />
        <Route path="/admin/founder" element={<AdminFounderPage />} />
        <Route path="*" element={<AdminHomePage />} />
      </Routes>
    );
  }


  return (
    <TrialProvider>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/fun-games" element={<FunGamesPage />} />
        <Route path="/chat/temporary" element={<ChatPage key="temporary" />} />
        <Route path="/chat/incognito" element={<ChatPage key="incognito" />} />
        <Route path="/chat/memory" element={<ChatMemoryPage />} />
        <Route path="/profile/ai-collection" element={<AnswerCollectionPage />} />
        <Route path="/profile/ai-collection/log" element={<AnswerCollectionLogPage />} />
        <Route path="/profile/ai-updates" element={<AiUpdateRequestsPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/mcp-plugins" element={<McpPluginsPage />} />
        <Route path="/founder" element={<FounderPage />} />
        <Route path="/chat/commands/category/:groupId" element={<ChatCommandCategoryPage />} />
        <Route path="/chat/commands/item/:groupId/:itemId" element={<ChatCommandDestinationPage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/category/:category" element={<ProfileCategoryPage />} />
        <Route path="/profile/skills" element={<ProfileProgressPage initialSection="skills" />} />
        <Route path="/profile/projects" element={<ProfileProgressPage initialSection="projects" />} />
        <Route path="/profile/achievements" element={<ProfileProgressPage initialSection="achievements" />} />
        <Route path="/profile/activity" element={<ProfileProgressPage initialSection="activity" />} />
        <Route path="/coins" element={<MasterCoinPage />} />
        <Route path="/profile/ui-change" element={<ThemeStudioPage />} />
        <Route path="/profile/:section" element={<ProfileSectionPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/exam" element={<ExamPage />} />
        <Route path="/model-tests" element={<ModelTestsPage />} />
        <Route path="/admin-chat" element={<AdminChatPage />} />
        <Route path="/freelancing" element={<FreelancingPage />} />
        <Route path="/all-books" element={<AllBooksPage />} />
        <Route path="/test-paper" element={<TestPaperPage />} />
        <Route path="/group-select" element={<GroupSelectPage />} />
        <Route path="/book-options" element={<BookOptionsPage />} />
        <Route path="/book-pdf" element={<BookPdfPage />} />
        <Route path="/pdf-reader" element={<PdfReaderPage />} />
        <Route path="/skill" element={<SkillTopicsPage />} />
        <Route path="/tracker" element={<TrackerPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/image-create" element={<ImageCreatePage />} />
        <Route path="/image-store" element={<ImageStorePage />} />
        <Route path="/trading" element={<TradingPage />} />
        <Route path="/coder" element={<AiCoderPage />} />
        <Route path="/skills-hub" element={<SkillsHubPage />} />
        <Route path="/coding-master" element={<ProgrammingMasterPage />} />
        <Route path="/skills/:skillId" element={<SkillChoicePage />} />
        <Route path="/skills/:skillId/learn" element={<SkillLearnPage />} />
        <Route path="/skills/:skillId/practice-ai" element={<SkillPracticePage />} />
        <Route path="/skills/:skillId/practice" element={<SkillPracticePage />} />
        <Route path="/skills/:skillId/create" element={<SkillCreatePage />} />
        <Route path="/features" element={<FeatureHubPage />} />
        <Route path="/dropshipping" element={<DropshippingPage />} />
        <Route path="/profile/always-on-ai" element={<AlwaysOnAIPage />} />
        <Route path="/profile/premium-debug" element={<PremiumDebugPage />} />
        <Route path="/profile/ai-models" element={<AiModelsPage />} />
        <Route path="/application-writer" element={<ApplicationWriterPage />} />
        <Route path="/language-learning" element={<LanguageLearningPage />} />
        <Route path="/theme-studio" element={<ThemeStudioPage />} />
        <Route path="/word-mining" element={<WordMiningPage />} />
        <Route path="/learning-lab" element={<Suspense fallback={<div className="p-6 text-center text-sm text-muted-foreground">লোড হচ্ছে…</div>}><EducationLabPage /></Suspense>} />
        <Route path="/learning-lab/models" element={<Suspense fallback={<div className="p-6 text-center text-sm text-muted-foreground">লোড হচ্ছে…</div>}><EducationLabPage /></Suspense>} />
        <Route path="/learning-lab/curriculum" element={<Suspense fallback={<div className="p-6 text-center text-sm text-muted-foreground">লোড হচ্ছে…</div>}><EducationCurriculumPage /></Suspense>} />
        <Route path="/music" element={<MusicPage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/chat-history" element={<ChatHistoryPage />} />
        <Route path="/generate" element={<PromptGeneratorPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/ranking" element={<RankingPage />} />
        <Route path="/certificates" element={<CertificateHubPage />} />
        <Route path="/certificates/center" element={<CertificateCenterPage />} />
        <Route path="/certificates/exam" element={<CertificateExamPage />} />
        <Route path="/certificates/view/:code" element={<CertificateViewPage />} />
        <Route path="/certificates/guide" element={<AppGuidePage />} />
        <Route path="/certificates/guide/:sectionId" element={<AppGuidePage />} />
        <Route path="/solve-question" element={<QuestionSolverPage />} />
        <Route path="/ssc-reels" element={<SscReelsPage />} />
        <Route path="/reels" element={<ReelsPage />} />


        <Route path="*" element={<NotFound />} />
      </Routes>
      {isSuperAdmin && mainAppMode && <AdminReturnButton />}
      <PaywallModal />
      <LifetimeFreeBanner />
      <FloatingAiBubble />
    </TrialProvider>
  );
};

const AdminReturnButton = () => {
  const { setMainAppMode } = useAdmin();
  return (
    <button
      onClick={() => { setMainAppMode(false); window.location.assign("/admin"); }}
      className="fixed top-3 right-3 z-[60] text-[10px] font-bold px-3 py-1.5 rounded-full gradient-primary text-primary-foreground shadow-lg"
    >
      Admin Panel
    </button>
  );
};


const App = () => {
  const [showSplash, setShowSplash] = useState(() => sessionStorage.getItem("ssc_splash_seen") !== "1");
  useEffect(() => {
    // apply saved wallpaper on boot
    import("@/lib/wallpaper").then(({ applyWallpaper, getWallpaper }) => applyWallpaper(getWallpaper()));
    if (!showSplash) return;
    const t = setTimeout(() => setShowSplash(false), 5000);
    sessionStorage.setItem("ssc_splash_seen", "1");
    return () => clearTimeout(t);
  }, [showSplash]);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <MusicPlayerProvider>
            <LanguageProvider>
              <AuthProvider>
                <AdminProvider>
                  <ActivityTracker />
                  <AppRoutes />
                </AdminProvider>
              </AuthProvider>
            </LanguageProvider>
          </MusicPlayerProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
