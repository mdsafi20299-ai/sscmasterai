import { useNavigate } from "react-router-dom";
import CertificateShell from "@/components/certificates/CertificateShell";

export default function CertificateCenterPage() {
  const navigate = useNavigate();
  return (
    <CertificateShell title="Certificate Center" subtitle="৪০ MCQ · ৩০ মিনিট · পাস ১৫" back="/certificates">
      <div className="space-y-2">
        {[{ title: "Educational Certificate", detail: "ক্লাস অনুযায়ী বিষয়ভিত্তিক পরীক্ষা", path: "/certificates/exam?type=education" }, { title: "Skill Certificate", detail: "দক্ষতাভিত্তিক পরীক্ষা", path: "/certificates/exam?type=skill" }].map((item) => <button key={item.path} type="button" onClick={() => navigate(item.path)} className="flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:border-primary/50 hover:bg-primary/5"><span className="min-w-0"><span className="block text-sm font-bold text-foreground">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.detail}</span></span><span aria-hidden="true" className="text-xl text-primary">›</span></button>)}
      </div>
      <section className="neo-soft mt-6 rounded-2xl p-4 text-xs leading-relaxed text-muted-foreground">
        <h2 className="mb-2 text-sm font-bold text-foreground">পরীক্ষার নিয়ম</h2>
        <p>মোট ৪০টি Hard MCQ, সময় ৩০ মিনিট। প্রতিটি সঠিক উত্তরে ১ নম্বর, ভুলে ০। ১৫ পেলে পাস। সময় শেষ হলে নিজে থেকেই জমা হবে। নম্বর ও গ্রেড সার্ভারে যাচাই হয়। দিনে সর্বোচ্চ ৫টি পরীক্ষা শুরু করা যাবে।</p>
        <p className="mt-2">এটি SSC Master AI-এর শেখার সার্টিফিকেট; কোনো সরকারি বা বোর্ড-স্বীকৃত সনদ নয়।</p>
      </section>
    </CertificateShell>
  );
}
