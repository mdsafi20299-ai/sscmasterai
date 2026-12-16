import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, Coins, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => typeof value === "string" && value ? value : "—";
const date = (value: unknown) => typeof value === "string" ? new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

const AdminUserDetailsPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [details, setDetails] = useState<RecordValue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [scopeClass, setScopeClass] = useState("");
  const [scopeType, setScopeType] = useState<"school" | "madrasa">("school");
  const [scopeReason, setScopeReason] = useState("");

  useEffect(() => {
    let active = true;
    if (!userId) {
      setError("ব্যবহারকারী পাওয়া যায়নি।");
      setLoading(false);
      return;
    }
    void supabase.rpc("admin_get_user_details", { _user_id: userId }).then(({ data, error: resultError }) => {
      if (!active) return;
      if (resultError || !isRecord(data)) {
        setError("এই প্রোফাইলের তথ্য আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
        setDetails(null);
      } else {
        setError("");
        setDetails(data);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [userId, refreshKey]);

  const performAction = async (action: "send_password_reset" | "suspend" | "restore") => {
    if (!userId) return;
    if ((action === "suspend" || action === "restore") && !actionReason.trim()) {
      setError("অ্যাকাউন্ট পরিবর্তনের কারণ লিখো।");
      return;
    }
    const prompt = action === "send_password_reset"
      ? "এই ব্যবহারকারীকে নিরাপদ password reset link পাঠাবে?"
      : action === "suspend"
        ? "এই অ্যাকাউন্ট সাময়িকভাবে বন্ধ করবে?"
        : "এই অ্যাকাউন্ট আবার চালু করবে?";
    if (!window.confirm(prompt)) return;
    setActionBusy(true);
    const { data, error: actionError } = await supabase.functions.invoke<unknown>("admin-user-action", {
      body: { action, userId, reason: actionReason.trim() || undefined },
    });
    if (actionError || !isRecord(data) || data.success !== true) {
      setError("Admin action সম্পন্ন হয়নি। অনুমতি ও তথ্য যাচাই করো।");
      setActionBusy(false);
      return;
    }
    setError("");
    setActionReason("");
    toast({ title: action === "send_password_reset" ? "Reset link পাঠানো হয়েছে" : action === "suspend" ? "অ্যাকাউন্ট বন্ধ করা হয়েছে" : "অ্যাকাউন্ট চালু করা হয়েছে" });
    setRefreshKey((value) => value + 1);
    setActionBusy(false);
  };

  const changeStudentScope = async () => {
    const nextClass = Number(scopeClass);
    if (!userId || !Number.isInteger(nextClass) || nextClass < 1 || nextClass > 10 || scopeReason.trim().length < 5) {
      setError("Class ১–১০, School/Madrasa ও অন্তত ৫ অক্ষরের কারণ দাও।");
      return;
    }
    if (!window.confirm(`এই শিক্ষার্থীর Class ${nextClass} · ${scopeType === "madrasa" ? "Madrasa" : "School"} করবে?`)) return;
    setActionBusy(true);
    const { error: scopeError } = await supabase.rpc("admin_set_student_scope", { _user_id: userId, _student_class: nextClass, _education_type: scopeType, _reason: scopeReason.trim() });
    setActionBusy(false);
    if (scopeError) {
      setError("Class পরিবর্তন হয়নি। Super Admin অনুমতি ও তথ্য যাচাই করো।");
      return;
    }
    setError("");
    setScopeReason("");
    toast({ title: "Class পরিবর্তন সংরক্ষিত", description: "পরিবর্তনটি Admin audit history-তে আছে।" });
    setRefreshKey((value) => value + 1);
  };

  const profile = details && isRecord(details.profile) ? details.profile : {};
  const roles = Array.isArray(details?.roles) ? details.roles.filter((role): role is string => typeof role === "string") : [];
  const coinTransactions = Array.isArray(details?.recent_coin_transactions) ? details.recent_coin_transactions.filter(isRecord) : [];
  const trials = Array.isArray(details?.recent_premium_trials) ? details.recent_premium_trials.filter(isRecord) : [];

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin/users")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground"><ArrowLeft className="h-4 w-4" /> Users</Button>
        <h1 className="text-lg font-black text-primary-foreground">ব্যবহারকারীর তথ্য</h1>
        <p className="mt-1 break-all text-[10px] text-primary-foreground/75">{text(details?.email)}</p>
      </header>
      <main className="space-y-4 px-4 pb-8 pt-4">
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">তথ্য আনা হচ্ছে…</p>}
        {!loading && error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
        {!loading && details && (
          <>
            <section className="space-y-3 border-y border-border py-4" aria-label="Personal information">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><UserRound className="h-4 w-4 text-primary" /> ব্যক্তিগত তথ্য</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <p className="text-muted-foreground">নাম<span className="mt-0.5 block break-words font-semibold text-foreground">{text(profile.full_name)}</span></p>
                <p className="text-muted-foreground">SSC Batch<span className="mt-0.5 block font-semibold text-foreground">{text(profile.ssc_batch)}</span></p>
                <p className="text-muted-foreground">Phone<span className="mt-0.5 block break-all font-semibold text-foreground">{text(profile.phone)}</span></p>
                <p className="text-muted-foreground">Email<span className="mt-0.5 block break-all font-semibold text-foreground">{text(details.email)}</span></p>
                <p className="text-muted-foreground">Email verified<span className="mt-0.5 block font-semibold text-foreground">{details.email_confirmed === true ? "হ্যাঁ" : "না"}</span></p>
                <p className="text-muted-foreground">Account<span className="mt-0.5 block font-semibold text-foreground">{details.is_suspended === true ? "সাময়িক বন্ধ" : "চালু"}</span></p>
              </div>
            </section>

            <section className="space-y-3 border-b border-border pb-4" aria-label="Account and access">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> অ্যাকাউন্ট ও নিরাপত্তা</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <p className="flex items-start gap-2 text-muted-foreground"><Mail className="mt-0.5 h-3.5 w-3.5" />Email status<span className="font-semibold text-foreground">{details.email_confirmed === true ? "Verified" : "Unverified"}</span></p>
                <p className="flex items-start gap-2 text-muted-foreground"><CalendarDays className="mt-0.5 h-3.5 w-3.5" />Joined<span className="font-semibold text-foreground">{date(details.created_at)}</span></p>
                <p className="flex items-start gap-2 text-muted-foreground"><Clock3 className="mt-0.5 h-3.5 w-3.5" />Last login<span className="font-semibold text-foreground">{date(details.last_sign_in_at)}</span></p>
                <p className="flex items-start gap-2 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5" />Password<span className="font-semibold text-foreground">Protected</span></p>
              </div>
              <p className="break-all font-mono text-[10px] text-muted-foreground">User ID: {text(details.user_id)}</p>
              <p className="text-xs text-muted-foreground">Admin পুরোনো password দেখতে পারে না। এই পৃষ্ঠায় কোনো password বা hash দেখানো হয় না।</p>
              <p className="text-xs text-muted-foreground">Roles: {roles.length ? roles.join(", ") : "user"}</p>
            </section>

            <section className="space-y-3 border-b border-border pb-4" aria-label="Account support actions">
              <h2 className="text-sm font-bold text-foreground">Account সহায়তা</h2>
              <Textarea value={actionReason} onChange={(event) => setActionReason(event.target.value)} maxLength={200} rows={2} placeholder="Suspend/restore-এর কারণ" aria-label="Admin action reason" />
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" disabled={actionBusy} onClick={() => void performAction("send_password_reset")} className="h-auto min-h-9 rounded-md px-2 py-2 text-[10px]">Password reset link</Button>
                {details.is_suspended === true
                  ? <Button type="button" variant="default" disabled={actionBusy || !actionReason.trim()} onClick={() => void performAction("restore")} className="h-auto min-h-9 rounded-md px-2 py-2 text-[10px]">অ্যাকাউন্ট চালু</Button>
                  : <Button type="button" variant="destructive" disabled={actionBusy || !actionReason.trim()} onClick={() => void performAction("suspend")} className="h-auto min-h-9 rounded-md px-2 py-2 text-[10px]">অ্যাকাউন্ট বন্ধ</Button>}
              </div>
              <p className="text-[10px] leading-relaxed text-muted-foreground">Reset link ব্যবহারকারীর email-এ যায়। Admin পুরোনো password দেখতে বা পরিবর্তে নতুন password জানতে পারে না।</p>
            </section>

            <section className="space-y-3 border-b border-border pb-4" aria-label="Student class change">
              <h2 className="text-sm font-bold text-foreground">Class ও School/Madrasa</h2>
              <p className="text-xs text-muted-foreground">বর্তমান: Class {typeof profile.student_class === "number" ? profile.student_class : "—"} · {profile.education_type === "madrasa" ? "Madrasa" : profile.education_type === "school" ? "School" : "—"}</p>
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="নতুন Class" value={scopeClass} onChange={(event) => setScopeClass(event.target.value)} className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground">
                  <option value="">Class বেছে নাও</option>
                  {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>Class {value}</option>)}
                </select>
                <select aria-label="School বা Madrasa" value={scopeType} onChange={(event) => setScopeType(event.target.value === "madrasa" ? "madrasa" : "school")} className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground">
                  <option value="school">School</option>
                  <option value="madrasa">Madrasa</option>
                </select>
              </div>
              <Textarea value={scopeReason} onChange={(event) => setScopeReason(event.target.value)} maxLength={300} rows={2} placeholder="পরিবর্তনের কারণ ও যাচাইয়ের নোট" aria-label="Class পরিবর্তনের কারণ" />
              <Button type="button" variant="outline" disabled={actionBusy || !scopeClass || scopeReason.trim().length < 5} onClick={() => void changeStudentScope()} className="w-full text-xs">Class পরিবর্তন সংরক্ষণ</Button>
              <p className="text-[10px] leading-relaxed text-muted-foreground">শিক্ষার্থী নিজে প্রথমবারের পর Class বদলাতে পারে না; এই পরিবর্তন audit history-তে থাকে।</p>
            </section>

            <section className="space-y-2 border-b border-border pb-4" aria-label="Coins and Premium trials">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><Coins className="h-4 w-4 text-primary" /> Coins ও Premium</h2>
              <p className="text-xs text-muted-foreground">Coin balance <span className="font-bold text-foreground">{typeof details.coin_balance === "number" ? details.coin_balance.toLocaleString("bn-BD") : "—"}</span></p>
              <p className="text-xs text-muted-foreground">Premium <span className="font-bold text-foreground">{details.premium === true ? "চালু" : "বন্ধ"}</span></p>
              {coinTransactions.map((transaction, index) => (
                <div key={`${String(transaction.created_at)}-${index}`} className="flex items-center justify-between gap-3 border-t border-border pt-2 text-xs">
                  <span className="min-w-0 truncate text-muted-foreground">{text(transaction.reason)}</span>
                  <span className="shrink-0 font-semibold text-foreground">{typeof transaction.amount === "number" ? (transaction.type === "credit_purchase" ? -Math.abs(transaction.amount) : transaction.amount).toLocaleString("bn-BD") : "—"}</span>
                </div>
              ))}
              {trials.map((trial, index) => (
                <p key={`${String(trial.started_at)}-${index}`} className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                  {typeof trial.coins_spent === "number" ? trial.coins_spent.toLocaleString("bn-BD") : "—"} Coins · {typeof trial.duration_minutes === "number" ? trial.duration_minutes : "—"} মিনিট · {date(trial.expires_at)} পর্যন্ত
                </p>
              ))}
            </section>
            <Button type="button" variant="outline" onClick={() => navigate("/admin/audit")} className="w-full rounded-lg">Admin Audit History</Button>
          </>
        )}
      </main>
    </AdminLayout>
  );
};

export default AdminUserDetailsPage;