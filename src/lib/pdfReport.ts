import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { ExamRecord } from "./examHistory";
import { escapeHtml } from "./htmlEscape";

// Build a styled HTML node off-screen, render via html2canvas (preserves Bangla),
// then paginate into a jsPDF document. Works perfectly with all Bangla fonts.
export async function generateExamReportPDF(record: ExamRecord, studentName = "SSC শিক্ষার্থী") {
  const date = new Date(record.takenAt).toLocaleString("bn-BD");
  const grade =
    record.percent >= 80 ? "A+ (অসাধারণ 🎉)" :
    record.percent >= 70 ? "A (চমৎকার 👏)" :
    record.percent >= 60 ? "A- (ভালো)" :
    record.percent >= 50 ? "B (চলনসই)" :
    record.percent >= 40 ? "C (আরও চেষ্টা করো)" : "F (পুনরায় চর্চা দরকার)";

  const container = document.createElement("div");
  container.style.cssText = `
    position: fixed; left: -9999px; top: 0;
    width: 800px; padding: 40px;
    background: #fff; color: #0f172a;
    font-family: 'Hind Siliguri', 'Noto Sans Bengali', system-ui, sans-serif;
  `;
  container.innerHTML = `
    <div style="border-bottom:3px solid #6366f1;padding-bottom:16px;margin-bottom:24px;">
      <h1 style="margin:0;font-size:28px;color:#6366f1;">📘 SSC Master AI</h1>
      <p style="margin:4px 0 0;font-size:14px;color:#64748b;">পরীক্ষার রিপোর্ট কার্ড</p>
    </div>

    <table style="width:100%;font-size:14px;margin-bottom:20px;">
      <tr><td style="padding:6px 0;color:#64748b;">শিক্ষার্থী:</td><td style="font-weight:bold;">${escapeHtml(studentName)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">বিষয়:</td><td style="font-weight:bold;">${escapeHtml(record.subject)}</td></tr>
      ${record.chapter ? `<tr><td style="padding:6px 0;color:#64748b;">অধ্যায়:</td><td>${escapeHtml(record.chapter)}</td></tr>` : ""}
      <tr><td style="padding:6px 0;color:#64748b;">তারিখ:</td><td>${date}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">সময় নেওয়া:</td><td>${Math.floor(record.durationSec / 60)} মিনিট ${record.durationSec % 60} সেকেন্ড</td></tr>
    </table>

    <div style="display:flex;gap:12px;margin-bottom:24px;">
      <div style="flex:1;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;padding:20px;border-radius:14px;text-align:center;">
        <div style="font-size:32px;font-weight:bold;">${record.correct}/${record.total}</div>
        <div style="font-size:12px;opacity:.9;">মোট স্কোর</div>
      </div>
      <div style="flex:1;background:#f1f5f9;padding:20px;border-radius:14px;text-align:center;">
        <div style="font-size:32px;font-weight:bold;color:#6366f1;">${record.percent}%</div>
        <div style="font-size:12px;color:#64748b;">নির্ভুলতা</div>
      </div>
      <div style="flex:1;background:#fef3c7;padding:20px;border-radius:14px;text-align:center;">
        <div style="font-size:18px;font-weight:bold;color:#b45309;">${grade}</div>
        <div style="font-size:12px;color:#92400e;margin-top:4px;">গ্রেড</div>
      </div>
    </div>

    <div style="display:flex;gap:8px;margin-bottom:24px;">
      <div style="flex:1;background:#dcfce7;padding:12px;border-radius:10px;text-align:center;">
        <div style="font-size:20px;font-weight:bold;color:#15803d;">${record.correct}</div>
        <div style="font-size:11px;color:#166534;">সঠিক ✓</div>
      </div>
      <div style="flex:1;background:#fee2e2;padding:12px;border-radius:10px;text-align:center;">
        <div style="font-size:20px;font-weight:bold;color:#b91c1c;">${record.wrong}</div>
        <div style="font-size:11px;color:#991b1b;">ভুল ✗</div>
      </div>
      <div style="flex:1;background:#f1f5f9;padding:12px;border-radius:10px;text-align:center;">
        <div style="font-size:20px;font-weight:bold;color:#475569;">${record.skipped}</div>
        <div style="font-size:11px;color:#64748b;">ছেড়েছ</div>
      </div>
    </div>

    <h2 style="font-size:18px;color:#0f172a;margin:24px 0 12px;border-left:4px solid #6366f1;padding-left:10px;">📝 প্রশ্ন বিশ্লেষণ</h2>
    ${record.questions.map((q, i) => {
      const correct = q.userIndex === q.correctIndex;
      const labels = ["ক", "খ", "গ", "ঘ"];
      return `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:10px;page-break-inside:avoid;">
          <div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;">
            <span style="background:${correct ? "#dcfce7" : "#fee2e2"};color:${correct ? "#15803d" : "#b91c1c"};font-weight:bold;padding:2px 8px;border-radius:6px;font-size:12px;">${i + 1}</span>
            <p style="margin:0;font-size:13px;font-weight:600;flex:1;">${escapeHtml(q.question)}</p>
          </div>
          ${q.options.map((opt, oi) => {
            const isCorrect = oi === q.correctIndex;
            const isUser = oi === q.userIndex;
            const bg = isCorrect ? "#dcfce7" : isUser ? "#fee2e2" : "transparent";
            const color = isCorrect ? "#15803d" : isUser ? "#b91c1c" : "#475569";
            return `<div style="background:${bg};color:${color};padding:4px 8px;border-radius:6px;font-size:12px;margin:2px 0;">
              <strong>${labels[oi]})</strong> ${escapeHtml(opt)} ${isCorrect ? " ✓" : isUser && !isCorrect ? " ✗" : ""}
            </div>`;
          }).join("")}
          <div style="background:#eff6ff;color:#1e40af;padding:8px;border-radius:6px;font-size:11px;margin-top:8px;">
            <strong>💡 ব্যাখ্যা:</strong> ${escapeHtml(q.explanation)}
          </div>
        </div>
      `;
    }).join("")}

    <div style="text-align:center;margin-top:30px;padding-top:16px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:11px;">
      ST Infinity AI — SSC Master • ${new Date().toLocaleDateString("bn-BD")}
    </div>
  `;
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/jpeg", 0.92);

    const pdf = new jsPDF("p", "mm", "a4");
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    let heightLeft = imgH;
    let position = 0;
    pdf.addImage(imgData, "JPEG", 0, position, imgW, imgH);
    heightLeft -= pageH;
    while (heightLeft > 0) {
      position = heightLeft - imgH;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, imgW, imgH);
      heightLeft -= pageH;
    }
    pdf.save(`SSC-Result-${record.subject}-${new Date(record.takenAt).toLocaleDateString("en-GB").replace(/\//g, "-")}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}
