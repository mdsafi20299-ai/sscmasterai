export type ParsedAssistantResponse = {
  content: string;
  followUps: string[];
};

const followUpMarker = "[[SSC_FOLLOW_UPS]]";

export const parseAssistantStream = (raw: string): ParsedAssistantResponse => {
  const markerIndex = raw.indexOf(followUpMarker);
  if (markerIndex >= 0) {
    const content = raw.slice(0, markerIndex).trim();
    const followUps = raw.slice(markerIndex + followUpMarker.length)
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 3);
    return { content, followUps };
  }

  let visibleLength = raw.length;
  for (let length = Math.min(followUpMarker.length - 1, raw.length); length > 0; length -= 1) {
    if (followUpMarker.startsWith(raw.slice(-length))) {
      visibleLength = raw.length - length;
      break;
    }
  }
  return { content: raw.slice(0, visibleLength).trim(), followUps: [] };
};