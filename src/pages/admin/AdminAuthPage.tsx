import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, LogIn, Mail, ShieldCheck, UserPlus } from "lucide-react";
import appLogo from "@/assets/ssc-master-ai-logo.svg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { normalizeAdminEmail, validateAdminRegistration } from "@/lib/adminRegistrationRules";
import { MIN_SUPER_ADMIN_AGE } from "@/lib/adminVerificationRules";
import { supabase } from "@/integrations/supabase/client";

type BootstrapResponse = { success?: boolean };

const AdminAuthPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isRegister = location.pathname === "/admin/register";
  const [fullName, setFullName] = useState("");
  const [batch, setBatch] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [feedback, setFeedback] = useState("");

  const openAdminIfAuthorized = async () => {
    const { data, error } = await supabase.functions.invoke<BootstrapResponse>("admin-bootstrap");
    if (error || data?.success !== true) {
      await signOut();
      setPassword("");
      setConfirmPassword("");
      setFeedback("এই account-এর Super Admin অনুমতি নেই। অনুমোদিত ও ইমেইল-যাচাইকৃত account ব্যবহার করুন।");
      return;
    }
    window.location.replace("/admin");
  };

  const handleRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (user) {
      setFeedback("নতুন account নিবন্ধনের আগে বর্তমান account থেকে Log out করুন।");
      return;
    }

    const validationError = validateAdminRegistration({ name: fullName, batch, phone, age, email, password, confirmPassword });
    if (validationError) {
      const messages = {
        required: "সব ঘর পূরণ করুন।",
        email: "সঠিক ইমেইল ঠিকানা দিন।",
        phone: "সঠিক ফোন নম্বর দিন।",
        age: `বয়স ${MIN_SUPER_ADMIN_AGE}–120-এর মধ্যে লিখুন।`,
        password_mismatch: "দুটি password মিলছে না।",
      };
      setFeedback(messages[validationError]);
      return;
    }

    setBusy(true);
    setFeedback("");
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizeAdminEmail(email),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName.trim(), ssc_batch: batch.trim(), phone: phone.trim(), age: Number(age) },
        },
      });
      if (error) {
        setFeedback("নিবন্ধন সম্পন্ন হয়নি। ইমেইল ও তথ্য যাচাই করে আবার চেষ্টা করুন।");
        return;
      }

      if (data.session) {
        await openAdminIfAuthorized();
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setConfirmationSent(true);
      setFeedback("নিবন্ধন হয়েছে। ইমেইলের confirmation link খুলে তারপর Admin Login করুন।");
    } catch {
      setFeedback("নিবন্ধন সম্পন্ন হয়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) {
      setFeedback("ইমেইল ও password দিন।");
      return;
    }

    setBusy(true);
    setFeedback("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: normalizeAdminEmail(email), password });
      if (error) {
        setPassword("");
        setFeedback("Login হয়নি। ইমেইল যাচাই করা আছে কি না এবং account অনুমোদিত কি না দেখুন।");
        return;
      }
      await openAdminIfAuthorized();
    } catch {
      setFeedback("Login সম্পন্ন হয়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const handleCurrentAccount = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback("");
    try {
      await openAdminIfAuthorized();
    } catch {
      setFeedback("Admin permission যাচাই করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const togglePassword = () => setShowPassword((visible) => !visible);
  const toggleConfirmPassword = () => setShowConfirmPassword((visible) => !visible);

  return (
    <main className="admin-auth-screen dark min-h-screen bg-background px-4 py-8 text-foreground sm:py-12">
      <section className="mx-auto w-full max-w-md">
        <header className="admin-auth-brand mb-6 flex items-center gap-3">
          <img src={appLogo} alt="SSC Master AI" className="h-12 w-12 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">SSC MASTER AI</p>
            <h1 className="mt-1 text-xl font-bold">{isRegister ? "NEW ADMIN REGISTRATION" : "ADMIN LOGIN"}</h1>
          </div>
        </header>

        <div className="mb-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Admin account options">
          <Button type="button" variant={!isRegister ? "default" : "outline"} onClick={() => { setFeedback(""); setPassword(""); setConfirmPassword(""); navigate("/admin/login"); }}>
            <LogIn aria-hidden="true" /> Login
          </Button>
          <Button type="button" variant={isRegister ? "default" : "outline"} onClick={() => { setFeedback(""); setConfirmationSent(false); setPassword(""); setConfirmPassword(""); navigate("/admin/register"); }}>
            <UserPlus aria-hidden="true" /> Registration
          </Button>
        </div>

        <section className="admin-auth-card space-y-5 rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Super Admin অনুমতি server-এ যাচাই হয়। Registration-এর পর ইমেইল নিশ্চিত করতে হবে; অনুমোদিত ইমেইল ছাড়া Admin access দেওয়া হবে না।
            </p>
          </div>

          <details open={isRegister} className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">
              প্রথম Super Admin নিরাপদে সেট আপ
            </summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
              <li>অ্যাপের মালিক আগে অনুমোদিত ইমেইলটি private server list-এ যোগ করবেন; এই ফর্মে তালিকা দেখা বা বদলানো যায় না।</li>
              <li>ঠিক সেই ইমেইল দিয়ে নিবন্ধন করে নাম, ব্যাচ, ফোন ও বয়স দিন।</li>
              <li>ইমেইলের confirmation link খুলে Admin Login করুন।</li>
              <li>সার্ভার অনুমতি মিললে Super Admin access স্বয়ংক্রিয়ভাবে চালু হবে।</li>
            </ol>
          </details>

          {user ? (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm leading-relaxed">এই browser-এ একটি account চালু আছে। নতুন account চালু করার আগে সেটি থেকে বেরিয়ে নিন।</p>
              {!isRegister && (
                <Button type="button" onClick={() => void handleCurrentAccount()} disabled={busy} className="w-full">
                  {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                  বর্তমান account দিয়ে Admin যাচাই
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => void signOut()} className="w-full">
                Log out
              </Button>
            </div>
          ) : isRegister && confirmationSent ? (
            <div className="space-y-4 border-t border-border pt-4">
              <p role="status" className="text-sm leading-relaxed text-primary">{feedback}</p>
              <Button type="button" onClick={() => { setConfirmationSent(false); setFeedback(""); navigate("/admin/login"); }} className="w-full">
                Admin Login-এ যাও <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          ) : isRegister ? (
            <form onSubmit={handleRegistration} className="space-y-4 border-t border-border pt-4">
              <div className="space-y-2">
                <Label htmlFor="admin-name">Name</Label>
                <Input id="admin-name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={80} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="admin-batch">Batch</Label>
                  <Input id="admin-batch" inputMode="numeric" autoComplete="off" value={batch} onChange={(event) => setBatch(event.target.value)} required maxLength={4} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin-age">বয়স (১৮+)</Label>
                  <Input id="admin-age" type="number" inputMode="numeric" min={MIN_SUPER_ADMIN_AGE} max={120} step={1} value={age} onChange={(event) => setAge(event.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-phone">Phone</Label>
                <Input id="admin-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={24} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-register-email">Email</Label>
                <Input id="admin-register-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-register-password">Password</Label>
                <div className="flex gap-2">
                  <Input id="admin-register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="min-w-0" />
                  <Button type="button" variant="outline" size="icon" aria-label={showPassword ? "Password লুকান" : "Password দেখান"} onClick={togglePassword}>
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-confirm-password">Confirm Password</Label>
                <div className="flex gap-2">
                  <Input id="admin-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required className="min-w-0" />
                  <Button type="button" variant="outline" size="icon" aria-label={showConfirmPassword ? "Confirmation password লুকান" : "Confirmation password দেখান"} onClick={toggleConfirmPassword}>
                    {showConfirmPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
              </div>
              <Button type="submit" disabled={busy} aria-busy={busy} className="w-full">
                {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
                {busy ? "অপেক্ষা করুন…" : "Register"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 border-t border-border pt-4">
              <div className="space-y-2">
                <Label htmlFor="admin-login-email">Email</Label>
                <Input id="admin-login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-login-password">Password</Label>
                <div className="flex gap-2">
                  <Input id="admin-login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="min-w-0" />
                  <Button type="button" variant="outline" size="icon" aria-label={showPassword ? "Password লুকান" : "Password দেখান"} onClick={togglePassword}>
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
              </div>
              <Button type="button" variant="link" onClick={() => navigate("/forgot-password")} className="h-auto px-0 py-1 text-xs">
                পাসওয়ার্ড ভুলে গেছেন?
              </Button>
              <Button type="submit" disabled={busy} aria-busy={busy} className="w-full">
                {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
                {busy ? "যাচাই হচ্ছে…" : "LOGIN"}
              </Button>
            </form>
          )}

          {feedback && !confirmationSent && <p role="alert" className="border-t border-border pt-3 text-sm leading-relaxed text-destructive">{feedback}</p>}
        </section>
      </section>
    </main>
  );
};

export default AdminAuthPage;