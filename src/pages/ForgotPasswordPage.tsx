import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || !email.trim()) return;
    setLoading(true);
    setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch {
      setError("পাসওয়ার্ড রিসেটের লিংক পাঠানো যায়নি। ইমেইল ঠিক আছে কি না দেখে আবার চেষ্টা করো।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <header className="gradient-hero px-5 pb-12 pt-8 text-primary-foreground">
        <Button type="button" variant="ghost" size="icon" aria-label="Login-এ ফিরো" onClick={() => navigate("/")} className="mb-4 h-9 w-9 rounded-lg bg-primary-foreground/15">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-foreground/15">
          <Mail className="h-5 w-5" />
        </div>
        <h1 className="mt-3 text-xl font-black">পাসওয়ার্ড রিসেট</h1>
        <p className="mt-1 text-xs text-primary-foreground/80">তোমার অ্যাকাউন্টের ইমেইল দাও</p>
      </header>

      <section className="-mt-6 flex-1 rounded-t-2xl bg-background px-5 pt-5">
        {sent ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            <p className="text-sm font-bold text-foreground">ইমেইল দেখো</p>
            <p className="text-xs leading-relaxed text-muted-foreground">যদি এই ঠিকানায় অ্যাকাউন্ট থাকে, পাসওয়ার্ড পরিবর্তনের নির্দেশনা পাঠানো হয়েছে।</p>
            <Button type="button" onClick={() => navigate("/")} className="w-full rounded-lg">Login-এ ফিরো</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            <label htmlFor="reset-email" className="block text-xs font-semibold text-foreground">ইমেইল ঠিকানা</label>
            <Input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full rounded-lg">
              <Send className="h-4 w-4" />{loading ? "পাঠানো হচ্ছে…" : "রিসেট লিংক পাঠাও"}
            </Button>
          </form>
        )}
      </section>
    </main>
  );
};

export default ForgotPasswordPage;