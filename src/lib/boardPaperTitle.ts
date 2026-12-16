export type BoardPaperType = "mcq" | "cq" | "mixed";

const LABELS: Record<BoardPaperType, string> = {
  mcq: "MCQ",
  cq: "সৃজনশীল CQ",
  mixed: "MCQ + CQ",
};

/** Preserve the paper format in the existing searchable title field. */
export const formatBoardPaperTitle = (title: string, type: BoardPaperType) => `${LABELS[type]} · ${title.trim()}`;