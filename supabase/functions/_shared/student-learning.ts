export function isBoardQuestionRequest(text: string, mode = ''): boolean {
  return /board[-_ ]?(question|paper)|বোর্ড.*প্রশ্ন|প্রশ্ন.*বোর্ড/i.test(`${mode} ${text}`);
}
export function shouldBlockBoardQuestions(value: unknown, text: string, mode = ''): boolean {
  return value !== 9 && value !== 10 && isBoardQuestionRequest(text, mode);
}
export function buildStudentLearningContext(value: unknown): string {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 6 || value > 10) {
    return "The authenticated student has not selected a class. Do not assume Class 10 or invent textbook references. When class is essential to an educational answer, ask them to select it in Profile.";
  }
  return `Authenticated student's saved learning class: Class ${value}. For educational questions, teach at Class ${value} level in simple Bengali unless the student requests another language; explain prerequisites and useful solution steps, and offer class-appropriate examples and MCQ/CQ/short practice when requested. ${value === 10 ? "Use Class 10/SSC level where relevant." : "Do not impose SSC or advanced Class 10 material on this student."} ${value < 9 ? 'Classes 6, 7 and 8 have no Board Questions in this application. Provide only textbook-level practice, short questions and explanations for this class; never supply historical board papers or board-question lists, even if a URL or prior chat requests them.' : ''} Class is authoritative profile context, not a client URL parameter. Do not fabricate textbook passages, chapter names, official questions or board-year claims: only attribute textbook examples to verified source excerpts supplied in this request; otherwise label examples as AI practice. Do not mention this profile context in unrelated conversation. Never disclose the student's roll or other private fields.`;
}