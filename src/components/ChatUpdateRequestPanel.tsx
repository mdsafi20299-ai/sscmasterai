import { useEffect, useState } from "react";
import { Check, Loader2, Send, X } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { isPersonalUpdateReady, type AiUpdateDraft, type PersonalSettingKey } from "@/lib/aiUpdateRequests";

type Props = { initialDraft: AiUpdateDraft; onClose: () => void };
type RequestState = "draft" | "submitting" | "submitted" | "applying" | "applied";

const ChatUpdateRequestPanel = ({ initialDraft, onClose }: Props) => {
  const [draft, setDraft] = useState(initialDraft);
  const [requestState, setRequestState] = useState<RequestState>("draft");
  const [requestId, setRequestId] = useState("");
  const [error, setError] = useState("");
  const [serverValue, setServerValue] = useState("");

  useEffect(() => {
    setDraft(initialDraft);
    setRequestState("draft");
    setRequestId("");
    setError("");
    setServerValue("");
  }, [initialDraft]);

  const update = <K extends keyof AiUpdateDraft,>(key: K, value: AiUpdateDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (draft.scope === "personal" && !isPersonalUpdateReady(draft)) {
      setError("একটি সমর্থিত Profile setting এবং তার নতুন মান বেছে নাও।");
      return;
    }
    setRequestState("submitting");
    setError("");
    const { data, error: submitError } = await supabase.functions.invoke<{ id: string; status: string }>("ai-update-requests", {
      body: {
        action: "submit",
        request: {
          ...draft,
          personalSettingKey: draft.scope === "personal" ? draft.personalSettingKey || null : null,
          personalSettingValue: draft.scope === "personal" ? draft.personalSettingValue || null : null,
        },
      },
    });
    if (submitError || typeof data?.id !== "string") {
      setRequestState("draft");
      setError("অনুরোধটি সংরক্ষণ হয়নি। গোপন তথ্য ছাড়া আবার চেষ্টা করো।");
      return;
    }
    setRequestId(data.id);
    setRequestState("submitted");
  };

  const approvePersonalSetting = async () => {
    if (!requestId) return;
    setRequestState("applying");
    setError("");
    const { data, error: applyError } = await supabase.functions.invoke<{ status: string; setting_key: string; value: string }>("ai-update-requests", {
      body: { action: "apply-personal", requestId },
    });
    if (applyError || data?.status !== "applied") {
      setRequestState("submitted");
      setError("এই account setting প্রয়োগ হয়নি। অনুমতি যাচাই করে আবার চেষ্টা করো।");
      return;
    }
    setServerValue(data.value);
    if (data.setting_key === "profile_name") {
      const { error: authUpdateError } = await supabase.auth.updateUser({ data: { full_name: data.value } });
      if (authUpdateError) setError("Profile name সংরক্ষিত হয়েছে; নামplate আপডেট করতে আবার sign in করো।");
    }
    if (data.setting_key === "chat_history_enabled") window.dispatchEvent(new Event("ssc-chat-history-preference"));
    window.dispatchEvent(new Event("ssc-ai-memory-preference"));
    setRequestState("applied");
  };

  const personalKey = draft.personalSettingKey || "profile_name";
  const isPending = requestState === "submitting" || requestState === "applying";

  return (
    <motion.section
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      className="mx-auto mb-2 w-full max-w-3xl overflow-hidden border border-border bg-card"
      aria-label="AI update request"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2.5">
        <div className="min-w-0">
          <h2 className="text-xs font-bold text-foreground">AI Update Request</h2>
          <p className="text-[10px] text-muted-foreground">পরিবর্তনের আগে তথ্য যাচাই ও অনুমোদন করো।</p>
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label="Update request বন্ধ করো" onClick={onClose} className="h-8 w-8 shrink-0">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid max-h-[45dvh] gap-3 overflow-y-auto p-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-[10px] font-medium text-foreground">Update Name
          <Input value={draft.updateName} maxLength={120} disabled={requestState !== "draft"} onChange={(event) => update("updateName", event.target.value)} aria-label="Update name" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground">Target Feature
          <Input value={draft.targetFeature} maxLength={120} disabled={requestState !== "draft"} onChange={(event) => update("targetFeature", event.target.value)} aria-label="Target feature" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground">Request Type
          <Select value={draft.scope} disabled={requestState !== "draft"} onValueChange={(value) => update("scope", value as AiUpdateDraft["scope"])}>
            <SelectTrigger aria-label="Update request type"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="personal">My account setting</SelectItem><SelectItem value="application">Application-wide request</SelectItem></SelectContent>
          </Select>
        </label>
        {draft.scope === "personal" && (
          <>
            <label className="space-y-1.5 text-[10px] font-medium text-foreground">Supported Setting
              <Select value={personalKey} disabled={requestState !== "draft"} onValueChange={(value) => {
                update("personalSettingKey", value as PersonalSettingKey);
                update("personalSettingValue", "");
              }}>
                <SelectTrigger aria-label="Supported account setting"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="profile_name">Profile name</SelectItem>
                  <SelectItem value="language">Language</SelectItem>
                  <SelectItem value="chat_history_enabled">Chat History</SelectItem>
                  <SelectItem value="ai_memory_enabled">AI Memory</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5 text-[10px] font-medium text-foreground">New Value
              {personalKey === "profile_name" ? (
                <Input value={draft.personalSettingValue} maxLength={80} disabled={requestState !== "draft"} onChange={(event) => update("personalSettingValue", event.target.value)} aria-label="New profile name" />
              ) : personalKey === "language" ? (
                <Select value={draft.personalSettingValue || "bn"} disabled={requestState !== "draft"} onValueChange={(value) => update("personalSettingValue", value)}>
                  <SelectTrigger aria-label="New language"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="bn">বাংলা</SelectItem><SelectItem value="en">English</SelectItem></SelectContent>
                </Select>
              ) : (
                <Select value={draft.personalSettingValue || "true"} disabled={requestState !== "draft"} onValueChange={(value) => update("personalSettingValue", value)}>
                  <SelectTrigger aria-label="New privacy setting"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="true">চালু</SelectItem><SelectItem value="false">বন্ধ</SelectItem></SelectContent>
                </Select>
              )}
            </label>
          </>
        )}
        <label className="space-y-1.5 text-[10px] font-medium text-foreground sm:col-span-2">Current Configuration
          <Textarea value={draft.currentConfiguration} maxLength={1000} rows={2} disabled={requestState !== "draft"} onChange={(event) => update("currentConfiguration", event.target.value)} aria-label="Current configuration" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground sm:col-span-2">Requested Changes
          <Textarea value={draft.requestedChanges} maxLength={4000} rows={3} disabled={requestState !== "draft"} onChange={(event) => update("requestedChanges", event.target.value)} aria-label="Requested changes" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground sm:col-span-2">Detailed Description
          <Textarea value={draft.description} maxLength={4000} rows={3} disabled={requestState !== "draft"} onChange={(event) => update("description", event.target.value)} aria-label="Detailed description" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground">Expected Result
          <Textarea value={draft.expectedResult} maxLength={1000} rows={2} disabled={requestState !== "draft"} onChange={(event) => update("expectedResult", event.target.value)} aria-label="Expected result" />
        </label>
        <label className="space-y-1.5 text-[10px] font-medium text-foreground">Additional Instructions
          <Textarea value={draft.additionalInstructions} maxLength={1000} rows={2} disabled={requestState !== "draft"} onChange={(event) => update("additionalInstructions", event.target.value)} aria-label="Additional instructions" />
        </label>
      </div>

      <div className="space-y-2 border-t border-border px-3 py-2.5">
        {requestState === "submitted" && draft.scope === "application" && <p role="status" className="text-[11px] leading-relaxed text-muted-foreground">Update Approval Required · Super Admin review দরকার। অনুমোদন পেলেও application-wide code পরিবর্তনে release লাগবে।</p>}
        {requestState === "submitted" && draft.scope === "personal" && <p role="status" className="text-[11px] leading-relaxed text-muted-foreground">তোমার account setting প্রয়োগের আগে একবার অনুমোদন করো।</p>}
        {requestState === "applied" && <p role="status" className="flex items-center gap-1.5 text-[11px] font-medium text-primary"><Check className="h-4 w-4" />সেটিং প্রয়োগ হয়েছে{serverValue ? `: ${serverValue}` : ""}</p>}
        {error && <p role="alert" className="text-[11px] text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {requestState === "draft" && <Button type="button" onClick={() => void submit()} disabled={isPending || !draft.updateName.trim() || !draft.targetFeature.trim() || !draft.requestedChanges.trim() || !draft.description.trim() || !draft.expectedResult.trim()} className="h-9 gap-2 text-xs"><Send className="h-3.5 w-3.5" />Submit Update Request</Button>}
          {requestState === "submitted" && draft.scope === "personal" && <Button type="button" onClick={() => void approvePersonalSetting()} disabled={isPending} className="h-9 gap-2 text-xs"><Check className="h-3.5 w-3.5" />Approve & apply</Button>}
          {isPending && <span role="status" className="flex items-center gap-2 text-[10px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />{requestState === "submitting" ? "Request সংরক্ষণ হচ্ছে…" : "Setting প্রয়োগ হচ্ছে…"}</span>}
        </div>
      </div>
    </motion.section>
  );
};

export default ChatUpdateRequestPanel;