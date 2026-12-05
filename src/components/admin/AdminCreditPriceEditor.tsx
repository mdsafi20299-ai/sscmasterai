import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { withCoinPrices, type CreditPackage } from "@/lib/creditPackages";

/** Super Admin editor for the coin price of every credit package; the server re-checks the role. */
const AdminCreditPriceEditor = () => {
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("credit_coin_package_prices").select("credits,coins");
    if (error) toast.error("Credit package-এর দাম আনা যায়নি");
    const next = withCoinPrices(data);
    setPackages(next);
    setDrafts(Object.fromEntries(next.map((item) => [item.credits, String(item.coins)])));
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const save = async (credits: number) => {
    const coins = Number(drafts[credits]);
    if (!Number.isInteger(coins) || coins < 1 || coins > 100000) { toast.error("১ থেকে ১,০০,০০০ এর মধ্যে পূর্ণ সংখ্যা দাও"); return; }
    setSaving(credits);
    const { error } = await supabase.rpc("admin_set_credit_coin_price", { _credits: credits, _coins: coins });
    setSaving(null);
    if (error) { toast.error("দাম সংরক্ষণ হয়নি"); return; }
    toast.success(`${credits} Credits · ${coins} Coins সংরক্ষিত`);
    await load();
  };

  return (
    <section aria-label="Credit package coin prices" className="space-y-3 border-y border-border py-4">
      <div>
        <h2 className="text-sm font-bold text-foreground">Credit package-এর Coin দাম</h2>
        <p className="text-xs text-muted-foreground">টাকার দাম (৳20/25/30/35) নির্দিষ্ট; এখানে শুধু Coin দাম বদলানো যায়।</p>
      </div>
      {loading ? <Loader2 className="h-4 w-4 animate-spin text-primary" aria-label="লোড হচ্ছে" /> : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((item) => (
            <div key={item.credits} className="flex items-center gap-2 rounded-lg border border-border bg-card p-2">
              <span className="w-20 shrink-0 text-xs font-bold text-foreground">{item.credits} Credits</span>
              <Input type="number" min={1} max={100000} inputMode="numeric" value={drafts[item.credits] ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [item.credits]: event.target.value }))} aria-label={`${item.credits} credits coin price`} className="h-9 min-w-0" />
              <Button type="button" size="icon" variant="outline" aria-label={`${item.credits} credits দাম সংরক্ষণ করো`} disabled={saving !== null || drafts[item.credits] === String(item.coins)} onClick={() => void save(item.credits)} className="h-9 w-9 shrink-0">
                {saving === item.credits ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default AdminCreditPriceEditor;
