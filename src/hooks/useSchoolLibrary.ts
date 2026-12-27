import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { effectiveEducationType, parseEducationType, parseStudentClass, type EducationType, type StudentClass } from "@/lib/studentClass";
import { schoolBookScope } from "@/lib/schoolAccess";
import type { Tables } from "@/integrations/supabase/types";

export type SchoolBook = Tables<"school_books">;
export type SchoolSection = Tables<"school_book_sections">;
export function useSchoolLibrary() {
  const { user } = useAuth();
  const [studentClass, setStudentClass] = useState<StudentClass | null>(null);
  const [educationType, setEducationType] = useState<EducationType>("school");
  const [educationTypeChosen, setEducationTypeChosen] = useState(false);
  const [books, setBooks] = useState<SchoolBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    window.addEventListener("ssc-student-profile", reload);
    return () => window.removeEventListener("ssc-student-profile", reload);
  }, [reload]);
  useEffect(() => {
    let active = true;
    setLoading(true); setBooks([]); setStudentClass(null); setEducationTypeChosen(false); setError("");
    if (!user) { setLoading(false); return; }
    void (async () => {
      try {
        const profile = await supabase.from("profiles").select("student_class,education_type").eq("user_id", user.id).single();
        if (profile.error) throw profile.error;
        const scope = schoolBookScope(profile.data);
        if (!active) return;
        setStudentClass(parseStudentClass(profile.data.student_class));
        const chosenEducation = parseEducationType(profile.data.education_type);
        setEducationType(chosenEducation ?? effectiveEducationType(profile.data.education_type));
        setEducationTypeChosen(Boolean(chosenEducation));
        if (!scope) return;
        const result = await supabase.from("school_books").select("*").eq("published", true).not("verified_at", "is", null).eq("edition", scope.edition).eq("medium", scope.medium).eq("education_type", scope.educationType).contains("classes", [scope.studentClass]).order("sort_order");
        if (result.error) throw result.error;
        if (active) setBooks(result.data);
      } catch { if (active) setError("বই আনা যায়নি। আবার চেষ্টা করো।"); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [user?.id, revision]);
  return { studentClass, educationType, educationTypeChosen, books, loading, error, reload };
}