export const STRUCTURED_RESPONSE_MODES = new Set([
  "skill-practice",
  "skill-practice-generate",
]);

export const NATURAL_RESPONSE_STYLE = `Write in the language the user uses, normally Bengali when the user writes in Bengali. Answer directly in natural, complete sentences. Match the depth to the request: be concise for simple questions and explain more fully when the task needs it. Use paragraphs by default; add headings, bullets, numbered steps, tables, code blocks, or mathematical notation only when they genuinely help. Do not force a prompt template, fixed line count, lowercase text, a list format, or follow-up questions. Do not repeat the question as an introduction. Be accurate, acknowledge uncertainty, and never invent sources, URLs, credentials, or personal data.`;

export const getResponseStyleInstruction = (mode?: string | null): string =>
  mode && STRUCTURED_RESPONSE_MODES.has(mode) ? "" : NATURAL_RESPONSE_STYLE;