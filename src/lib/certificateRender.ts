import QRCode from "qrcode";
import jsPDF from "jspdf";
import templateAsset from "@/assets/certificate/certificate-template.png.asset.json";
import { certificateVerifyUrl, type StudentCertificate } from "@/lib/certificateApi";

// Positions are measured on the owner's 1536×1024 template; the original artwork is kept and only
// the student details, result line, completion dates and a live verification QR are drawn on top.
export const CERTIFICATE_SIZE = { width: 1536, height: 1024 } as const;
const NAVY = "#0b2a6b";
const FONT = "'Hind Siliguri', 'Noto Sans Bengali', 'Segoe UI', system-ui, sans-serif";

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error("template_load_failed"));
  img.src = src;
});

function fitText(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, maxWidth: number, size: number, weight = "600", align: CanvasTextAlign = "left") {
  let font = size;
  ctx.textAlign = align;
  do { ctx.font = `${weight} ${font}px ${FONT}`; font -= 1; } while (ctx.measureText(value).width > maxWidth && font > 10);
  ctx.fillText(value, x, y);
}

const formatDate = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export async function renderCertificateCanvas(cert: StudentCertificate): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) await document.fonts.ready;
  const [template, qr] = await Promise.all([
    loadImage(templateAsset.url),
    QRCode.toDataURL(certificateVerifyUrl(cert.certificate_code), { margin: 1, width: 220, color: { dark: "#0b2a6b", light: "#ffffff" } }).then(loadImage),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = CERTIFICATE_SIZE.width;
  canvas.height = CERTIFICATE_SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");
  ctx.drawImage(template, 0, 0, canvas.width, canvas.height);

  // Replace the "Student Name" placeholder with the real name and the verified result line.
  ctx.fillStyle = "#f7fafd";
  ctx.fillRect(490, 326, 560, 96);
  ctx.fillStyle = NAVY;
  fitText(ctx, cert.full_name, 768, 380, 540, 58, "700", "center");
  ctx.fillStyle = "#1d4ed8";
  fitText(ctx, `${cert.subject} · Grade ${cert.grade} (${cert.marks}/${cert.total_marks}) · ID ${cert.certificate_code}`, 768, 412, 560, 19, "700", "center");

  ctx.fillStyle = NAVY;
  const left: Array<[string | null, number]> = [[cert.full_name, 490], [cert.age, 534], [cert.student_class, 578], [cert.student_roll, 622]];
  left.forEach(([value, y]) => value && fitText(ctx, value, 456, y - 8, 280, 20));
  const right: Array<[string | null, number, number, number]> = [
    [cert.school, 970, 490, 278], [cert.ssc_batch, 970, 534, 278], [cert.district, 970, 578, 278], [formatDate(cert.exam_date), 1028, 622, 220],
  ];
  right.forEach(([value, x, y, w]) => value && fitText(ctx, value, x, y - 8, w, 20));

  ctx.fillStyle = "#ffffff";
  fitText(ctx, formatDate(cert.issued_at), 306, 914, 140, 18, "600");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(1276, 880, 80, 80);
  ctx.drawImage(qr, 1279, 883, 74, 74);
  return canvas;
}

export const certificateFileName = (cert: StudentCertificate, ext: "png" | "pdf") => `SSC-Master-AI-Certificate-${cert.certificate_code}.${ext}`;

export const canvasToBlob = (canvas: HTMLCanvasElement, type = "image/png") =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("export_failed"))), type, 0.95));

export function canvasToPdfBlob(canvas: HTMLCanvasElement): Blob {
  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [CERTIFICATE_SIZE.width, CERTIFICATE_SIZE.height], hotfixes: ["px_scaling"] });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, CERTIFICATE_SIZE.width, CERTIFICATE_SIZE.height);
  return pdf.output("blob");
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export const certificateSummaryText = (cert: StudentCertificate) => [
  "SSC Master AI Certificate",
  `Name: ${cert.full_name}`,
  `Type: ${cert.certificate_type === "education" ? "Educational Certificate" : "Skill Certificate"}`,
  `Subject/Skill: ${cert.subject}`,
  `Marks: ${cert.marks}/${cert.total_marks} · Grade: ${cert.grade}`,
  `Exam date: ${formatDate(cert.exam_date)}`,
  `Certificate ID: ${cert.certificate_code}`,
  `Verify: ${certificateVerifyUrl(cert.certificate_code)}`,
  "Issued by SSC Master AI (learning platform certificate, not a government qualification).",
].join("\n");
