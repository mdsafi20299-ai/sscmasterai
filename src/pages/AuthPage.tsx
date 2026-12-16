import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail, Lock, Eye, EyeOff, User, Phone, GraduationCap, ChevronDown, Check, LoaderCircle,
} from "lucide-react";
import appLogo from "@/assets/app-logo.png";
import ParticleText from "@/components/ParticleText";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import StudentClassFields from "@/components/StudentClassFields";
import { parseStudentClass, parseStudentRoll, EDUCATION_TYPE_LABELS, type EducationType } from "@/lib/studentClass";
import EducationTypeDialog from "@/components/EducationTypeDialog";
import { oauthReturnPath } from "@/lib/oauth-return-path";

const BATCHES = ["2024", "2025", "2026", "2027", "2028", "2029", "2030", "2031"];

const inputClass =
  "w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30";

const BatchSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={inputClass + " flex items-center justify-between text-left"}
      >
        <span className={value ? "text-foreground" : "text-muted-foreground"}>
          {value ? `SSC Batch ${value}` : "SSC Batch"}
        </span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-border bg-card shadow-elevated max-h-44 overflow-y-auto">
          {BATCHES.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => { onChange(b); setOpen(false); }}
              className="w-full px-4 py-2.5 text-left text-sm text-foreground hover:bg-primary/10 flex items-center justify-between"
            >
              {b}
              {value === b && <Check className="w-4 h-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setIsGuest } = useAuth();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(() => location.pathname === "/admin" || location.pathname.startsWith("/admin/"));
  const [loading, setLoading] = useState(false);

  // Registration fields
  const [fullName, setFullName] = useState("");
  const [batch, setBatch] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [studentRoll, setStudentRoll] = useState("");
  const [educationType, setEducationType] = useState<EducationType | null>(null);
  const [educationDialogOpen, setEducationDialogOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const isAdminSignIn = location.pathname === "/admin" || location.pathname.startsWith("/admin/");

  const handleRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    void register(educationType);
  };

  const register = async (chosenEducation: EducationType | null) => {
    if (loading) return;
    const selectedClass = parseStudentClass(studentClass);
    const selectedRoll = parseStudentRoll(studentRoll);
    if (!selectedClass || !selectedRoll) {
      toast({ title: "Class ও Roll দাও", description: "ক্লাস ১–১০ নির্বাচন করো এবং সঠিক রোল নম্বর দাও।", variant: "destructive" });
      return;
    }
    if (!fullName.trim() || !batch || !phone.trim() || !email.trim() || !password) {
      toast({ title: "তথ্য দাও", description: "সব ঘর পূরণ করো", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "পাসওয়ার্ড মিলছে না", description: "Confirm Password আবার দেখো", variant: "destructive" });
      return;
    }
    if (!agreePrivacy || !agreeTerms) {
      toast({ title: "সম্মতি দাও", description: "Privacy ও Terms-এ টিক দাও", variant: "destructive" });
      return;
    }
    // Every new student chooses School or Madrasa before the account is created.
    if (!chosenEducation) {
      setEducationDialogOpen(true);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          // Keep an outside-assistant approval request through email confirmation.
          emailRedirectTo: location.pathname === "/.lovable/oauth/consent"
            ? new URL(oauthReturnPath(location.pathname + location.search), window.location.origin).href
            : window.location.origin,
          data: { full_name: fullName.trim(), ssc_batch: batch, phone: phone.trim(), student_class: selectedClass, student_roll: selectedRoll, education_type: chosenEducation },
        },
      });
      if (error) throw error;
      if (!data.session) {
        setIsLogin(true);
        toast({ title: "ইমেইল যাচাই করো", description: "নিবন্ধন সম্পন্ন করতে ইমেইলের confirmation link খোলো।" });
      } else {
        toast({ title: "স্বাগতম!", description: "অ্যাকাউন্ট তৈরি হয়েছে।" });
      }
    } catch (err) {
      toast({ title: "ত্রুটি", description: err instanceof Error ? err.message : "নিবন্ধন সম্পন্ন হয়নি। আবার চেষ্টা করো।", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !password || !email.trim()) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
    } catch {
      toast({ title: "Login হয়নি", description: "ইমেইল বা পাসওয়ার্ড ঠিক আছে কি না দেখে আবার চেষ্টা করো।", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleGuestMode = () => {
    setIsGuest(true);
  };

  const toggleView = (login: boolean) => {
    setIsLogin(login);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col">
      {/* Hero */}
      <div className="gradient-hero px-6 pt-12 pb-14 rounded-b-3xl text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <img src={appLogo} alt="SSC Master AI" className="w-16 h-16 rounded-2xl mx-auto mb-2 shadow-lg" />
          <ParticleText text="SSC Master AI" className="w-full h-14 mx-auto" />
          <p className="text-sm text-primary-foreground/70 mt-1">AI-Powered E-Test Paper</p>
        </motion.div>
      </div>

      <div className="px-5 -mt-8 pb-10 flex-1">
        {/* Registration / Login toggle (replaces Google sign-in) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-card rounded-full p-1.5 shadow-card flex items-center"
        >
          <button
            onClick={() => toggleView(false)}
            className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all active:scale-[0.98] ${
              !isLogin ? "gradient-primary text-primary-foreground shadow-elevated" : "text-muted-foreground"
            }`}
          >
            Registration
          </button>
          <button
            onClick={() => toggleView(true)}
            className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all active:scale-[0.98] ${
              isLogin ? "gradient-primary text-primary-foreground shadow-elevated" : "text-muted-foreground"
            }`}
          >
            Login
          </button>
        </motion.div>

        {!isLogin ? (
          /* ============ Registration card ============ */
          <motion.form
            key="registration"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleRegistration}
            className="mt-4 bg-card rounded-3xl p-4 shadow-card space-y-3"
          >
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className={inputClass}
              />
            </div>

            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className={inputClass}
              />
            </div>

            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className={inputClass}
              />
            </div>

            <BatchSelect value={batch} onChange={setBatch} />
            <StudentClassFields studentClass={studentClass} roll={studentRoll} onClassChange={setStudentClass} onRollChange={setStudentRoll} />
            {educationType && (
              <button type="button" onClick={() => setEducationDialogOpen(true)} className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-xs text-foreground">
                <span>Education System · <strong>{EDUCATION_TYPE_LABELS[educationType]}</strong></span>
                <span className="text-primary">বদলাও</span>
              </button>
            )}
            <EducationTypeDialog
              open={educationDialogOpen}
              studentClass={parseStudentClass(studentClass)}
              selected={educationType}
              busy={loading}
              onOpenChange={setEducationDialogOpen}
              onSelect={(value) => { setEducationType(value); setEducationDialogOpen(false); void register(value); }}
            />

            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className={inputClass + " pr-11"}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2">
                {showPassword ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
              </button>
            </div>

            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className={inputClass + " pr-11"}
              />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2">
                {showConfirm ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <button
                  type="button"
                  onClick={() => setAgreePrivacy(!agreePrivacy)}
                  className={`w-5 h-5 rounded-md flex items-center justify-center transition-all ${
                    agreePrivacy ? "gradient-primary shadow-elevated" : "border-2 border-border bg-background"
                  }`}
                >
                  {agreePrivacy && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
                </button>
                <span className="text-xs text-muted-foreground">
                  I agree to the <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary underline font-medium">Privacy Policy</Link>
                </span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <button
                  type="button"
                  onClick={() => setAgreeTerms(!agreeTerms)}
                  className={`w-5 h-5 rounded-md flex items-center justify-center transition-all ${
                    agreeTerms ? "gradient-primary shadow-elevated" : "border-2 border-border bg-background"
                  }`}
                >
                  {agreeTerms && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
                </button>
                <span className="text-xs text-muted-foreground">
                  I agree to the <Link to="/terms" target="_blank" rel="noopener noreferrer" className="text-primary underline font-medium">Terms &amp; Conditions</Link>
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className={`w-full py-3.5 rounded-xl font-semibold text-sm gradient-primary text-primary-foreground shadow-elevated disabled:opacity-100 transition-all active:scale-[0.98] ${loading ? "auth-aurora-loading" : ""}`}
            >
              {loading ? <><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />অপেক্ষা করো...</> : "Registration"}
            </button>

            <p className="text-center text-xs text-muted-foreground pt-1">
              Already have an account?{" "}
              <button type="button" onClick={() => toggleView(true)} className="text-primary font-semibold">
                Login
              </button>
            </p>
          </motion.form>
        ) : (
          /* ============ Login card ============ */
          <motion.form
            key="login"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleLogin}
            className="mt-4 bg-card rounded-3xl p-4 shadow-card space-y-3"
          >
            {isAdminSignIn && <p className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">Admin panel-এ ঢুকতে অনুমোদিত account দিয়ে Login করো। অনুমতি server-এ যাচাই হবে।</p>}
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className={inputClass}
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className={inputClass + " pr-11"}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2">
                {showPassword ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
              </button>
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="link" onClick={() => navigate("/forgot-password")} className="h-auto px-0 py-1 text-xs">
                পাসওয়ার্ড ভুলে গেছ?
              </Button>
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className={`w-full py-3.5 rounded-xl font-semibold text-sm gradient-primary text-primary-foreground shadow-elevated disabled:opacity-100 transition-all active:scale-[0.98] ${loading ? "auth-aurora-loading" : ""}`}
            >
              {loading ? <><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />অপেক্ষা করো...</> : "Login"}
            </button>

            <p className="text-center text-xs text-muted-foreground pt-1">
              Don't have an account?{" "}
              <button type="button" onClick={() => toggleView(false)} className="text-primary font-semibold">
                Registration
              </button>
            </p>
          </motion.form>
        )}

        {/* Guest mode */}
        <button
          onClick={handleGuestMode}
          className="mt-5 w-full text-center text-xs text-muted-foreground font-medium py-2"
        >
          👤 গেস্ট মোডে চালিয়ে যাও
        </button>
      </div>
    </div>
  );
};

export default AuthPage;
