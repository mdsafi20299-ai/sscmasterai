import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Copy, Download, FileDown, Loader2, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import CertificateShell from "@/components/certificates/CertificateShell";
import { Button } from "@/components/ui/button";
import { fetchMyCertificate, certificateVerifyUrl, verifyCertificate } from "@/lib/certificateApi";
import { canExportCertificate } from "@/lib/certificateExportAccess";
import { canvasToBlob, canvasToPdfBlob, certificateFileName, certificateSummaryText, downloadBlob, renderCertificateCanvas } from "@/lib/certificateRender";

export default function CertificateViewPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const cert = useQuery({ queryKey: ["my-certificate", code], queryFn: () => fetchMyCertificate(code), enabled: !!code });
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [preview, setPreview] = useState("");
  const [renderError, setRenderError] = useState(false);
  const [exportChecking, setExportChecking] = useState(false);

  useEffect(() => {
    if (!cert.data) return;
    let active = true;
    renderCertificateCanvas(cert.data)
      .then((c) => { if (active) { setCanvas(c); setPreview(c.toDataURL("image/jpeg", 0.9)); } })
      .catch(() => { if (active) setRenderError(true); });
    return () => { active = false; };
  }, [cert.data]);

  const data = cert.data;
  const verifyExportPermission = async () => {
    if (!data || exportChecking) return false;
    setExportChecking(true);
    try {
      const current = await verifyCertificate(data.certificate_code);
      if (!canExportCertificate(current?.status)) {
        toast.error("এই সার্টিফিকেট বাতিল; Download ও Share বন্ধ।");
        await cert.refetch();
        return false;
      }
      return true;
    } catch {
      toast.error("সার্টিফিকেটের বর্তমান অবস্থা যাচাই করা যায়নি; Download বন্ধ রাখা হয়েছে।");
      return false;
    } finally {
      setExportChecking(false);
    }
  };
  const downloadPng = async () => {
    if (!data || !canvas || !await verifyExportPermission()) return;
    downloadBlob(await canvasToBlob(canvas), certificateFileName(data, "png"));
  };
  const downloadPdf = async () => {
    if (!data || !canvas || !await verifyExportPermission()) return;
    downloadBlob(canvasToPdfBlob(canvas), certificateFileName(data, "pdf"));
  };
  const share = async () => {
    if (!data || !canvas || !await verifyExportPermission()) return;
    const text = certificateSummaryText(data);
    try {
      const file = new File([await canvasToBlob(canvas)], certificateFileName(data, "png"), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "SSC Master AI Certificate", text }); return; }
      if (navigator.share) { await navigator.share({ title: "SSC Master AI Certificate", text, url: certificateVerifyUrl(data.certificate_code) }); return; }
      await navigator.clipboard.writeText(text);
      toast.success("এই ডিভাইসে Share নেই, তাই তথ্য কপি করা হয়েছে");
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Share করা যায়নি");
    }
  };

  return (
    <CertificateShell title="My Certificate" subtitle={code} back="/ranking">
      {cert.isLoading && <div role="status" className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      {cert.isError && <p role="alert" className="text-center text-sm text-destructive">সার্টিফিকেট আনা যায়নি।</p>}
      {!cert.isLoading && !data && !cert.isError && <p className="text-center text-sm text-muted-foreground">এই সার্টিফিকেটটি তোমার অ্যাকাউন্টে পাওয়া যায়নি।</p>}
      {data && (
        <div className="space-y-4">
          {data.status === "revoked" && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-center text-xs font-semibold text-destructive">এই সার্টিফিকেটটি Admin বাতিল করেছেন। Download ও certificate-file Share বন্ধ।</p>}
          {exportChecking && <p role="status" className="text-center text-xs text-muted-foreground">সার্টিফিকেটের বর্তমান অবস্থা যাচাই হচ্ছে…</p>}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            {preview ? <img src={preview} alt={`${data.full_name}-এর ${data.subject} সার্টিফিকেট`} className="block h-auto w-full" />
              : renderError ? <p className="p-8 text-center text-sm text-destructive">সার্টিফিকেট তৈরি করা যায়নি। পেজটি আবার খোলো।</p>
              : <div className="flex aspect-[3/2] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Button disabled={!canvas || data.status === "revoked" || exportChecking} onClick={() => void downloadPng()}><Download className="h-4 w-4" /> Download</Button>
            <Button variant="secondary" disabled={!canvas || data.status === "revoked" || exportChecking} onClick={() => void downloadPdf()}><FileDown className="h-4 w-4" /> PDF</Button>
            <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(certificateSummaryText(data)); toast.success("সার্টিফিকেটের তথ্য কপি হয়েছে"); }}><Copy className="h-4 w-4" /> Copy</Button>
            <Button variant="outline" disabled={!canvas || data.status === "revoked" || exportChecking} onClick={() => void share()}><Share2 className="h-4 w-4" /> Share</Button>
            <Button variant="outline" className="col-span-2 sm:col-span-1" onClick={() => navigate(`/verify-certificate?code=${encodeURIComponent(data.certificate_code)}`)}><ShieldCheck className="h-4 w-4" /> Verify</Button>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">SSC Master AI কর্তৃক প্রদত্ত শেখার সার্টিফিকেট; এটি সরকারি বা বোর্ড-স্বীকৃত সনদ নয়।</p>
        </div>
      )}
    </CertificateShell>
  );
}
