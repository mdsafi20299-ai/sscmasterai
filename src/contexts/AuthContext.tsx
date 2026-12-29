import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import EducationTypeDialog from "@/components/EducationTypeDialog";
import { needsEducationTypeSelection, type EducationType } from "@/lib/studentClass";
import { toast } from "sonner";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isGuest: boolean;
  setIsGuest: (v: boolean) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isGuest: false,
  setIsGuest: () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem("ssc_guest") === "true");
  const [educationPrompt, setEducationPrompt] = useState<{ userId: string; studentClass: number } | null>(null);
  const [savingEducationType, setSavingEducationType] = useState(false);

  useEffect(() => {
    let active = true;
    // Embedded previews can occasionally leave the auth request pending. Never keep the whole app blank.
    const timeout = window.setTimeout(() => {
      if (active) setLoading(false);
    }, 8000);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      window.clearTimeout(timeout);
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    void supabase.auth.getSession()
      .then(({ data: { session: currentSession } }) => {
        window.clearTimeout(timeout);
        if (!active) return;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setEducationPrompt(null);
    if (!user?.id) return () => { active = false; };
    void Promise.resolve(supabase.from("profiles").select("student_class,education_type").eq("user_id", user.id).maybeSingle()).then(({ data, error }) => {
      if (!active || error || !data) return;
      const studentClass = needsEducationTypeSelection(data);
      if (studentClass) setEducationPrompt({ userId: user.id, studentClass });
    }).catch(() => {
      // Profile enrichment must not prevent the main application from rendering.
    });
    return () => { active = false; };
  }, [user?.id]);

  const chooseEducationType = async (educationType: EducationType) => {
    const pending = educationPrompt;
    if (!pending || pending.userId !== user?.id || savingEducationType) return;
    setSavingEducationType(true);
    const { data, error } = await supabase.from("profiles")
      .update({ education_type: educationType })
      .eq("user_id", pending.userId)
      .is("education_type", null)
      .select("education_type")
      .maybeSingle();
    setSavingEducationType(false);
    if (error) {
      toast.error("পছন্দটি সংরক্ষণ হয়নি। আবার চেষ্টা করো।");
      return;
    }
    if (data?.education_type === educationType) {
      setEducationPrompt(null);
      window.dispatchEvent(new Event("ssc-student-profile"));
      toast.success(`${educationType === "madrasa" ? "Madrasa" : "School"} পাঠ্যক্রম সংরক্ষিত হয়েছে`);
      return;
    }
    const { data: current } = await supabase.from("profiles").select("student_class,education_type").eq("user_id", pending.userId).maybeSingle();
    if (current && !needsEducationTypeSelection(current)) setEducationPrompt(null);
    else toast.error("পছন্দটি সংরক্ষণ হয়নি। আবার চেষ্টা করো।");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setIsGuest(false);
    localStorage.removeItem("ssc_guest");
  };

  const handleSetGuest = (v: boolean) => {
    setIsGuest(v);
    if (v) localStorage.setItem("ssc_guest", "true");
    else localStorage.removeItem("ssc_guest");
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isGuest, setIsGuest: handleSetGuest, signOut }}>
      {children}
      <EducationTypeDialog
        open={Boolean(educationPrompt)}
        studentClass={educationPrompt?.studentClass ?? null}
        selected={null}
        busy={savingEducationType}
        onSelect={(value) => void chooseEducationType(value)}
        onOpenChange={() => {}}
      />
    </AuthContext.Provider>
  );
};
