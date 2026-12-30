import { useEffect, useRef, useState, type ReactNode } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";
import letterhead from "@/assets/certificate/guide-letterhead.png.asset.json";

export const PDF_PAGE_W = 800;
export const PDF_PAGE_H = 1200;
const FONT = "'Hind Siliguri', 'Noto Sans Bengali', system-ui, sans-serif";

/** SSC Master AI letterhead page with topic and page labels. */
export function BrandedPdfPage({ children, number, brandLabel = "SSC Master AI", topicName }: { children: ReactNode; number: number; brandLabel?: string; topicName?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / PDF_PAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={wrapRef} className="mx-auto w-full max-w-[800px] overflow-hidden rounded-xl border border-border shadow-card" style={{ height: PDF_PAGE_H * scale }}>
    <div data-guide-page style={{ width: PDF_PAGE_W, height: PDF_PAGE_H, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative", fontFamily: FONT, color: "#0b2a6b", backgroundImage: `url(${letterhead.url})`, backgroundSize: "100% 100%", backgroundColor: "#fff" }}>
      {topicName && <div data-pdf-topic style={{ position: "absolute", top: 86, left: 145, right: 110, height: 34, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", fontSize: 17, fontWeight: 800, color: "#0b3d91", lineHeight: "34px" }}>{topicName}</div>}
      <div style={{ position: "absolute", top: 165, left: 70, right: 70, bottom: 200, overflow: "hidden" }}>{children}</div>
      <div style={{ position: "absolute", bottom: 160, left: 0, right: 0, textAlign: "center", fontSize: 13, color: "#475569" }}>{brandLabel} · sscmasterai.lovable.app · Page {number}</div>
      <div data-pdf-page-number style={{ position: "absolute", bottom: 62, left: 255, width: 290, textAlign: "center", fontSize: 17, fontWeight: 800, color: "#0b3d91" }}>Page No: {number}</div>
    </div>
  </div>;
}

/** Turns every letterhead page inside the container into one PDF file. */
export async function buildBrandedPdf(container: HTMLElement | null): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const nodes = Array.from(container?.querySelectorAll<HTMLElement>("[data-guide-page]") ?? []);
  if (nodes.length === 0) throw new Error("no_pdf_pages");
  const pdf = new jsPDF({ unit: "px", format: [PDF_PAGE_W, PDF_PAGE_H], hotfixes: ["px_scaling"] });
  for (const [index, node] of nodes.entries()) {
    const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: "#ffffff", onclone: (_doc, el) => { el.style.transform = "none"; } });
    if (index > 0) pdf.addPage([PDF_PAGE_W, PDF_PAGE_H]);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PDF_PAGE_W, PDF_PAGE_H);
  }
  return pdf.output("blob");
}
