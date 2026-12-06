// Pure certificate exam rules shared by the server function and tests.
export const CERTIFICATE_QUESTION_COUNT = 40;
export const CERTIFICATE_DURATION_MINUTES = 30;
export const CERTIFICATE_PASS_MARK = 15;
/** Late submissions within this window after expiry are still accepted (network delay). */
export const CERTIFICATE_SUBMIT_GRACE_SECONDS = 120;
export const CERTIFICATE_DAILY_START_LIMIT = 5;

const GRADE_BANDS: Array<{ min: number; grade: string }> = [
  { min: 38, grade: "A+" },
  { min: 35, grade: "A" },
  { min: 32, grade: "A-" },
  { min: 29, grade: "B+" },
  { min: 26, grade: "B" },
  { min: 23, grade: "B-" },
  { min: 20, grade: "C+" },
  { min: 17, grade: "C" },
  { min: 15, grade: "D" },
];

export function certificateGrade(marks: number): string {
  const safe = Math.max(0, Math.min(CERTIFICATE_QUESTION_COUNT, Math.floor(marks)));
  return GRADE_BANDS.find((band) => safe >= band.min)?.grade ?? "Fail";
}

export function certificatePassed(marks: number): boolean {
  return marks >= CERTIFICATE_PASS_MARK;
}

export type CertificateQuestion = { question: string; options: string[]; answer: number };

/** Count correct answers; anything that is not a valid option index scores 0. */
export function scoreCertificateAnswers(questions: CertificateQuestion[], answers: unknown): number {
  if (!Array.isArray(answers)) return 0;
  return questions.reduce((total, question, index) => {
    const picked = answers[index];
    return total + (Number.isInteger(picked) && picked === question.answer ? 1 : 0);
  }, 0);
}

/** True when a submission arrives within the exam window plus grace. */
export function isCertificateSubmissionOnTime(expiresAt: string | Date, now: Date = new Date()): boolean {
  const expiry = new Date(expiresAt).getTime();
  return now.getTime() <= expiry + CERTIFICATE_SUBMIT_GRACE_SECONDS * 1000;
}

/** Keep only well-formed, de-duplicated questions with exactly four options. */
export function sanitizeCertificateQuestions(raw: unknown): CertificateQuestion[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CertificateQuestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { question, options, answer } = item as Record<string, unknown>;
    if (typeof question !== "string" || !question.trim()) continue;
    if (!Array.isArray(options) || options.length !== 4 || options.some((o) => typeof o !== "string" || !o.trim())) continue;
    if (new Set((options as string[]).map((o) => o.trim().toLowerCase())).size !== 4) continue;
    if (!Number.isInteger(answer) || (answer as number) < 0 || (answer as number) > 3) continue;
    const key = question.trim().toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ question: question.trim(), options: (options as string[]).map((o) => o.trim()), answer: answer as number });
  }
  return out;
}
