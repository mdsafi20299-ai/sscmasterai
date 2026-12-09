import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bot, Loader2, RefreshCw, Save, ToggleLeft, ToggleRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { deriveAiModelHealth, formatAiModelTimestamp, safeAiModelErrorLabel } from "@/lib/aiModelHealth";

type ModelSlot = Database["public"]["Tables"]["ai_model_slots"]["Row"];
type ModelExecution = Database["public"]["Tables"]["ai_model_execution_logs"]["Row"];

type CreditSettings = {
  voiceCreditsPerSession: number;
  chatCreditsPerMessage: number;
  voiceBillingEnabled: boolean;
  messageBillingEnabled: boolean;
};

const DEFAULT_CREDIT_SETTINGS: CreditSettings = {
  voiceCreditsPerSession: 10,
  chatCreditsPerMessage: 5,
  voiceBillingEnabled: true,
  messageBillingEnabled: true,
};

const AdminModelsPage = () => {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<ModelSlot[]>([]);
  const [executions, setExecutions] = useState<ModelExecution[]>([]);
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [creditSettings, setCreditSettings] = useState<CreditSettings>(DEFAULT_CREDIT_SETTINGS);
  const [creditDraft, setCreditDraft] = useState<CreditSettings>(DEFAULT_CREDIT_SETTINGS);
  const [creditSettingsSaving, setCreditSettingsSaving] = useState(false);
  const [creditSettingsError, setCreditSettingsError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    const [slotsResult, executionsResult, voiceResult] = await Promise.all([
      supabase.from("ai_model_slots").select("*").order("sort_order"),
      supabase.from("ai_model_execution_logs").select("*").gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()).order("created_at", { ascending: false }).limit(1000),
      supabase.functions.invoke<CreditSettings>("admin-voice-settings", { body: { action: "get" } }),
    ]);
    const { data, error: resultError } = slotsResult;
    if (voiceResult.error || typeof voiceResult.data?.voiceCreditsPerSession !== "number" || typeof voiceResult.data.chatCreditsPerMessage !== "number") {
      setCreditSettingsError("AI credit settings আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
    } else {
      setCreditSettings(voiceResult.data);
      setCreditDraft(voiceResult.data);
      setCreditSettingsError("");
    }
    if (resultError) {
      setSlots([]);
      setError("AI Model settings আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
    } else {
      setSlots(data ?? []);
      setDraftNames(Object.fromEntries((data ?? []).map((slot) => [slot.id, slot.display_name])));
      setExecutions(executionsResult.error ? [] : executionsResult.data ?? []);
      setError(executionsResult.error ? "Model settings এসেছে, কিন্তু usage metrics এখন আনা যাচ্ছে না।" : "");
    }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (slot: ModelSlot, isEnabled: boolean) => {
    const displayName = (draftNames[slot.id] ?? slot.display_name).trim();
    if (!displayName || displayName.length > 60) {
      setError("মডেলের নাম ১–৬০ অক্ষরের মধ্যে লিখো।");
      return;
    }
    setSavingId(slot.id);
    const { error: saveError } = await supabase.rpc("admin_set_ai_model_slot", {
      _id: slot.id,
      _display_name: displayName,
      _is_enabled: isEnabled,
    });
    if (saveError) {
      setError("মডেল সেটিং সেভ হয়নি। অনুমতি ও নাম যাচাই করো।");
    } else {
      await load();
    }
    setSavingId(null);
  };

  const saveCreditSettings = async () => {
    const voiceCost = Number(creditDraft.voiceCreditsPerSession);
    const chatCost = Number(creditDraft.chatCreditsPerMessage);
    if (!Number.isInteger(voiceCost) || voiceCost < 0 || voiceCost > 100 || !Number.isInteger(chatCost) || chatCost < 0 || chatCost > 100) {
      setCreditSettingsError("প্রতিটি খরচ ০–১০০ credits-এর মধ্যে দাও।");
      return;
    }
    setCreditSettingsSaving(true);
    setCreditSettingsError("");
    const { data, error: saveError } = await supabase.functions.invoke<CreditSettings>("admin-voice-settings", {
      body: { action: "set", ...creditDraft, voiceCreditsPerSession: voiceCost, chatCreditsPerMessage: chatCost },
    });
    if (saveError || typeof data?.voiceCreditsPerSession !== "number" || typeof data.chatCreditsPerMessage !== "number") {
      setCreditSettingsError("AI credit settings সেভ হয়নি। Super Admin অনুমতি যাচাই করো।");
    } else {
      setCreditSettings(data);
      setCreditDraft(data);
    }
    setCreditSettingsSaving(false);
  };

  const enabledCount = slots.filter((slot) => slot.is_enabled).length;

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground"><ArrowLeft className="h-4 w-4" /> Dashboard</Button>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-semibold text-primary-foreground/75">AI CENTER</p><h1 className="text-lg font-black text-primary-foreground">Multi-Model Control</h1></div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh model settings" onClick={() => void load()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></Button>
        </div>
      </header>
      <main className="space-y-4 px-4 pb-8 pt-4">
        <section className="flex items-start gap-3 border-b border-border pb-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><Bot className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-bold text-foreground">{enabledCount} / {slots.length} model চালু</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">চালু মডেলগুলো একই প্রশ্নে উত্তর দেবে। দৈনিক Free message সীমা ১০টি; Secret key এই পৃষ্ঠায় রাখা হয় না।</p>
          </div>
        </section>
        <section className="space-y-3 border-b border-border pb-4" aria-label="AI credit settings">
          <div>
            <h2 className="text-sm font-bold text-foreground">AI Credit Rules</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">একটি Voice Assistant session-এর খরচ একবারই; session সক্রিয় থাকা পর্যন্ত একাধিক turn একই charge-এ চলবে। সাধারণ chat message আলাদা করে গণনা হয়। Premium-এর বর্তমান credit ছাড় অপরিবর্তিত।</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-foreground">Voice session cost
              <Input type="number" min="0" max="100" step="1" inputMode="numeric" value={creditDraft.voiceCreditsPerSession} onChange={(event) => setCreditDraft((current) => ({ ...current, voiceCreditsPerSession: Number(event.target.value) }))} aria-label="Voice credits per session" className="h-9" />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-foreground">Chat message cost
              <Input type="number" min="0" max="100" step="1" inputMode="numeric" value={creditDraft.chatCreditsPerMessage} onChange={(event) => setCreditDraft((current) => ({ ...current, chatCreditsPerMessage: Number(event.target.value) }))} aria-label="Chat credits per message" className="h-9" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 border-b border-border py-2 text-xs font-medium text-foreground">
              Voice billing
              <Switch checked={creditDraft.voiceBillingEnabled} onCheckedChange={(checked) => setCreditDraft((current) => ({ ...current, voiceBillingEnabled: checked }))} aria-label="Voice billing চালু" />
            </label>
            <label className="flex items-center justify-between gap-3 border-b border-border py-2 text-xs font-medium text-foreground">
              Message billing
              <Switch checked={creditDraft.messageBillingEnabled} onCheckedChange={(checked) => setCreditDraft((current) => ({ ...current, messageBillingEnabled: checked }))} aria-label="Message billing চালু" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" size="sm" onClick={() => void saveCreditSettings()} disabled={creditSettingsSaving || loading} className="h-9 gap-2">
              {creditSettingsSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Credit rules সেভ
            </Button>
            <p className="text-[10px] text-muted-foreground">বর্তমান: {creditSettings.chatCreditsPerMessage} / message · {creditSettings.voiceCreditsPerSession} / voice session</p>
          </div>
          {creditSettingsError && <p role="alert" className="text-xs text-destructive">{creditSettingsError}</p>}
        </section>
        {!error && <p className="text-[10px] text-muted-foreground">গত ৩০ দিনের সফল/ব্যর্থ request ও গড় response time দেখানো হয়েছে।</p>}
        {loading && <p className="py-8 text-center text-sm text-muted-foreground">মডেল আনা হচ্ছে…</p>}
        {!loading && error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
        {!loading && slots.map((slot) => (
          <article key={slot.id} className="space-y-3 border-b border-border py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">{slot.display_name}</p>
                <p className="mt-0.5 break-all font-mono text-[10px] text-muted-foreground">{slot.model_id}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{slot.provider === "openai" ? "OpenAI" : "Google"} · Gateway catalog</p>
              </div>
              <Button type="button" variant={slot.is_enabled ? "default" : "outline"} size="icon" aria-label={slot.is_enabled ? `${slot.display_name} বন্ধ করো` : `${slot.display_name} চালু করো`} onClick={() => void save(slot, !slot.is_enabled)} disabled={savingId === slot.id} className="h-9 w-9 shrink-0">
                {savingId === slot.id ? <Loader2 className="h-4 w-4 animate-spin" /> : slot.is_enabled ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input value={draftNames[slot.id] ?? slot.display_name} maxLength={60} onChange={(event) => setDraftNames((current) => ({ ...current, [slot.id]: event.target.value }))} aria-label={`${slot.display_name} display name`} className="h-9 min-w-[160px] flex-1" />
              <Button type="button" variant="outline" size="sm" onClick={() => void save(slot, slot.is_enabled)} disabled={savingId === slot.id} className="h-9 rounded-md">
                {savingId === slot.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} নাম সেভ
              </Button>
            </div>
            {!error && (() => {
              const modelRuns = executions.filter((execution) => execution.model_slot_id === slot.id);
              const successful = modelRuns.filter((execution) => execution.status === "completed");
              const failed = modelRuns.filter((execution) => execution.status === "failed");
              const latencies = successful.map((execution) => execution.latency_ms).filter((latency): latency is number => typeof latency === "number");
              const average = latencies.length ? Math.round(latencies.reduce((sum, latency) => sum + latency, 0) / latencies.length) : null;
              const health = deriveAiModelHealth(modelRuns);
              const lastSuccessLatency = health.lastSuccess?.latency_ms;
              return (
                <div className="space-y-1 text-[10px] text-muted-foreground" aria-label={`${slot.display_name} request health`}>
                  <p className={health.latestStatus === "healthy" ? "font-semibold text-primary" : health.latestStatus === "failed" ? "font-semibold text-destructive" : "font-semibold text-muted-foreground"}>
                    {health.latestStatus === "healthy" ? "সর্বশেষ বাস্তব request সফল" : health.latestStatus === "failed" ? "সর্বশেষ বাস্তব request ব্যর্থ" : "গত ৩০ দিনে বাস্তব পরীক্ষা নেই"}
                  </p>
                  <p>শেষ সফল: {formatAiModelTimestamp(health.lastSuccess?.created_at ?? null)}{lastSuccessLatency === null || lastSuccessLatency === undefined ? "" : ` · ${(lastSuccessLatency / 1000).toFixed(1)}s`}</p>
                  <p>শেষ ব্যর্থতা: {health.lastFailure ? `${formatAiModelTimestamp(health.lastFailure.created_at)} · ${safeAiModelErrorLabel(health.lastFailure.error_code)}` : "এখনও নেই"}</p>
                  <p>গত ৩০ দিনে: {successful.length} সফল · {failed.length} ব্যর্থ · গড় {average === null ? "—" : `${(average / 1000).toFixed(1)}s`}</p>
                </div>
              );
            })()}
          </article>
        ))}
      </main>
    </AdminLayout>
  );
};

export default AdminModelsPage;