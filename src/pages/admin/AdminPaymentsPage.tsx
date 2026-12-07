import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Clock3, CreditCard, Image as ImageIcon, RefreshCw, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type PendingPayment = {
  id: string;
  email: string;
  full_name: string | null;
  plan_type: string;
  amount: number;
  payment_method: string | null;
  transaction_id: string | null;
  screenshot_url: string | null;
  created_at: string;
  creditPayment?: boolean;
};

const planLabels: Record<string, string> = {
  monthly: "১ মাস",
  three_month: "৩ মাস",
  "3_month": "৩ মাস",
  halfYearly: "৬ মাস",
  yearly: "১২ মাস",
  lifetime: "লাইফটাইম",
};

const AdminPaymentsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [screenshotLoadingId, setScreenshotLoadingId] = useState<string | null>(null);
  const [screenshotView, setScreenshotView] = useState<{ id: string; url: string } | null>(null);

  useEffect(() => {
    const url = screenshotView?.url;
    return () => {
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [screenshotView?.url]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    const [subscriptions, credits] = await Promise.all([supabase.rpc("admin_list_pending_subscriptions"), supabase.rpc("admin_list_credit_payments")]);
    const error = subscriptions.error || credits.error;
    if (error) {
      toast({ title: "অনুরোধের তালিকা আনা যায়নি", description: "Super Admin অনুমতি যাচাই করো।", variant: "destructive" });
      setPayments([]);
    } else {
      setPayments([...((subscriptions.data ?? []) as PendingPayment[]), ...((credits.data ?? []) as PendingPayment[]).map((payment) => ({ ...payment, creditPayment: true }))]);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { void loadPayments(); }, [loadPayments]);

  const review = async (payment: PendingPayment, decision: "approve" | "reject") => {
    const approved = decision === "approve";
    const prompt = payment.creditPayment ? (approved ? "Transaction ID ও টাকা বাইরে যাচাই করেছ? নিশ্চিত হলে কেনা ক্রেডিট একবার যোগ হবে।" : "এই ক্রেডিট পেমেন্ট প্রত্যাখ্যান করবে?") : approved
      ? "bKash/Nagad-এর বাইরের payment record-এ Transaction ID ও amount মিলিয়ে যাচাই করেছ? নিশ্চিত হলে Premium চালু হবে।"
      : "এই Premium অনুরোধটি প্রত্যাখ্যান করবে?";
    if (!window.confirm(prompt)) return;
    setBusyId(payment.id);
    const { error } = payment.creditPayment
      ? await supabase.rpc("admin_review_credit_payment", { _payment_id: payment.id, _decision: decision })
      : await supabase.rpc("admin_review_subscription", { _subscription_id: payment.id, _decision: decision });
    if (error) {
      toast({ title: "পরিবর্তন করা যায়নি", description: "অনুরোধটি আর Pending নাও থাকতে পারে।", variant: "destructive" });
    } else {
      toast({ title: approved ? payment.creditPayment ? "ক্রেডিট যোগ হয়েছে" : "Premium চালু হয়েছে" : "অনুরোধ প্রত্যাখ্যান হয়েছে" });
      await loadPayments();
    }
    setBusyId(null);
  };

  const viewScreenshot = async (payment: PendingPayment) => {
    if (!payment.screenshot_url) return;
    setScreenshotLoadingId(payment.id);
    try {
      const { data, error, response } = await supabase.functions.invoke<Blob>("admin-payment-screenshot", {
        body: { path: payment.screenshot_url },
      });
      if (error || !(data instanceof Blob)) {
        toast({ title: "স্ক্রিনশট খোলা যায়নি", description: "পেমেন্ট মালিককে খোলার অনুমতি দেওয়া হয়নি বা ফাইলটি পাওয়া যায়নি।", variant: "destructive" });
      } else {
        const contentType = response?.headers.get("X-Payment-Screenshot-Content-Type");
        if (!contentType?.startsWith("image/")) {
          toast({ title: "স্ক্রিনশট খোলা যায়নি", variant: "destructive" });
        } else {
          const image = new Blob([data], { type: contentType });
          setScreenshotView({ id: payment.id, url: URL.createObjectURL(image) });
        }
      }
    } catch {
      toast({ title: "স্ক্রিনশট খোলা যায়নি", variant: "destructive" });
    } finally {
      setScreenshotLoadingId(null);
    }
  };

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-7 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Button>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold text-primary-foreground/75">PAYMENT REVIEW</p>
            <h1 className="text-lg font-black text-primary-foreground">পেমেন্ট অনুরোধ</h1>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh payment requests" onClick={() => void loadPayments()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-primary-foreground/75">Transaction ID বাইরে যাচাই না করে Premium অনুমোদন কোরো না।</p>
      </header>

      <div className="space-y-3 px-4 pb-6 pt-4">
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">অনুরোধ আনা হচ্ছে…</p>}
        {!loading && payments.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">কোনো Pending Premium অনুরোধ নেই।</p>}
        {!loading && payments.map((payment) => (
          <article key={payment.id} className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="break-words text-sm font-bold text-foreground">{payment.full_name || payment.email}</h2>
                <p className="break-all text-[11px] text-muted-foreground">{payment.email}</p>
              </div>
              <span className="shrink-0 rounded-sm bg-accent/15 px-2 py-1 text-[9px] font-bold text-foreground">PENDING</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-[11px]">
              <p className="text-muted-foreground">Plan<span className="block font-semibold text-foreground">{planLabels[payment.plan_type] ?? payment.plan_type}</span></p>
              <p className="text-muted-foreground">Amount<span className="block font-semibold text-foreground">৳{payment.amount}</span></p>
              <p className="flex items-start gap-1.5 text-muted-foreground"><CreditCard className="mt-0.5 h-3 w-3 shrink-0" /><span>Payment<span className="block font-semibold text-foreground">{payment.payment_method ?? "—"}</span></span></p>
              <p className="flex items-start gap-1.5 text-muted-foreground"><Clock3 className="mt-0.5 h-3 w-3 shrink-0" /><span>জমা<span className="block font-semibold text-foreground">{new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(payment.created_at))}</span></span></p>
            </div>
            <div className="mt-3 rounded-md bg-muted/60 p-2.5">
              <p className="text-[9px] font-bold text-muted-foreground">TRANSACTION ID</p>
              <p className="mt-0.5 break-all font-mono text-xs font-semibold text-foreground">{payment.transaction_id || "—"}</p>
              {payment.screenshot_url ? (
                <Button type="button" variant="outline" size="sm" disabled={screenshotLoadingId === payment.id} onClick={() => void viewScreenshot(payment)} className="mt-2 h-8">
                  <ImageIcon className="h-4 w-4" />{screenshotLoadingId === payment.id ? "খোলা হচ্ছে…" : "স্ক্রিনশট দেখো"}
                </Button>
              ) : <p className="mt-1 text-[10px] text-muted-foreground">স্ক্রিনশট দেওয়া হয়নি</p>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button type="button" disabled={busyId === payment.id} onClick={() => void review(payment, "approve")} className="h-9 rounded-md text-xs">
                <Check className="h-4 w-4" /> যাচাই করে চালু
              </Button>
              <Button type="button" variant="destructive" disabled={busyId === payment.id} onClick={() => void review(payment, "reject")} className="h-9 rounded-md text-xs">
                <X className="h-4 w-4" /> প্রত্যাখ্যান
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Dialog open={screenshotView !== null} onOpenChange={(open) => { if (!open) setScreenshotView(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>পেমেন্ট স্ক্রিনশট</DialogTitle></DialogHeader>
          {screenshotView && <img src={screenshotView.url} alt="Admin-reviewed payment screenshot" className="max-h-[70vh] w-full rounded-md border border-border object-contain" />}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminPaymentsPage;