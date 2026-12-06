import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Loader2, ShieldAlert, ShieldX } from "lucide-react";
import CertificateShell from "@/components/certificates/CertificateShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyCertificate } from "@/lib/certificateApi";
import { certificateTypeLabel } from "@/data/certificateSubjects";

/** Public page: anyone can check a Certificate ID or scan the QR code. */
export default function CertificateVerifyPage() {
  const [params, setParams] = useSearchParams();
  const code = (params.get("code") ?? "").trim().toUpperCase();
  const [input, setInput] = useState(code);
  const result = useQuery({ queryKey: ["verify-certificate", code], queryFn: () => verifyCertificate(code), enabled: code.length >= 6 });
  const cert = result.data;

  return (
    <CertificateShell title="Certificate Verification" subtitle="SSC Master AI" back="/" bare>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setParams(input.trim() ? { code: input.trim().toUpperCase() } : {}); }}>
        <Input aria-label="Certificate ID" placeholder="SMA-2026-XXXXXXXXXX" value={input} onChange={(e) => setInput(e.target.value)} />
        <Button type="submit">Verify</Button>
      </form>
      <div className="mt-6">
        {result.isFetching && <div role="status" className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
        {result.isError && <p role="alert" className="text-center text-sm text-destructive">যাচাই করা যায়নি। আবার চেষ্টা করো।</p>}
        {!result.isFetching && code && result.isSuccess && !cert && (
          <section className="neo-soft rounded-2xl p-6 text-center"><ShieldX className="mx-auto h-12 w-12 text-destructive" /><h2 className="mt-2 font-bold text-foreground">সার্টিফিকেট পাওয়া যায়নি</h2><p className="mt-1 text-xs text-muted-foreground">এই ID দিয়ে SSC Master AI কোনো সার্টিফিকেট ইস্যু করেনি।</p></section>
        )}
        {cert && !result.isFetching && (
          <section className="neo-soft rounded-2xl p-6" aria-label="যাচাইয়ের ফল">
            <div className="text-center">
              {cert.status === "valid" ? <BadgeCheck className="mx-auto h-12 w-12 text-primary" /> : <ShieldAlert className="mx-auto h-12 w-12 text-destructive" />}
              <h2 className="mt-2 text-lg font-extrabold text-foreground">{cert.status === "valid" ? "Verified — এটি আসল সার্টিফিকেট" : "এই সার্টিফিকেটটি বাতিল করা হয়েছে"}</h2>
            </div>
            <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              {[["Certificate ID", cert.certificate_code], ["নাম", cert.full_name], ["ধরন", certificateTypeLabel(cert.certificate_type)], ["বিষয়/Skill", cert.subject],
                ["নম্বর", `${cert.marks}/${cert.total_marks}`], ["গ্রেড", cert.grade], ["পরীক্ষার তারিখ", new Date(cert.exam_date).toLocaleDateString("bn-BD")], ["ইস্যুর তারিখ", new Date(cert.issued_at).toLocaleDateString("bn-BD")]]
                .map(([k, v]) => <div key={k} className="rounded-xl bg-muted/50 p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-bold text-foreground">{v}</dd></div>)}
            </dl>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">Issued by SSC Master AI learning platform — not a government or board qualification.</p>
          </section>
        )}
      </div>
    </CertificateShell>
  );
}
