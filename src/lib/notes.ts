export type Note = {
  id: string;
  title: string;
  content: string;
  source?: string; // e.g. "Chapter 3 · MCQ" or "AI Explain"
  createdAt: number;
};

const KEY = "ssc-notes";

export const listNotes = (): Note[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

export const saveNote = (n: Omit<Note, "id" | "createdAt">): Note => {
  const note: Note = { ...n, id: crypto.randomUUID(), createdAt: Date.now() };
  const all = [note, ...listNotes()];
  localStorage.setItem(KEY, JSON.stringify(all));
  return note;
};

export const deleteNote = (id: string) => {
  localStorage.setItem(KEY, JSON.stringify(listNotes().filter((n) => n.id !== id)));
};

export const downloadNote = (n: Note) => {
  const body = `# ${n.title}\n\n${n.source ? `উৎস: ${n.source}\n` : ""}তারিখ: ${new Date(
    n.createdAt,
  ).toLocaleString("bn-BD")}\n\n${n.content}`;
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${n.title.replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 40) || "note"}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
