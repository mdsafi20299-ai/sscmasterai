import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Coins, Loader2, RefreshCw, Search, Send, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminCreditPriceEditor from "@/components/admin/AdminCreditPriceEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { MAX_COIN_GRANT, parseCoinGrantAmount } from "@/lib/coinAmount";

type CoinAccount = Database["public"]["Functions"]["admin_list_coin_wallets"]["Returns"][number];

const AdminCoinsPage = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<CoinAccount[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(crypto.randomUUID());

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    const { data, error: resultError } = await supabase.rpc("admin_list_coin_wallets");
    if (resultError) {
      setError("কয়েন অ্যাকাউন্টের তালিকা আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
      setAccounts([]);
    } else {
      setError("");
      setAccounts(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadAccounts(); }, [loadAccounts]);

  const visibleAccounts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return accounts;
    return accounts.filter((account) => [account.full_name, account.email].some((value) => value?.toLocaleLowerCase().includes(term)));
  }, [accounts, search]);
  const selectedAccount = accounts.find((account) => account.user_id === selectedId) ?? null;

  const sendCoins = async () => {
    if (!selectedAccount) {
      toast.error("আগে একজন ব্যবহারকারী বেছে নাও");
      return;
    }
    const parsedAmount = parseCoinGrantAmount(amount);
    if (parsedAmount === null) {
      toast.error(`পরিমাণ ১ থেকে ${MAX_COIN_GRANT.toLocaleString("en-US")} Coins-এর মধ্যে দাও`);
      return;
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 1 || cleanReason.length > 200) {
      toast.error("কারণ ১–২০০ অক্ষরের মধ্যে লিখো");
      return;
    }
    setSending(true);
    const { data, error: sendError } = await supabase.rpc("admin_send_coins", {
      _target_user_id: selectedAccount.user_id,
      _amount: parsedAmount,
      _reason: cleanReason,
      _request_id: requestId.current,
    });
    if (sendError) {
      toast.error("Coins পাঠানো যায়নি; অনুমতি ও তথ্য যাচাই করো");
      setSending(false);
      return;
    }
    const result = data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, Json> : {};
    if (result.granted === true) {
      toast.success(`${parsedAmount.toLocaleString("bn-BD")} Coins পাঠানো হয়েছে; ব্যবহারকারী notification পাবেন`);
      requestId.current = crypto.randomUUID();
      setAmount("");
      setReason("");
      await loadAccounts();
    } else {
      toast.info("এই পাঠানোর অনুরোধটি আগেই সম্পন্ন হয়েছে");
    }
    setSending(false);
  };

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Button>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold text-primary-foreground/75">SUPER ADMIN</p>
            <h1 className="text-lg font-black text-primary-foreground">SSC Coin পাঠাও</h1>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh coin accounts" onClick={() => void loadAccounts()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-1 text-[11px] text-primary-foreground/75">পরিমাণ: ১–{MAX_COIN_GRANT.toLocaleString("en-US")} · পাঠানো হলে ব্যক্তিগত notification যাবে</p>
      </header>

      <main className="space-y-4 px-4 pb-6 pt-4">
        <AdminCreditPriceEditor />
        <section className="space-y-3 border-y border-border py-4" aria-label="Send coins">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground"><Send className="h-4 w-4 text-primary" /> Coins পাঠানোর তথ্য</div>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3">
            <Coins className="h-4 w-4 text-muted-foreground" />
            <Input type="number" min="1" max={MAX_COIN_GRANT} step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="পরিমাণ" aria-label="Coin পরিমাণ" className="border-0 px-0 shadow-none focus-visible:ring-0" />
          </label>
          <Textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={200} rows={2} placeholder="পাঠানোর কারণ" aria-label="Coin পাঠানোর কারণ" />
          <p className="text-right text-[10px] text-muted-foreground">{reason.length}/২০০</p>
          <Button type="button" onClick={sendCoins} disabled={sending || !selectedAccount || !amount || !reason.trim()} className="w-full gap-2">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? "পাঠানো হচ্ছে…" : selectedAccount ? `${selectedAccount.full_name || selectedAccount.email}-কে পাঠাও` : "প্রাপক বেছে নাও"}
          </Button>
        </section>

        <section className="space-y-3" aria-label="Select a user">
          <div className="flex items-center justify-between text-xs">
            <h2 className="font-bold text-foreground">প্রাপক বেছে নাও</h2>
            <span className="text-muted-foreground">{visibleAccounts.length} জন</span>
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম বা email খুঁজো" aria-label="নাম বা email খুঁজো" className="border-0 px-0 shadow-none focus-visible:ring-0" />
          </label>
          {loading && <p className="py-6 text-center text-sm text-muted-foreground">অ্যাকাউন্ট আনা হচ্ছে…</p>}
          {!loading && error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
          {!loading && !error && visibleAccounts.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">কোনো অ্যাকাউন্ট পাওয়া যায়নি।</p>}
          {!loading && !error && visibleAccounts.map((account) => {
            const selected = account.user_id === selectedId;
            return (
              <button key={account.user_id} type="button" onClick={() => setSelectedId(account.user_id)} className={`flex w-full items-center gap-3 border p-3 text-left ${selected ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><UserRound className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold text-foreground">{account.full_name || "নাম যোগ করা হয়নি"}</span>
                  <span className="block break-all text-xs text-muted-foreground">{account.email}</span>
                </span>
                <span className="shrink-0 text-right text-xs font-bold text-primary">{account.balance.toLocaleString("bn-BD")} 🪙</span>
              </button>
            );
          })}
        </section>
      </main>
    </AdminLayout>
  );
};

export default AdminCoinsPage;