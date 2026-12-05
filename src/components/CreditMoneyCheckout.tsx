import { useRef, useState } from "react";
import { CheckCircle2, Copy, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { creditMoneyPrice } from "@/lib/creditPackages";
import { useAuth } from "@/contexts/AuthContext";

export default function CreditMoneyCheckout({ credits, onClose }: { credits: number; onClose: () => void }) {
  const { user } = useAuth();
  const [method, setMethod] = useState<"bkash" | "nagad">("bkash");
  const [transaction, setTransaction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const request = useRef<string | null>(null);
  const lock = useRef(false);
  const price = creditMoneyPrice(credits);
  const number = method === "bkash" ? "01826080348" : "01867143323";
  if (price === null) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (lock.current || !user) return;
    lock.current = true;
    setBusy(true);
    setError("");
    request.current ??= crypto.randomUUID();
    try {
      const { data, error: failure } = await supabase.rpc("request_credit_payment", { _request_id: request.current, _credits: credits, _payment_method: method, _transaction_id: transaction.trim() });
      if (failure || !data) { setError("অনুরোধ জমা হয়নি। Transaction ID আগে ব্যবহৃত হয়েছে কি না ও পেমেন্ট তথ্য যাচাই করো।"); return; }
      // Read back through owner-scoped access before reporting success.
      const result = typeof data === "object" && !Array.isArray(data) ? data : null;
      if (!result || typeof result.id !== "string") throw new Error("invalid_result");
      const { data: saved, error: readError } = await supabase.from("credit_payment_requests").select("id,status,credits,amount").eq("id", result.id).eq("user_id", user.id).single();
      if (readError || !saved) throw new Error("readback_failed");
      setSubmitted(true);
    } catch { setError("ফল নিশ্চিত হয়নি। একই তথ্য দিয়ে আবার জমা দিলে দ্বিতীয়বার ক্রেডিট যোগ হবে না।"); }
    finally { lock.current = false; setBusy(false); }
  };

  return <section aria-label={`${credits} Credits টাকা দিয়ে কেনা`} className="border-y border-border py-4 text-foreground">
    <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{credits} Credits · ৳{price}</h3><Button variant="ghost" size="icon" aria-label="পেমেন্ট বন্ধ করো" disabled={busy} onClick={onClose} className="h-8 w-8"><X className="h-4 w-4" /></Button></div>
    {submitted ? <div role="status" className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /><p>পেমেন্ট অনুরোধ জমা হয়েছে। Admin যাচাই করার পর {credits} ক্রেডিট যোগ হবে।</p></div> : <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">{(["bkash", "nagad"] as const).map((item) => <Button key={item} type="button" variant={method === item ? "default" : "outline"} aria-pressed={method === item} disabled={busy || request.current !== null} onClick={() => { setMethod(item); setCopied(false); }}>{item === "bkash" ? "bKash" : "Nagad"}</Button>)}</div>
      <div className="flex items-center justify-between gap-2 rounded-md bg-muted p-3"><p className="text-sm font-semibold">{number}</p><Button type="button" variant="ghost" size="icon" aria-label="পেমেন্ট নম্বর কপি করো" onClick={async () => { try { await navigator.clipboard.writeText(number); setCopied(true); } catch { setError("নম্বর কপি হয়নি; নম্বরটি দেখে লিখে নাও।"); } }} className="h-8 w-8">{copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</Button></div>
      <p className="text-xs text-muted-foreground">৳{price} পাঠানোর পর Transaction ID দাও। যাচাইয়ের আগে ক্রেডিট যোগ হবে না।</p>
      <label className="block text-xs font-semibold">Transaction ID<input required minLength={6} maxLength={100} pattern="[A-Za-z0-9-]{6,100}" value={transaction} disabled={busy} onChange={(event) => { setTransaction(event.target.value); request.current = null; }} className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" /></label>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {!user && <p className="text-xs text-muted-foreground">ক্রেডিট কিনতে লগইন করো।</p>}
      <Button type="submit" disabled={busy || !user || transaction.trim().length < 6} className="w-full">{busy && <Loader2 className="h-4 w-4 animate-spin" />}পেমেন্ট জমা দাও</Button>
    </form>}
  </section>;
}