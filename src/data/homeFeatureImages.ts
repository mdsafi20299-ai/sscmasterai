import studentRanking from "@/assets/home-icons/student-ranking.png";
import askAi from "@/assets/home-icons/ask-ai.png";
import applicationWriter from "@/assets/home-icons/application-writer.png";
import markedBook from "@/assets/home-icons/marked-book.png";
import questionBank from "@/assets/home-icons/question-bank.png";
import modelTest from "@/assets/home-icons/model-test.png";
import languageLearning from "@/assets/home-icons/language-learning.png";
import examQuiz from "@/assets/home-icons/exam-quiz.png";
import testPaper from "@/assets/home-icons/test-paper.png";
import graphicDesign from "@/assets/home-icons/graphic-design.png";
import freelancing from "@/assets/home-icons/freelancing.png";
import webApps from "@/assets/home-icons/web-apps.png";
import funGame from "@/assets/home-icons/fun-game.png";
import doAnything from "@/assets/home-icons/do-anything.png";
import performance from "@/assets/home-icons/performance.png";
import allBooks from "@/assets/home-icons/all-books.png";
import voiceChat from "@/assets/home-icons/voice-chat.png";
import mistakeTracker from "@/assets/home-icons/mistake-tracker.png";
import trading from "@/assets/home-icons/trading.png";
import imageCreate from "@/assets/home-icons/image-create.png";
import aiCoder from "@/assets/home-icons/ai-coder.png";
import dropshipping from "@/assets/home-icons/dropshipping.png";
import futureSkills from "@/assets/home-icons/future-skills.png";
import featureUniverse from "@/assets/home-icons/feature-universe.png";
import adminModelTest from "@/assets/home-icons/admin-model-test.png";
import questionSolver from "@/assets/home-icons/question-solver.png";
import sscReels from "@/assets/home-icons/ssc-reels.png";
import wordMining from "@/assets/home-icons/word-mining.png";
import learningLab from "@/assets/home-icons/learning-lab.png";
import themeStudio from "@/assets/home-icons/theme-studio.png";
import song from "@/assets/home-icons/song.png";
import studyVideoLibrary from "@/assets/home-icons/study-video-library.png";
import learn from "@/assets/home-icons/learn.png";
import ai from "@/assets/home-icons/ai.png";
import sscCommunity from "@/assets/home-icons/ssc-community.png";
import certificate from "@/assets/home-icons/certificate.png";
import pdfGuide from "@/assets/home-icons/pdf-guide.png";

export const HOME_FEATURE_IMAGES: Record<string, string> = {
  "0": studentRanking,
  "1": askAi,
  "2": applicationWriter,
  "3": markedBook,
  "4": questionBank,
  "5": modelTest,
  "6": languageLearning,
  "6.1": examQuiz,
  "6.2": testPaper,
  "7": graphicDesign,
  "8": freelancing,
  "9": webApps,
  "10": funGame,
  "11": doAnything,
  "12": performance,
  "13": allBooks,
  "14": voiceChat,
  "15": mistakeTracker,
  "16": trading,
  "17": imageCreate,
  "18": aiCoder,
  "19": dropshipping,
  "20": futureSkills,
  "21": featureUniverse,
  "22": adminModelTest,
  "27": questionSolver,
  "28": sscReels,
  "29": wordMining,
  "30": learningLab,
  "31": themeStudio,
  "32": song,
  "33": studyVideoLibrary,
  "23": learn,
  "24": ai,
  "25": sscCommunity,
  "34": certificate,
  "35": pdfGuide,
};

export const getHomeFeatureImage = (id: number) => HOME_FEATURE_IMAGES[String(id)];