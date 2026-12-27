import QRCode from "qrcode";
import appLogo from "@/assets/ssc-master-ai-logo.svg";
import { BRAND_PATHS } from "@/components/community/BrandIcon";

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** Draws the SSC Master AI TikTok profile share card (1080×1600 PNG) with a QR that encodes the real profile link. */
export async function createTikTokShareCard(profileUrl: string, username: string): Promise<Blob> {
  const W = 1080, H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0a63e8"); bg.addColorStop(0.45, "#06204f"); bg.addColorStop(1, "#010409");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 7; i += 1) {
    ctx.strokeStyle = i % 2 ? "#35a8ff" : "#000000";
    ctx.lineWidth = 70;
    ctx.beginPath();
    ctx.arc(W * 1.1, -H * 0.1, 500 + i * 130, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  const cardX = 90, cardY = 420, cardW = 900, cardH = 1060;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#ffffff"; roundedRect(ctx, cardX, cardY, cardW, cardH, 56); ctx.fill();
  ctx.restore();

  const logo = await loadImage(appLogo);
  const cx = W / 2, cy = cardY, radius = 150;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(logo, cx - radius * 1.25, cy - radius * 1.25, radius * 2.5, radius * 2.5);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#111111"; ctx.font = "700 66px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("SSC Master Ai", cx, cardY + 250);
  ctx.fillStyle = "#8a8a8a"; ctx.font = "400 44px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`@${username}`, cx, cardY + 320);

  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, profileUrl, { width: 600, margin: 1, errorCorrectionLevel: "H", color: { dark: "#000000", light: "#ffffff" } });
  ctx.drawImage(qr, cx - 300, cardY + 370, 600, 600);

  // Centre TikTok mark on the QR, like TikTok's own profile codes.
  ctx.fillStyle = "#ffffff"; roundedRect(ctx, cx - 60, cardY + 610, 120, 120, 28); ctx.fill();
  const mark = new Path2D(BRAND_PATHS.tiktok);
  const drawMark = (dx: number, dy: number, color: string, size: number, x: number, y: number) => {
    ctx.save(); ctx.translate(x + dx, y + dy); ctx.scale(size / 24, size / 24); ctx.fillStyle = color; ctx.fill(mark); ctx.restore();
  };
  drawMark(-3, -3, "#25F4EE", 80, cx - 40, cardY + 630);
  drawMark(3, 3, "#FE2C55", 80, cx - 40, cardY + 630);
  drawMark(0, 0, "#000000", 80, cx - 40, cardY + 630);

  drawMark(0, 0, "#000000", 40, cx - 110, cardY + 990);
  ctx.textAlign = "left"; ctx.fillStyle = "#000000"; ctx.font = "700 44px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("TikTok", cx - 58, cardY + 1026);

  return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("export_failed")), "image/png"));
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Phones (and the Android app) get the share sheet so the image can be saved to Gallery; desktops download. */
export async function deliverImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "SSC Master AI TikTok" }); return "shared"; }
    catch (error) { if ((error as DOMException).name === "AbortError") return "cancelled"; }
  }
  downloadBlob(blob, filename);
  return "downloaded";
}

/** Copies text with the Clipboard API, falling back to a hidden textarea where it is unavailable. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall back below */ }
  const area = document.createElement("textarea");
  area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
  document.body.appendChild(area); area.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  area.remove();
  return ok;
}
