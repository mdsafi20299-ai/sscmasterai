import { supabase } from "@/integrations/supabase/client";
import type { CertificateType } from "@/data/certificateSubjects";

export type ExamQuestion = { question: string; options: string[] };
export type StartedExam = { attemptId: string; startedAt: string; expiresAt: string; questions: ExamQuestion[] };
export type ExamResult = {
  attemptId: string; onTime: boolean; correct: number; total: number; grade: string; passed: boolean;
  startedAt: string; submittedAt: string; review: Array<{ correctAnswer: number; picked: number | null }>;
};
export type StudentCertificate = {
  id: string; certificate_code: string; user_id: string; certificate_type: CertificateType; subject: string; full_name: string;
  age: string | null; student_class: string | null; ssc_batch: string | null; student_roll: string | null;
  registration_no: string | null; school: string | null; district: string | null; extra_info: string | null;
  marks: number; total_marks: number; grade: string; exam_date: string; status: "valid" | "revoked"; issued_at: string;
};
export type CertificateForm = {
  fullName: string; age: string; studentClass: string; sscBatch: string; studentRoll: string;
  registrationNo: string; school: string; district: string; extraInfo: string;
};

const MESSAGES: Record<string, string> = {
  daily_limit: "আজকের পরীক্ষা শুরুর সীমা শেষ। ২৪ ঘণ্টা পরে আবার চেষ্টা করো।",
  education_scope_required: "প্রথমে Profile-এ নিজের Class ও School/Madrasa নির্বাচন করো।",
  subject_not_in_curriculum: "এই বই বা বিষয়টি তোমার নির্বাচিত Class ও শিক্ষাব্যবস্থার সঙ্গে মেলে না।",
  textbook_content_unavailable: "এই বইয়ের যাচাইকৃত অধ্যায়ের কনটেন্ট এখনো পরীক্ষার জন্য প্রস্তুত নয়। অন্য বই বেছে নাও বা পরে চেষ্টা করো।",
  certificate_book_lookup_failed: "বই যাচাই করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করো।",
  certificate_book_sections_lookup_failed: "বইয়ের অধ্যায় আনা যায়নি। আবার চেষ্টা করো।",
  generation_incomplete: "এবার ৪০টি সঠিক প্রশ্ন তৈরি হয়নি। আবার শুরু করো।",
  rate_limited: "এখন অনেক অনুরোধ আসছে। কিছুক্ষণ পরে আবার চেষ্টা করো।",
  ai_credits_required: "প্রশ্ন তৈরির AI সুবিধা এখন বন্ধ আছে। পরে আবার চেষ্টা করো।",
  ai_unavailable: "প্রশ্ন তৈরি করা যায়নি। আবার চেষ্টা করো।",
  already_submitted: "এই পরীক্ষা আগেই জমা হয়েছে।",
  not_passed: "পাস করা পরীক্ষা ছাড়া সার্টিফিকেট তৈরি করা যায় না।",
  login_required: "আগে Sign in করো।",
};

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("certificate-exam", { body });
  if (error) {
    let code = "server_error";
    try { code = (await (error as { context?: Response }).context?.json())?.error ?? code; } catch { /* keep default */ }
    throw new Error(MESSAGES[code] ?? "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করো।");
  }
  return data as T;
}

export const startCertificateExam = (certificateType: CertificateType, subject: string) =>
  call<StartedExam>({ action: "start", certificateType, subject });
export const submitCertificateExam = (attemptId: string, answers: Array<number | null>) =>
  call<ExamResult>({ action: "submit", attemptId, answers });
export const issueCertificate = (attemptId: string, form: CertificateForm) =>
  call<{ certificate: StudentCertificate }>({ action: "issue", attemptId, ...form }).then((r) => r.certificate);

export async function fetchMyCertificates(): Promise<StudentCertificate[]> {
  const { data, error } = await supabase.from("student_certificates").select("*").order("issued_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as StudentCertificate[];
}

export async function fetchMyCertificate(code: string): Promise<StudentCertificate | null> {
  const { data, error } = await supabase.from("student_certificates").select("*").eq("certificate_code", code).maybeSingle();
  if (error) throw error;
  return data as StudentCertificate | null;
}

export type VerifiedCertificate = Pick<StudentCertificate, "certificate_code" | "full_name" | "certificate_type" | "subject" | "grade" | "marks" | "total_marks" | "exam_date" | "issued_at" | "status">;
export async function verifyCertificate(code: string): Promise<VerifiedCertificate | null> {
  const { data, error } = await supabase.rpc("verify_certificate", { _code: code });
  if (error) throw error;
  return ((data ?? []) as VerifiedCertificate[])[0] ?? null;
}

export const certificateVerifyUrl = (code: string) => `${window.location.origin}/verify-certificate?code=${encodeURIComponent(code)}`;
