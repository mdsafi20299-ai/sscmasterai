import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Download, Eye, FileText, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import CertificateShell from "@/components/certificates/CertificateShell";
import { Button } from "@/components/ui/button";
import appLogo from "@/assets/app-logo.png";
import { APP_SCREEN_GUIDE } from "@/data/appScreenGuide";
import { downloadBlob } from "@/lib/certificateRender";
import { BrandedPdfPage, buildBrandedPdf } from "@/components/pdf/BrandedPdfPage";

export default function AppGuidePage() {
  const { sectionId } = useParams<{ sectionId?: string }>();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const section = useMemo(() => APP_SCREEN_GUIDE.find((item) => item.id === sectionId), [sectionId]);

  const run = async (kind: "download" | "share") => {
    setBusy(kind);
    try {
      const blob = await buildBrandedPdf(pagesRef.current);
      const safeName = (section?.id ?? "SSC-Master-AI-App-Guide").replace(/[^a-z0-9-]/gi, "-");
      const file = new File([blob], `SSC-Master-AI-${safeName}.pdf`, { type: "application/pdf" });
      if (kind === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: section?.title ?? "SSC Master AI App Guide" });
      } else {
        downloadBlob(blob, file.name);
        if (kind === "share") toast.success("এই ডিভাইসে Share নেই, তাই PDF ডাউনলোড হয়েছে");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("PDF তৈরি করা যায়নি");
    } finally {
      setBusy(null);
    }
  };

  if (sectionId && !section) {
    return <CertificateShell title="Guide not found" subtitle="এই গাইডটি পাওয়া যায়নি" back="/certificates/guide"><Button onClick={() => navigate("/certificates/guide")}>গাইড তালিকায় ফিরে যাও</Button></CertificateShell>;
  }

  if (!section) {
    return <CertificateShell title="SSC Master AI — App Guide" subtitle="স্ক্রিন অনুযায়ী বিস্তারিত PDF নির্বাচন করো" back="/certificates">
      <div className="mb-5 rounded-2xl border border-primary/20 bg-card p-4 shadow-card">
        <div className="flex items-center gap-3"><img src={appLogo} alt="SSC Master AI" className="h-12 w-12 rounded-xl" /><div><h2 className="font-bold">সম্পূর্ণ অ্যাপ গাইড</h2><p className="text-xs text-muted-foreground">Login থেকে Owner / Founder Details পর্যন্ত ধারাবাহিক তালিকা</p></div></div>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">প্রতিটি আইটেমে চাপ দিলে সেই screen বা feature-এর আলাদা বিস্তারিত PDF preview, Download এবং Share অপশন খুলবে। প্রতিটি PDF-এ Topic Name ও Page No থাকবে এবং SSC Master AI-এর নীল letterhead ব্যবহার হবে।</p>
      </div>
      <div className="space-y-3">
        {APP_SCREEN_GUIDE.map((item, index) => {
          const Icon = item.icon;
          return <button key={item.id} type="button" onClick={() => navigate(`/certificates/guide/${item.id}`)} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-primary/50 hover:bg-accent/40">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[10px] font-bold text-primary">SECTION {String(index + 1).padStart(2, "0")}</span><span className="block text-sm font-bold text-foreground">{item.title}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{item.summary}</span></span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>;
        })}
      </div>
    </CertificateShell>;
  }

  const Icon = section.icon;
  return <CertificateShell title={section.title} subtitle="বিস্তারিত Screen Guide PDF" back="/certificates/guide">
    <div className="sticky top-0 z-10 -mx-4 mb-4 grid grid-cols-3 gap-2 bg-background/90 px-4 py-2 backdrop-blur">
      <Button variant="outline" onClick={() => pagesRef.current?.scrollIntoView({ behavior: "smooth" })}><Eye className="h-4 w-4" /> Preview</Button>
      <Button onClick={() => run("download")} disabled={!!busy}>{busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download</Button>
      <Button variant="secondary" onClick={() => run("share")} disabled={!!busy}>{busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />} Share</Button>
    </div>
    <div ref={pagesRef} className="space-y-5" aria-label="Selected guide PDF preview">
      {Array.from({ length: Math.ceil(section.details.length / 3) }, (_, pageIndex) => {
        const pageDetails = section.details.slice(pageIndex * 3, pageIndex * 3 + 3);
        return <BrandedPdfPage key={pageIndex} number={pageIndex + 1} topicName={section.title}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, borderBottom: "3px solid #1d4ed8", paddingBottom: 16 }}>
            <div style={{ width: 62, height: 62, borderRadius: 16, background: "linear-gradient(135deg,#1d4ed8,#06b6d4)", color: "#fff", display: "grid", placeItems: "center" }}><Icon size={34} /></div>
            <div><p style={{ fontSize: 13, color: "#2563eb", fontWeight: 700 }}>SSC MASTER AI · APP SCREEN GUIDE</p><h1 style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.25, marginTop: 5 }}>{section.title}</h1></div>
          </div>
          {pageIndex === 0 && <p style={{ marginTop: 24, fontSize: 18, lineHeight: 1.75, color: "#334155" }}>{section.summary}</p>}
          <div style={{ marginTop: 28, display: "grid", gap: 16 }}>
            {pageDetails.map((detail, index) => <section key={detail.heading} style={{ border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 14, padding: "15px 17px" }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: "#123b8a" }}>{pageIndex * 3 + index + 1}. {detail.heading}</h2>
              <p style={{ marginTop: 7, fontSize: 15, lineHeight: 1.7, color: "#334155" }}>{detail.body}</p>
            </section>)}
          </div>
          <p style={{ marginTop: 24, fontSize: 12, color: "#64748b" }}>Screen guide · {section.title} · SSC Master AI</p>
        </BrandedPdfPage>;
      })}
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button type="button" variant="outline" onClick={() => navigate(section.route)}><ArrowUpRight className="h-4 w-4" />Screen খুলুন</Button>
      <Button type="button" variant="ghost" onClick={() => navigate("/certificates/guide")}><FileText className="h-4 w-4" />সব গাইড</Button>
    </div>
  </CertificateShell>;
}
