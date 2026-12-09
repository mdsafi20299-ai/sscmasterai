import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Eye, Loader2, MapPin, Plus, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { BANGLADESH_DIVISIONS, DISTRICTS_BY_DIVISION, fetchStudentRanking, type RankingCategory, type RankingPeriod, type RankingResult, type RankingScope } from "@/lib/studentRanking";

type Rule = Database["public"]["Tables"]["master_coin_reward_rules"]["Row"];
type Claim = Database["public"]["Tables"]["master_coin_reward_claims"]["Row"];
type CatalogItem = Database["public"]["Tables"]["master_coin_reward_catalog"]["Row"];
type Redemption = Database["public"]["Tables"]["master_coin_redemptions"]["Row"];
type AdminProfile = Database["public"]["Functions"]["admin_search_user_profiles"]["Returns"][number];

const isJsonRecord = (value: Json | undefined): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const ClaimEvidenceDetails = ({ claimId, value, onOpenFile }: { claimId: string; value: Json | undefined; onOpenFile: (claimId: string, path: string) => Promise<void> }) => {
  if (!isJsonRecord(value)) return null;
  const attachments = Array.isArray(value.attachments) ? value.attachments.flatMap((attachment, index) => {
    if (!isJsonRecord(attachment) || typeof attachment.path !== "string") return [];
    return [{ path: attachment.path, name: typeof attachment.name === "string" ? attachment.name : `Practice file ${index + 1}` }];
  }) : [];
  return (
    <div className="space-y-2 border-l-2 border-primary/30 pl-3 text-[10px] text-muted-foreground">
      {typeof value.kind === "string" && <p>Evidence type · {value.kind}</p>}
      {typeof value.task_text === "string" && <p><span className="font-semibold text-foreground">Task:</span> {value.task_text}</p>}
      {typeof value.submission_text === "string" && <p className="whitespace-pre-wrap"><span className="font-semibold text-foreground">Submission:</span> {value.submission_text}</p>}
      {typeof value.completion_recorded === "boolean" && <p>Lesson completion record · {value.completion_recorded ? "আছে" : "পাওয়া যায়নি"}</p>}
      {typeof value.notice === "string" && <p>{value.notice}</p>}
      {attachments.map((file) => <Button key={file.path} type="button" size="sm" variant="ghost" onClick={() => void onOpenFile(claimId, file.path)} className="h-7 px-0 text-[10px]">Open private evidence · {file.name}</Button>)}
    </div>
  );
};

const REWARD_TYPES: Array<{ value: CatalogItem["reward_type"]; label: string }> = [
  { value: "learning_resource", label: "Learning resource" }, { value: "premium_content", label: "Premium content" },
  { value: "template", label: "Template" }, { value: "badge", label: "Badge" },
  { value: "profile_decoration", label: "Profile decoration" }, { value: "platform_reward", label: "Platform reward" },
];

const AdminRewardsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [rules, setRules] = useState<Rule[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState("");
  const [catalogId, setCatalogId] = useState<string | null>(null);
  const [catalogTitle, setCatalogTitle] = useState("");
  const [catalogDescription, setCatalogDescription] = useState("");
  const [catalogType, setCatalogType] = useState<CatalogItem["reward_type"]>("learning_resource");
  const [catalogCost, setCatalogCost] = useState("");
  const [catalogEnabled, setCatalogEnabled] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminProfile | null>(null);
  const [xpPoints, setXpPoints] = useState("");
  const [xpCategory, setXpCategory] = useState("learning");
  const [xpReason, setXpReason] = useState("");
  const [evidence, setEvidence] = useState<Record<string, Json>>({});
  const [evidenceLoading, setEvidenceLoading] = useState("");
  const [rankingPeriod, setRankingPeriod] = useState<RankingPeriod>("all");
  const [rankingCategory, setRankingCategory] = useState<RankingCategory>("overall");
  const [rankingScope, setRankingScope] = useState<RankingScope>("national");
  const [rankingDivision, setRankingDivision] = useState("");
  const [rankingDistrict, setRankingDistrict] = useState("");
  const [rankingPreview, setRankingPreview] = useState<RankingResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [ruleResult, claimResult, catalogResult, redemptionResult] = await Promise.all([
      supabase.from("master_coin_reward_rules").select("*").order("activity_key"),
      supabase.from("master_coin_reward_claims").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("master_coin_reward_catalog").select("*").order("created_at", { ascending: false }),
      supabase.from("master_coin_redemptions").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    if (ruleResult.error || claimResult.error || catalogResult.error || redemptionResult.error) {
      toast({ title: "Reward তথ্য আনা যায়নি", description: "Super Admin অনুমতি যাচাই করো।", variant: "destructive" });
    } else {
      setRules(ruleResult.data ?? []);
      setClaims(claimResult.data ?? []);
      setCatalog(catalogResult.data ?? []);
      setRedemptions(redemptionResult.data ?? []);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (rankingScope !== "national" && !rankingDivision) { setRankingPreview(null); return; }
    if (rankingScope === "district" && !rankingDistrict) { setRankingPreview(null); return; }
    let active = true;
    void fetchStudentRanking({ period: rankingPeriod, category: rankingCategory, scope: rankingScope, division: rankingScope === "national" ? null : rankingDivision, district: rankingScope === "district" ? rankingDistrict : null, batch: null, offset: 0 })
      .then((result) => { if (active) setRankingPreview(result); })
      .catch(() => { if (active) setRankingPreview(null); });
    return () => { active = false; };
  }, [rankingCategory, rankingDistrict, rankingDivision, rankingPeriod, rankingScope]);

  const saveRule = async (rule: Rule) => {
    setSavingKey(rule.activity_key);
    const { error } = await supabase.rpc("admin_upsert_master_coin_reward_rule", {
      _activity_key: rule.activity_key,
      _title: rule.title,
      _coin_amount: rule.coin_amount,
      _xp_amount: rule.xp_amount,
      _enabled: rule.enabled,
    });
    if (error) toast({ title: "Reward rule সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
    else { toast({ title: "Reward rule সংরক্ষিত" }); await load(); }
    setSavingKey("");
  };

  const reviewClaim = async (claim: Claim, decision: "approve" | "reject") => {
    const reason = reasons[claim.id]?.trim() ?? "";
    if (!reason) { toast({ title: "সিদ্ধান্তের কারণ লিখো" }); return; }
    setSavingKey(claim.id);
    const { error } = await supabase.rpc("admin_review_master_coin_reward_claim", { _claim_id: claim.id, _decision: decision, _reason: reason });
    if (error) toast({ title: "Reward claim update হয়নি", description: error.message, variant: "destructive" });
    else { toast({ title: decision === "approve" ? "Reward অনুমোদিত" : "Reward প্রত্যাখ্যাত" }); await load(); }
    setSavingKey("");
  };

  const loadClaimEvidence = async (claim: Claim) => {
    setEvidenceLoading(claim.id);
    const { data, error } = await supabase.rpc("admin_get_coin_reward_claim_evidence", { _claim_id: claim.id });
    if (error) toast({ title: "Claim evidence আনা যায়নি", variant: "destructive" });
    else setEvidence((current) => ({ ...current, [claim.id]: data }));
    setEvidenceLoading("");
  };

  const openEvidenceFile = async (claimId: string, path: string) => {
    const preview = window.open("about:blank", "_blank");
    if (!preview) { toast({ title: "Private file খুলতে popup অনুমতি দাও", variant: "destructive" }); return; }
    preview.opener = null;
    let objectUrl = "";
    try {
      const { data, error } = await supabase.functions.invoke<Blob>("admin-practice-evidence", { body: { claimId, path } });
      if (error || !(data instanceof Blob)) throw new Error("evidence_unavailable");
      objectUrl = URL.createObjectURL(data);
      preview.location.replace(objectUrl);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      preview.close();
      toast({ title: "Private file খুলতে পারিনি", description: "অনুমতি বা file যাচাই করা যায়নি।", variant: "destructive" });
    }
  };

  const saveCatalogItem = async () => {
    if (catalogTitle.trim().length < 2) { toast({ title: "Reward-এর নাম লিখো" }); return; }
    const parsedCost = catalogCost.trim() ? Number(catalogCost) : null;
    if (parsedCost !== null && (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 1000000)) { toast({ title: "Coin cost ১–১,০০০,০০০-এর মধ্যে দাও" }); return; }
    setSavingKey("catalog");
    const { error } = await supabase.rpc("admin_upsert_master_coin_catalog", {
      _id: catalogId,
      _title: catalogTitle.trim(),
      _description: catalogDescription.trim(),
      _reward_type: catalogType,
      _coin_cost: parsedCost,
      _enabled: catalogEnabled,
    });
    if (error) toast({ title: "Catalog item সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Catalog item সংরক্ষিত" });
      setCatalogId(null); setCatalogTitle(""); setCatalogDescription(""); setCatalogCost(""); setCatalogEnabled(false);
      await load();
    }
    setSavingKey("");
  };

  const reviewRedemption = async (redemption: Redemption, decision: "fulfill" | "refund") => {
    const reason = reasons[redemption.id]?.trim() ?? "";
    if (!reason) { toast({ title: "Fulfillment বা refund-এর কারণ লিখো" }); return; }
    setSavingKey(redemption.id);
    const { error } = await supabase.rpc("admin_review_master_coin_redemption", { _redemption_id: redemption.id, _decision: decision, _reason: reason });
    if (error) toast({ title: "Redemption update হয়নি", description: error.message, variant: "destructive" });
    else { toast({ title: decision === "fulfill" ? "Reward fulfillment নথিভুক্ত" : "Coins ফেরত দেওয়া হয়েছে" }); await load(); }
    setSavingKey("");
  };

  const searchUsers = async () => {
    const { data, error } = await supabase.rpc("admin_search_user_profiles", { _query: userSearch.trim(), _limit: 20, _offset: 0 });
    if (error) toast({ title: "Student খোঁজা যায়নি", variant: "destructive" });
    else setUsers(data ?? []);
  };

  const adjustXp = async () => {
    const points = Number(xpPoints);
    if (!selectedUser || !Number.isInteger(points) || points === 0 || !xpReason.trim()) { toast({ title: "Student, XP পরিবর্তন ও কারণ পূরণ করো" }); return; }
    setSavingKey("xp");
    const { error } = await supabase.rpc("admin_adjust_student_xp", { _target_user_id: selectedUser.id, _points: points, _category: xpCategory, _reason: xpReason.trim() });
    if (error) toast({ title: "XP correction সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
    else { toast({ title: "XP correction audit-সহ সংরক্ষিত" }); setXpPoints(""); setXpReason(""); }
    setSavingKey("");
  };

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-5">
        <div className="flex items-center justify-between gap-3"><div><Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-2 h-8 gap-1 px-0 text-primary-foreground/80"><ArrowLeft className="h-4 w-4" />Dashboard</Button><p className="text-[10px] text-primary-foreground/70">SUPER ADMIN</p><h1 className="text-lg font-bold text-primary-foreground">Coins, rewards & ranking</h1></div><Button type="button" size="icon" variant="ghost" aria-label="Refresh" onClick={() => void load()} className="text-primary-foreground"><RefreshCw className="h-4 w-4" /></Button></div>
      </header>
      <main className="space-y-7 px-4 pb-8 pt-4">
        {loading && <div role="status" className="flex justify-center py-5"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}

        <section className="space-y-3">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /><h2 className="text-sm font-bold text-foreground">Reward amounts & XP</h2></div>
          <p className="text-[10px] text-muted-foreground">নতুন activity-গুলো বন্ধ ও unconfigured থাকে। Amount সেট করে enable করলে student request জমা দিতে পারবে; প্রতিটি coin reward অনুমোদনের আগে pending থাকবে।</p>
          {rules.map((rule) => <article key={rule.activity_key} className="space-y-2 border-b border-border py-3">
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_100px]">
              <Input aria-label={`${rule.activity_key} reward label`} value={rule.title} onChange={(event) => setRules((rows) => rows.map((item) => item.activity_key === rule.activity_key ? { ...item, title: event.target.value } : item))} />
              <Input type="number" min="1" max="1000000" value={rule.coin_amount ?? ""} placeholder="Coin amount" aria-label={`${rule.activity_key} coin amount`} onChange={(event) => setRules((rows) => rows.map((item) => item.activity_key === rule.activity_key ? { ...item, coin_amount: event.target.value ? Number(event.target.value) : null } : item))} />
              <Input type="number" min="0" max="10000" value={rule.xp_amount} aria-label={`${rule.activity_key} XP amount`} onChange={(event) => setRules((rows) => rows.map((item) => item.activity_key === rule.activity_key ? { ...item, xp_amount: Number(event.target.value) || 0 } : item))} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2"><label className="flex items-center gap-2 text-[10px] text-muted-foreground"><input type="checkbox" checked={rule.enabled} onChange={(event) => setRules((rows) => rows.map((item) => item.activity_key === rule.activity_key ? { ...item, enabled: event.target.checked } : item))} />Student claim চালু</label><Button type="button" size="sm" onClick={() => void saveRule(rule)} disabled={savingKey === rule.activity_key}>{savingKey === rule.activity_key ? "সংরক্ষণ…" : "Save rule"}</Button></div>
          </article>)}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Pending reward claims</h2>
          {claims.filter((claim) => claim.status === "pending").length === 0 && <p className="border-y border-border py-3 text-[10px] text-muted-foreground">কোনো pending claim নেই।</p>}
          {claims.filter((claim) => claim.status === "pending").map((claim) => <article key={claim.id} className="space-y-2 border-y border-border py-3">
            <p className="text-xs font-semibold text-foreground">{claim.activity_key} · {claim.coin_amount_snapshot} Coins · {claim.xp_amount_snapshot} XP</p><p className="break-all text-[9px] text-muted-foreground">Student {claim.user_id} · Reference {claim.reference_id}</p>
            <Button type="button" size="sm" variant="outline" disabled={evidenceLoading === claim.id} onClick={() => void loadClaimEvidence(claim)} className="gap-1.5"><Eye className="h-3.5 w-3.5" />{evidenceLoading === claim.id ? "Evidence খুঁজছি…" : "Evidence দেখো"}</Button>
            <ClaimEvidenceDetails claimId={claim.id} value={evidence[claim.id]} onOpenFile={openEvidenceFile} />
            <Input value={reasons[claim.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [claim.id]: event.target.value }))} placeholder="যাচাই ও সিদ্ধান্তের কারণ" aria-label="Reward claim সিদ্ধান্তের কারণ" maxLength={200} />
            <div className="flex gap-2"><Button type="button" size="sm" onClick={() => void reviewClaim(claim, "approve")} disabled={savingKey === claim.id} className="gap-1"><Check className="h-3.5 w-3.5" />Approve</Button><Button type="button" size="sm" variant="outline" onClick={() => void reviewClaim(claim, "reject")} disabled={savingKey === claim.id} className="gap-1"><X className="h-3.5 w-3.5" />Reject</Button></div>
          </article>)}
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /><h2 className="text-sm font-bold text-foreground">Student ranking monitor</h2></div>
          <p className="text-[10px] text-muted-foreground">শুধু leaderboard-এ অংশ নেওয়া শিক্ষার্থীর প্রকাশ্য নাম, এলাকা ও verified XP দেখা যায়। Coin balance rank নির্ধারণ করে না।</p>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Admin ranking period" value={rankingPeriod} onChange={(event) => setRankingPeriod(event.target.value as RankingPeriod)} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="week">সাপ্তাহিক</option><option value="month">মাসিক</option><option value="all">সর্বকাল</option></select>
            <select aria-label="Admin ranking category" value={rankingCategory} onChange={(event) => setRankingCategory(event.target.value as RankingCategory)} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="overall">সামগ্রিক</option><option value="learning">শেখা</option><option value="practice">Practice</option><option value="project">প্রকল্প</option><option value="achievement">অর্জন</option></select>
            <select aria-label="Admin ranking scope" value={rankingScope} onChange={(event) => { setRankingScope(event.target.value as RankingScope); setRankingDivision(""); setRankingDistrict(""); }} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="national">জাতীয়</option><option value="division">বিভাগ</option><option value="district">জেলা</option></select>
            {rankingScope !== "national" && <select aria-label="Admin ranking division" value={rankingDivision} onChange={(event) => { setRankingDivision(event.target.value); setRankingDistrict(""); }} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="">বিভাগ বেছে নাও</option>{BANGLADESH_DIVISIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
            {rankingScope === "district" && <select aria-label="Admin ranking district" value={rankingDistrict} onChange={(event) => setRankingDistrict(event.target.value)} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="">জেলা বেছে নাও</option>{(rankingDivision ? DISTRICTS_BY_DIVISION[rankingDivision as keyof typeof DISTRICTS_BY_DIVISION] ?? [] : []).map((item) => <option key={item} value={item}>{item}</option>)}</select>}
          </div>
          {!rankingPreview?.entries.length && <p className="border-y border-border py-3 text-[10px] text-muted-foreground">এই filter-এ এখনো প্রকাশ্য verified ranking নেই।</p>}
          {rankingPreview?.entries.map((entry) => <p key={`${entry.rank}-${entry.name}`} className="flex justify-between gap-3 border-b border-border py-2 text-[10px] text-foreground"><span>#{entry.rank} · {entry.name} · {entry.district ?? entry.division ?? "Bangladesh"}</span><span className="shrink-0 font-semibold text-primary">{entry.xp} XP</span></p>)}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Reward catalog</h2>
          <div className="space-y-2 border-y border-border py-3">
            <Input value={catalogTitle} onChange={(event) => setCatalogTitle(event.target.value)} placeholder="Reward-এর নাম" aria-label="Reward-এর নাম" />
            <Textarea value={catalogDescription} onChange={(event) => setCatalogDescription(event.target.value)} placeholder="বিবরণ" aria-label="Reward-এর বিবরণ" rows={2} maxLength={1000} />
            <div className="grid grid-cols-2 gap-2"><select aria-label="Reward type" value={catalogType} onChange={(event) => setCatalogType(event.target.value as CatalogItem["reward_type"])} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground">{REWARD_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><Input type="number" min="1" max="1000000" value={catalogCost} onChange={(event) => setCatalogCost(event.target.value)} placeholder="Coin cost" aria-label="Coin cost" /></div>
            <label className="flex items-center gap-2 text-[10px] text-muted-foreground"><input type="checkbox" checked={catalogEnabled} onChange={(event) => setCatalogEnabled(event.target.checked)} />Student marketplace-এ প্রকাশ</label>
            <Button type="button" onClick={() => void saveCatalogItem()} disabled={savingKey === "catalog"} className="gap-2"><Plus className="h-4 w-4" />{catalogId ? "Update reward" : "Add reward"}</Button>
          </div>
          {catalog.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2"><div><p className="text-xs font-semibold text-foreground">{item.title}</p><p className="text-[9px] text-muted-foreground">{item.coin_cost?.toLocaleString("bn-BD")} Coins · {item.enabled ? "Published" : "Hidden"}</p></div><Button type="button" size="sm" variant="outline" onClick={() => { setCatalogId(item.id); setCatalogTitle(item.title); setCatalogDescription(item.description); setCatalogType(item.reward_type); setCatalogCost(item.coin_cost?.toString() ?? ""); setCatalogEnabled(item.enabled); }}>Edit</Button></article>)}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Pending redemptions</h2>
          {redemptions.filter((item) => item.status === "pending").length === 0 && <p className="border-y border-border py-3 text-[10px] text-muted-foreground">কোনো pending redemption নেই।</p>}
          {redemptions.filter((item) => item.status === "pending").map((item) => <article key={item.id} className="space-y-2 border-y border-border py-3"><p className="text-xs font-semibold text-foreground">{item.title_snapshot} · {item.coin_cost} Coins</p><p className="break-all text-[9px] text-muted-foreground">Student {item.user_id} · {new Date(item.created_at).toLocaleString("bn-BD")}</p><Input value={reasons[item.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Fulfillment বা refund-এর কারণ" aria-label="Redemption review reason" maxLength={200} /><div className="flex gap-2"><Button type="button" size="sm" onClick={() => void reviewRedemption(item, "fulfill")} disabled={savingKey === item.id}>Fulfilled</Button><Button type="button" size="sm" variant="outline" onClick={() => void reviewRedemption(item, "refund")} disabled={savingKey === item.id}>Refund</Button></div></article>)}
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-sm font-bold text-foreground">Audited XP correction</h2>
          <div className="flex gap-2"><Input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Name বা email খুঁজো" aria-label="Student খুঁজো" /><Button type="button" size="icon" variant="outline" aria-label="Student search" onClick={() => void searchUsers()}><Search className="h-4 w-4" /></Button></div>
          {users.map((item) => <Button key={item.id} type="button" variant={selectedUser?.id === item.id ? "secondary" : "outline"} onClick={() => setSelectedUser(item)} className="h-auto w-full justify-start whitespace-normal py-2 text-left text-xs">{item.full_name || item.email} · {item.email}</Button>)}
          {selectedUser && <><p className="text-[10px] text-muted-foreground">নির্বাচিত: {selectedUser.full_name || selectedUser.email}</p><div className="grid grid-cols-2 gap-2"><Input type="number" value={xpPoints} onChange={(event) => setXpPoints(event.target.value)} placeholder="+/- XP" aria-label="XP correction amount" /><select aria-label="XP category" value={xpCategory} onChange={(event) => setXpCategory(event.target.value)} className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="learning">Learning</option><option value="practice">Practice</option><option value="project">Project</option><option value="achievement">Achievement</option></select></div><Textarea value={xpReason} onChange={(event) => setXpReason(event.target.value)} placeholder="যাচাইকৃত সংশোধনের কারণ" aria-label="XP correction reason" maxLength={200} rows={2} /><Button type="button" onClick={() => void adjustXp()} disabled={savingKey === "xp"}>Audit-সহ XP correction</Button></>}
        </section>
      </main>
    </AdminLayout>
  );
};

export default AdminRewardsPage;