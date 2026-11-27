import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

const hasRecoveryHash = () => {
  const fragment = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
  return new URLSearchParams(fragment).get("type") === "recovery";
};

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [recoveryReady, setRecoveryReady] = useState(hasRecoveryHash);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) setRecoveryReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || !recoveryReady) return;
    if (password !== confirmPassword) {
      setError("দুটি পাসওয়ার্ড মিলছে না।");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setUpdated(true);
    } catch {
      setError("লিংকটি মেয়াদোত্তীর্ণ হতে পারে। নতুন রিসেট লিংক চেয়ে আবার চেষ্টা করো।");
    } finally {
      setLoading(false);
    }
  };

  const returnToLogin = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <header className="gradient-hero px-5 pb-12 pt-8 text-primary-foreground">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-foreground/15">
          {updated ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
        </div>
        <h1 className="mt-3 text-xl font-black">নতুন পাসওয়ার্ড</h1>
        <p className="mt-1 text-xs text-primary-foreground/80">{updated ? "পাসওয়ার্ড পরিবর্তন হয়েছে" : "নিরাপদ পাসওয়ার্ড সেট করো"}</p>
      </header>

      <section className="-mt-6 flex-1 rounded-t-2xl bg-background px-5 pt-5">
        {updated ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            <p className="text-sm font-bold text-foreground">পাসওয়ার্ড আপডেট হয়েছে</p>
            <p className="text-xs leading-relaxed text-muted-foreground">নতুন পাসওয়ার্ড দিয়ে আবার Login করো।</p>
            <Button type="button" onClick={returnToLogin} className="w-full rounded-lg">Login-এ যাও</Button>
          </div>
        ) : !recoveryReady ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            <p className="text-sm font-bold text-foreground">রিসেট লিংকটি যাচাই করা যায়নি</p>
            <p className="text-xs leading-relaxed text-muted-foreground">ইমেইলের নতুন লিংক থেকে এই পৃষ্ঠা খোলো।</p>
            <Button type="button" variant="outline" onClick={() => navigate("/forgot-password")} className="w-full rounded-lg">নতুন লিংক চাও</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            <label htmlFor="new-password" className="block text-xs font-semibold text-foreground">নতুন পাসওয়ার্ড</label>
            <Input id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <label htmlFor="confirm-new-password" className="block text-xs font-semibold text-foreground">আবার লিখো</label>
            <Input id="confirm-new-password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full rounded-lg">{loading ? "আপডেট হচ্ছে…" : "পাসওয়ার্ড বদলাও"}</Button>
          </form>
        )}
      </section>
    </main>
  );
};

export default ResetPasswordPage;