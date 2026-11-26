import bangla1 from "@/assets/books/bangla1.png";
import bangla2 from "@/assets/books/bangla2.png";
import english1 from "@/assets/books/english1.png";
import english2 from "@/assets/books/english2.png";
import math from "@/assets/books/math.png";
import higherMath from "@/assets/books/higher-math.png";
import physics from "@/assets/books/physics.png";
import chemistry from "@/assets/books/chemistry.png";
import biology from "@/assets/books/biology.png";
import bgs from "@/assets/books/bgs.png";
import islam from "@/assets/books/islam.png";
import hindu from "@/assets/books/hindu.png";
import ict from "@/assets/books/ict.png";
import physicalEdu from "@/assets/books/physical-edu.png";
import career from "@/assets/books/career.png";
import history from "@/assets/books/history.png";
import geography from "@/assets/books/geography.png";
import civics from "@/assets/books/civics.png";
import economics from "@/assets/books/economics.png";
import accounting from "@/assets/books/accounting.png";
import business from "@/assets/books/business.png";
import finance from "@/assets/books/finance.png";
import agriculture from "@/assets/books/agriculture.png";
import homeScience from "@/assets/books/home-science.png";
import artsCrafts from "@/assets/books/arts-crafts.png";

export type BookCategory = "common" | "science" | "arts" | "commerce";

export interface BookLogo {
  id: string;
  name: string;
  nameEn: string;
  logo: string;
  category: BookCategory;
}

export const BOOKS: BookLogo[] = [
  // Common (সবার জন্য)
  { id: "bangla1", name: "বাংলা ১ম পত্র", nameEn: "Bangla 1st", logo: bangla1, category: "common" },
  { id: "bangla2", name: "বাংলা ২য় পত্র", nameEn: "Bangla 2nd", logo: bangla2, category: "common" },
  { id: "english1", name: "ইংরেজি ১ম পত্র", nameEn: "English 1st", logo: english1, category: "common" },
  { id: "english2", name: "ইংরেজি ২য় পত্র", nameEn: "English 2nd", logo: english2, category: "common" },
  { id: "math", name: "গণিত", nameEn: "Mathematics", logo: math, category: "common" },
  { id: "bgs", name: "বাংলাদেশ ও বিশ্বপরিচয়", nameEn: "BGS", logo: bgs, category: "common" },
  { id: "islam", name: "ইসলাম শিক্ষা", nameEn: "Islam Studies", logo: islam, category: "common" },
  { id: "hindu", name: "হিন্দুধর্ম শিক্ষা", nameEn: "Hindu Studies", logo: hindu, category: "common" },
  { id: "ict", name: "তথ্য ও যোগাযোগ প্রযুক্তি", nameEn: "ICT", logo: ict, category: "common" },
  { id: "physical-edu", name: "শারীরিক শিক্ষা ও স্বাস্থ্য", nameEn: "Physical Education", logo: physicalEdu, category: "common" },
  { id: "career", name: "ক্যারিয়ার শিক্ষা", nameEn: "Career Education", logo: career, category: "common" },
  { id: "arts-crafts", name: "চারু ও কারুকলা", nameEn: "Arts & Crafts", logo: artsCrafts, category: "common" },

  // Science (বিজ্ঞান)
  { id: "physics", name: "পদার্থবিজ্ঞান", nameEn: "Physics", logo: physics, category: "science" },
  { id: "chemistry", name: "রসায়ন", nameEn: "Chemistry", logo: chemistry, category: "science" },
  { id: "biology", name: "জীববিজ্ঞান", nameEn: "Biology", logo: biology, category: "science" },
  { id: "higher-math", name: "উচ্চতর গণিত", nameEn: "Higher Math", logo: higherMath, category: "science" },

  // Arts (মানবিক)
  { id: "history", name: "ইতিহাস", nameEn: "History", logo: history, category: "arts" },
  { id: "geography", name: "ভূগোল ও পরিবেশ", nameEn: "Geography", logo: geography, category: "arts" },
  { id: "civics", name: "পৌরনীতি ও নাগরিকতা", nameEn: "Civics", logo: civics, category: "arts" },
  { id: "economics", name: "অর্থনীতি", nameEn: "Economics", logo: economics, category: "arts" },
  { id: "home-science", name: "গার্হস্থ্য বিজ্ঞান", nameEn: "Home Science", logo: homeScience, category: "arts" },
  { id: "agriculture", name: "কৃষি শিক্ষা", nameEn: "Agriculture", logo: agriculture, category: "arts" },

  // Commerce (ব্যবসায় শিক্ষা)
  { id: "accounting", name: "হিসাববিজ্ঞান", nameEn: "Accounting", logo: accounting, category: "commerce" },
  { id: "business", name: "ব্যবসায় উদ্যোগ", nameEn: "Business Entrepreneurship", logo: business, category: "commerce" },
  { id: "finance", name: "ফিন্যান্স ও ব্যাংকিং", nameEn: "Finance & Banking", logo: finance, category: "commerce" },
];

export const CATEGORY_LABELS: Record<BookCategory, string> = {
  common: "সাধারণ বিষয়",
  science: "বিজ্ঞান বিভাগ",
  arts: "মানবিক বিভাগ",
  commerce: "ব্যবসায় শিক্ষা",
};

export const getBooksByCategory = (cat: BookCategory) =>
  BOOKS.filter((b) => b.category === cat);
