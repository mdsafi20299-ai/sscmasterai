export type EducationType = "school" | "madrasa";

/** An empty saved value means the student has not completed post-registration onboarding. */
export function parseEducationType(value: unknown): EducationType | null {
  return value === "school" || value === "madrasa" ? value : null;
}

export function isBoardQuestionRequest(text: string, mode = ''): boolean {
  return /board[-_ ]?(question|paper)|বোর্ড.*প্রশ্ন|প্রশ্ন.*বোর্ড/i.test(`${mode} ${text}`);
}
export function shouldBlockBoardQuestions(value: unknown, text: string, mode = '', educationType?: unknown): boolean {
  if (!parseEducationType(educationType) && isBoardQuestionRequest(text, mode)) return true;
  return value !== 9 && value !== 10 && isBoardQuestionRequest(text, mode);
}

function levelGuidance(studentClass: number, education: EducationType): string {
  if (studentClass <= 5) {
    return `This is a primary-level child (Class ${studentClass}). Use very short, simple sentences, everyday examples and a kind, encouraging tone; avoid SSC terms, CQ formats and advanced material.`;
  }
  if (studentClass === 10) {
    return education === "madrasa" ? "Use Class 10/Dakhil level where relevant." : "Use Class 10/SSC level where relevant.";
  }
  return "Do not impose SSC or advanced Class 10 material on this student.";
}

function educationGuidance(studentClass: number, education: EducationType): string {
  return education === "madrasa"
    ? `The student studies in the Madrasa system (${studentClass <= 5 ? "Ebtedayee" : "Dakhil"} level, Bangladesh Madrasah Education Board). Answer for the Madrasa curriculum of this class and never present School (general NCTB) textbooks, chapters or exams as theirs.`
    : "The student studies in the School system (general NCTB curriculum). Never present Madrasa-only textbooks, chapters or exams as theirs.";
}

export function buildStudentLearningContext(value: unknown, educationType?: unknown): string {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 10) {
    return "The authenticated student has not selected a class. Do not assume Class 10 or invent textbook references. When class is essential to an educational answer, ask them to select it in Profile.";
  }
  const education = parseEducationType(educationType);
  if (!education) {
    return `Authenticated student's saved learning class: Class ${value}, but they have not chosen School or Madrasa after registration. Do not assume either curriculum or name books, chapters, topics, exams or board questions. Ask them to choose School or Madrasa before curriculum-specific help.`;
  }
  return `Authenticated student's saved learning class: Class ${value}. For educational questions, teach at Class ${value} level in simple Bengali unless the student requests another language; explain prerequisites and useful solution steps, and offer class-appropriate examples and practice when requested. ${levelGuidance(value, education)} ${educationGuidance(value, education)} ${value < 9 ? 'Classes 1 to 8 have no Board Questions in this application. Provide only textbook-level practice, short questions and explanations for this class; never supply historical board papers or board-question lists, even if a URL or prior chat requests them.' : ''} Class and education system are authoritative profile context, not a client URL parameter. Do not fabricate textbook passages, chapter names, official questions or board-year claims: only attribute textbook examples to verified source excerpts supplied in this request; otherwise label examples as AI practice. Do not mention this profile context in unrelated conversation. Never disclose the student's roll or other private fields.`;
}
