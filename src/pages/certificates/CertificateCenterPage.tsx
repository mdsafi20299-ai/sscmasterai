import { useNavigate } from "react-router-dom";
import CertificateShell, { CertificateOptionCard } from "@/components/certificates/CertificateShell";
import educationIcon from "@/assets/home-icons/education-certificate.png";
import skillIcon from "@/assets/home-icons/skill-certificate.png";

export default function CertificateCenterPage() {
  const navigate = useNavigate();
  return (
    <CertificateShell title="Certificate Center" subtitle="৪০ MCQ · ৩০ মিনিট · পাস ১৫" back="/certificates">
      <div className="grid gap-4 md:grid-cols-2">
        <CertificateOptionCard image={educationIcon} title="Educational Certificate" description="গণিত, পদার্থ, রসায়ন, ICT, ইংরেজি, বাংলা সহ যেকোনো বিষয়ে পরীক্ষা দাও" onClick={() => navigate("/certificates/exam?type=education")} />
        <CertificateOptionCard image={skillIcon} title="Skill Certificate" description="Vibe Coding, Video Editing, Marketing, Python সহ সব Skill-এ পরীক্ষা দাও" onClick={() => navigate("/certificates/exam?type=skill")} />
      </div>
      <section className="neo-soft mt-6 rounded-2xl p-4 text-xs leading-relaxed text-muted-foreground">
        <h2 className="mb-2 text-sm font-bold text-foreground">পরীক্ষার নিয়ম</h2>
        <p>মোট ৪০টি Hard MCQ, সময় ৩০ মিনিট। প্রতিটি সঠিক উত্তরে ১ নম্বর, ভুলে ০। ১৫ পেলে পাস। সময় শেষ হলে নিজে থেকেই জমা হবে। নম্বর ও গ্রেড সার্ভারে যাচাই হয়। দিনে সর্বোচ্চ ৫টি পরীক্ষা শুরু করা যাবে।</p>
        <p className="mt-2">এটি SSC Master AI-এর শেখার সার্টিফিকেট; কোনো সরকারি বা বোর্ড-স্বীকৃত সনদ নয়।</p>
      </section>
    </CertificateShell>
  );
}
