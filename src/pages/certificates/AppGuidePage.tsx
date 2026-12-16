import { useEffect, useRef, useState, type ReactNode } from "react";
import { Award, BookOpen, Bot, ClipboardList, Code2, Download, Eye, Info, LibraryBig, ListOrdered, Loader2, Plug, Share2, Sparkles, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";
import CertificateShell from "@/components/certificates/CertificateShell";
import { Button } from "@/components/ui/button";
import letterhead from "@/assets/certificate/guide-letterhead.png.asset.json";
import appLogo from "@/assets/app-logo.png";
import { APP_GUIDE_SECTIONS, type GuideSection } from "@/data/appGuideSections";
import { downloadBlob } from "@/lib/certificateRender";

const PAGE_W = 800;
const PAGE_H = 1200;
const FONT = "'Hind Siliguri', 'Noto Sans Bengali', system-ui, sans-serif";
const GUIDE_ICONS: Record<GuideSection["icon"], LucideIcon> = {
  info: Info, books: BookOpen, guide: LibraryBig, board: ClipboardList,
  ai: Bot, mcp: Plug, skills: Sparkles, certificate: Award,
  student: UserRound, steps: ListOrdered, founder: UserRound, projects: Code2,
};

function GuidePage({ children, number }: { children: ReactNode; number: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / PAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={wrapRef} className="mx-auto w-full max-w-[800px] overflow-hidden rounded-xl border border-border shadow-card" style={{ height: PAGE_H * scale }}>
    <div data-guide-page style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative", fontFamily: FONT, color: "#0b2a6b", backgroundImage: `url(${letterhead.url})`, backgroundSize: "100% 100%", backgroundColor: "#fff" }}>
      <div style={{ position: "absolute", top: 165, left: 70, right: 70, bottom: 200, overflow: "hidden" }}>{children}</div>
      <div style={{ position: "absolute", bottom: 160, left: 0, right: 0, textAlign: "center", fontSize: 13, color: "#475569" }}>SSC Master AI · sscmasterai.lovable.app · Page {number}</div>
    </div>
  </div>;
}

export default function AppGuidePage() {
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const buildPdf = async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const nodes = Array.from(pagesRef.current?.querySelectorAll<HTMLElement>("[data-guide-page]") ?? []);
    const pdf = new jsPDF({ unit: "px", format: [PAGE_W, PAGE_H], hotfixes: ["px_scaling"] });
    for (const [index, node] of nodes.entries()) {
      const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: "#ffffff", onclone: (_doc, el) => { el.style.transform = "none"; } });
      if (index > 0) pdf.addPage([PAGE_W, PAGE_H]);
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W, PAGE_H);
    }
    return pdf.output("blob");
  };
  const run = async (kind: "download" | "share") => {
    setBusy(kind);
    try {
      const blob = await buildPdf();
      const file = new File([blob], "SSC-Master-AI-Guide.pdf", { type: "application/pdf" });
      if (kind === "share" && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "SSC Master AI Guide" });
      else { downloadBlob(blob, file.name); if (kind === "share") toast.success("এই ডিভাইসে Share নেই, তাই PDF ডাউনলোড হয়েছে"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("PDF তৈরি করা যায়নি");
    } finally { setBusy(null); }
  };
  const toc = [{ id: "cover", icon: "info" as const, title: "Cover" }, ...APP_GUIDE_SECTIONS];
  return <CertificateShell title="SSC Master AI Guide" subtitle="প্রতিটি option-এর icon ও বিস্তারিত — PDF" back="/certificates">
    <div className="sticky top-0 z-10 -mx-4 mb-4 grid grid-cols-3 gap-2 bg-background/90 px-4 py-2 backdrop-blur">
      <Button variant="outline" onClick={() => pagesRef.current?.scrollIntoView({ behavior: "smooth" })}><Eye className="h-4 w-4" /> Preview</Button>
      <Button onClick={() => run("download")} disabled={!!busy}>{busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download</Button>
      <Button variant="secondary" onClick={() => run("share")} disabled={!!busy}>{busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />} Share</Button>
    </div>
    <div ref={pagesRef} className="space-y-6" aria-label="PDF পৃষ্ঠাসমূহ">
      <GuidePage number={1}><div style={{ textAlign: "center", paddingTop: 120 }}><img src={appLogo} alt="SSC Master AI" style={{ width: 150, height: 150, borderRadius: 32, margin: "0 auto", boxShadow: "0 12px 30px rgba(11,42,107,.25)" }} /><h2 style={{ fontSize: 52, fontWeight: 800, marginTop: 40 }}>SSC Master AI</h2><p style={{ fontSize: 24, color: "#1d4ed8", marginTop: 8 }}>সম্পূর্ণ অ্যাপ গাইড</p><p style={{ fontSize: 18, color: "#334155", marginTop: 40, lineHeight: 1.7 }}>কীভাবে কাজ করে · কী কী আছে · কী শিখতে পারবে</p><div style={{ margin: "60px auto 0", width: 420, padding: "18px 24px", borderRadius: 18, background: "linear-gradient(135deg,#1d4ed8,#0891b2)", color: "#fff", fontSize: 18, fontWeight: 700 }}>Learn Smarter · Achieve Higher</div></div></GuidePage>
      <GuidePage number={2}><h2 style={{ fontSize: 34, fontWeight: 800, borderBottom: "3px solid #1d4ed8", paddingBottom: 10 }}>সূচিপত্র</h2><ol style={{ marginTop: 18, fontSize: 17, lineHeight: 1.9 }}>{toc.map((section, index) => { const Icon = GUIDE_ICONS[section.icon]; return <li key={section.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottom: "1px dashed #cbd5e1" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><Icon size={22} color="#1d4ed8" /><span>{section.title}</span></span><span>{index === 0 ? 1 : index + 2}</span></li>; })}</ol></GuidePage>
      {APP_GUIDE_SECTIONS.map((section, index) => { const Icon = GUIDE_ICONS[section.icon]; return <GuidePage key={section.id} number={index + 3}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}><span data-guide-icon={section.icon} style={{ width: 64, height: 64, borderRadius: 18, background: "linear-gradient(135deg,#1d4ed8,#06b6d4)", color: "#fff", display: "grid", placeItems: "center" }}><Icon size={34} /></span><h2 style={{ fontSize: 32, fontWeight: 800 }}>{section.title}</h2></div>
        <p style={{ marginTop: 20, fontSize: 18, lineHeight: 1.65, color: "#334155" }}>{section.intro}</p>
        <div style={{ marginTop: 20, display: "grid", gap: 10 }}>{section.items.map((item) => <div key={item.name} style={{ border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 16, padding: "12px 16px" }}><div style={{ fontSize: 18, fontWeight: 700 }}>{item.name}</div><div style={{ fontSize: 15, color: "#334155", marginTop: 4, lineHeight: 1.55 }}>{item.detail}</div></div>)}</div>
      </GuidePage>; })}
    </div>
  </CertificateShell>;
}
