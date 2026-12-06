// Exam text (question wording, options, explanations) and the student name are
// rendered into an HTML node that html2canvas screenshots, so every value that
// did not come from this module must be escaped before it reaches innerHTML.
export const escapeHtml = (value: unknown) => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");
