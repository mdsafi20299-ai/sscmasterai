import { useNavigate } from "react-router-dom";
import CertificateShell, { CertificateOptionCard } from "@/components/certificates/CertificateShell";
import certificateIcon from "@/assets/home-icons/certificate.png";
import pdfIcon from "@/assets/home-icons/pdf-guide.png";

export default function CertificateHubPage() {
  const navigate = useNavigate();
  return (
    <CertificateShell title="Certificate" subtitle="সার্টিফিকেট ও অ্যাপ গাইড" back="/">
      <div className="grid gap-4 md:grid-cols-2">
        <CertificateOptionCard image={certificateIcon} title="Certificate" description="৪০টি Hard MCQ পরীক্ষায় পাস করে Educational বা Skill সার্টিফিকেট নাও" onClick={() => navigate("/certificates/center")} />
        <CertificateOptionCard image={pdfIcon} title="PDF" description="SSC Master AI কীভাবে কাজ করে, কী কী আছে ও কী শিখতে পারবে — PDF গাইড" onClick={() => navigate("/certificates/guide")} />
      </div>
    </CertificateShell>
  );
}
