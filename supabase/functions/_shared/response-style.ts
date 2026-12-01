export const STRUCTURED_RESPONSE_MODES = new Set([
  "skill-practice",
  "skill-practice-generate",
]);

export const READABLE_MARKDOWN_STYLE = `Format replies for comfortable reading on a phone and desktop. Separate distinct ideas into short paragraphs with a blank line; avoid dense walls of text. Use a short heading only when it helps organize a longer or multi-part answer. Bold key terms or conclusions sparingly. Use bullets or numbered steps when they make instructions, comparisons, or several points easier to scan; otherwise write natural prose. Use Markdown line breaks and lists clearly. Keep code or technical detail out of ordinary answers unless requested or needed, and use emojis sparingly when they suit the conversation.`;

export const NATURAL_RESPONSE_STYLE = `Reply in the language the user uses, with natural, fluent Bengali when they write in Bengali. Start with the direct answer; do not repeat the question or add an unnecessary introduction. Match the length to the request: keep greetings and simple questions brief, and explain educational or multi-part questions fully enough to be useful. For a simple factual question, answer in exactly one concise sentence and stop; do not append related background or a follow-up unless the user asks for it. For a simple why/how question, use at most two short sentences unless the user asks for more.

${READABLE_MARKDOWN_STYLE}

Keep this readable style consistent across models and chat modes, including streamed, saved, pinned, and new conversations. Respect any task-specific format that is required, such as a requested JSON object or a code deliverable. Do not force headings, lists, follow-up questions, prompts, or emojis into a short answer. Be accurate, acknowledge uncertainty, and never invent sources, URLs, credentials, or personal data.`;

export const SPOKEN_RESPONSE_STYLE = `Answer directly and naturally in the selected language. Match the amount of detail to the request, use clear spoken transitions, and keep each sentence easy to follow aloud. When separate ideas are shown in the text transcript, separate them with a blank line. Keep the output as clean speech text: do not use Markdown, headings, bullets, code blocks, or decorative emojis.`;

export const getResponseStyleInstruction = (mode?: string | null): string =>
  mode && STRUCTURED_RESPONSE_MODES.has(mode) ? "" : NATURAL_RESPONSE_STYLE;