import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, FileText, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminWhatsAppUrl, COMMUNITY_LINKS } from "@/data/communityLinks";

const PRIVACY = [
  ["অ্যাকাউন্টের তথ্য", "নিবন্ধনের নাম, ইমেইল, ফোন, SSC ব্যাচ, Class ও Roll অ্যাকাউন্ট এবং ব্যক্তিগত পড়াশোনার জন্য ব্যবহৃত হয়। ব্যক্তিগত প্রোফাইল অন্য শিক্ষার্থীর জন্য উন্মুক্ত নয়। Admin অনুমতি আলাদাভাবে সার্ভারে যাচাই হয়।"],
  ["চ্যাট ও AI প্রক্রিয়াকরণ", "AI-কে পাঠানো প্রশ্ন, বার্তা ও সংযুক্তি উত্তর তৈরির জন্য AI সেবায় প্রক্রিয়াকৃত হয়। স্বাভাবিক চ্যাটের ইতিহাস নিজের অ্যাকাউন্টে সংরক্ষিত হতে পারে। Temporary ও Incognito Chat সাধারণ ইতিহাসে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয় না। পাসওয়ার্ড, গোপন চাবি বা অন্যের ব্যক্তিগত তথ্য AI-কে পাঠাবে না।"],
  ["ছবি, ভিডিও ও প্রজেক্ট", "সংরক্ষিত চ্যাট সংযুক্তি, Image Store, ছাত্রের ভিডিও ও প্রজেক্ট ফাইল ব্যক্তিগত অ্যাকাউন্টের অধীনে রাখা হয়। প্রয়োজন হলে সীমিত সময়ের লিংক দিয়ে খোলা হয়। স্বাভাবিক AI ছবি Image Store-এ সংরক্ষিত হয়; Temporary বা Incognito ছবি সংরক্ষণ করতে আলাদা সম্মতি দিতে হয়।"],
  ["ক্যামেরা, মাইক্রোফোন ও ডাউনলোড", "ভয়েস, ছবি বা QR স্ক্যানের জন্য প্রয়োজন হলে ডিভাইস অনুমতি চাইবে। অনুমতি ডিভাইসের সেটিংস থেকে পরিবর্তন করা যায়। Screen capture পাঠানোর আগে preview ও স্পষ্ট সম্মতি প্রয়োজন। ব্রাউজারের ডাউনলোড এবং Android Gallery-তে সংরক্ষণ এক জিনিস নয়; Android-এর সংস্করণ অনুযায়ী প্রয়োজনীয় অনুমতি ব্যবহৃত হয়।"],
  ["পাবলিক পরিচয় ও সামাজিক কনটেন্ট", "Student ID, ব্যাচ ও avatar পাবলিক ranking-এ দেখাতে স্পষ্ট সম্মতি প্রয়োজন। সামাজিক পোস্টের দৃশ্যমানতা নির্বাচিত audience ও সদস্যতার নিয়ম অনুযায়ী নির্ধারিত হয়। ব্যক্তিগত storage মানেই ইচ্ছাকৃতভাবে শেয়ার করা পোস্ট অন্য কেউ দেখতে পারবে না—এমন নয়।"],
  ["ডিভাইসে সংরক্ষিত পছন্দ", "থিম, ভাষা ও কিছু display settings ব্রাউজারে সংরক্ষিত হতে পারে। Coins, purchased credits, Premium অনুমতি ও Admin roles-এর চূড়ান্ত তথ্য সার্ভারেই থাকে; ব্রাউজারের তথ্য বদলে এসব অধিকার পাওয়া যায় না।"],
  ["তথ্য দেখা, সংশোধন ও অপসারণ", "Profile থেকে নিজের তথ্য পর্যালোচনা করো এবং উপলব্ধ history controls ব্যবহার করো। অ্যাকাউন্টের তথ্য সংশোধন বা অপসারণের অনুরোধে নিচের যোগাযোগ লিংক ব্যবহার করো। নিরাপত্তা, পেমেন্ট বা আইনগত প্রয়োজনে কিছু রেকর্ড রাখার প্রয়োজন হতে পারে; কোনো নির্দিষ্ট অপসারণ সময়ের নিশ্চয়তা দেওয়া হচ্ছে না।"],
  ["বাহ্যিক সেবা ও নিরাপত্তা", "AI provider, payment service এবং social বা music provider-এর নিজস্ব নীতি প্রযোজ্য হতে পারে। কোনো সেবা শতভাগ নিরাপত্তার নিশ্চয়তা দিতে পারে না। অন্যের অ্যাকাউন্ট ব্যবহার বা ব্যক্তিগত ফাইলের লিংক ছড়িয়ে দেবে না।"],
] as const;

const TERMS = [
  ["সেবার উদ্দেশ্য", "SSC Master AI পড়াশোনা, দক্ষতা অনুশীলন ও ব্যক্তিগত প্রকল্প তৈরির সহায়ক সেবা। AI উত্তর ভুল বা অসম্পূর্ণ হতে পারে; গুরুত্বপূর্ণ উত্তর পাঠ্যবই বা শিক্ষকের সঙ্গে যাচাই করো। AI practice প্রশ্নকে সরকারি বোর্ডের ঐতিহাসিক প্রশ্ন হিসেবে ধরে নেবে না।"],
  ["অ্যাকাউন্ট ও দায়িত্ব", "সঠিক তথ্য দিয়ে নিবন্ধন করো, ইমেইল যাচাই প্রয়োজন হলে confirmation link খোলো এবং পাসওয়ার্ড গোপন রাখো। কম বয়সী ব্যবহারকারী প্রয়োজন হলে অভিভাবকের সহায়তা নেবে। অন্যের পরিচয়ে অ্যাকাউন্ট খোলা বা অনুমতি ছাড়া অ্যাকাউন্ট ব্যবহার নিষিদ্ধ।"],
  ["গ্রহণযোগ্য ব্যবহার", "হয়রানি, প্রতারণা, অননুমোদিত প্রবেশ, ক্ষতিকর কোড, ব্যক্তিগত তথ্য ফাঁস, অবৈধ কনটেন্ট ও পরীক্ষায় অসৎ ব্যবহার নিষিদ্ধ। নিরাপত্তা শিক্ষা শুধু অনুমোদিত ও প্রতিরক্ষামূলক অনুশীলনের জন্য।"],
  ["ফাইল ও কপিরাইট", "নিজের বা অনুমতিপ্রাপ্ত ছবি, ভিডিও, অডিও ও নথি ব্যবহার করো। বেআইনি কপি বা অন্যের কপিরাইটযুক্ত গান ডাউনলোড বা পুনরায় হোস্ট করা যাবে না। Music provider-এর অনুমোদিত playback ও link-এর নিয়ম প্রযোজ্য। AI output ব্যবহারের আগে যথাযথতা ও ব্যবহারের অধিকার যাচাই করো।"],
  ["Credits, Coins ও Premium", "সাধারণ সুবিধায় Premium বাধ্যতামূলক নয়; বাস্তব chargeable AI ব্যবহার credits ব্যবহার করতে পারে। বর্তমান মূল্য ও package purchase screen-এ দেখানো হয়। Premium-only model access সার্ভারে যাচাই হয়। Coins ও credits client থেকে নিজের ইচ্ছায় বাড়ানো যায় না। পেমেন্ট review বা বিবাদে receiptসহ Admin-এর সঙ্গে যোগাযোগ করো; এই পাতায় স্বয়ংক্রিয় approval বা refund-এর প্রতিশ্রুতি নেই।"],
  ["শেখা ও প্রজেক্ট", "শিক্ষার বিষয়বস্তু সংরক্ষিত Class অনুযায়ী দেওয়া হয়। অসম্পূর্ণ বা AI-generated material-কে যাচাইকৃত সরকারি পাঠ্যবই হিসেবে ধরে নেবে না। Skill অনুশীলন চাকরি, আয়, পরীক্ষার ফল বা পেশাগত যোগ্যতার নিশ্চয়তা নয়।"],
  ["সামাজিক মাধ্যম", "Community-এর Follow লিংক সংশ্লিষ্ট platform খোলে; সেখানে নিজের অ্যাকাউন্ট দিয়ে Follow সম্পন্ন করতে হয়। এই অ্যাপ অন্য platform-এর follow state নিশ্চিত করতে পারে না। বাইরের সেবার নিয়ম ও গোপনীয়তা নীতি আলাদা।"],
  ["প্রাপ্যতা ও পরিবর্তন", "সেবা, AI model ও provider-এর প্রাপ্যতা পরিবর্তিত হতে পারে। সংযোগ, quota বা ডিভাইসের সীমাবদ্ধতায় কোনো সুবিধা কাজ না-ও করতে পারে। গুরুত্বপূর্ণ নিজের কাজের অনুমোদিত export বা backup রাখো। নিয়মের পরিবর্তন এই পাতায় প্রকাশ করা হবে।"],
  ["সহায়তা ও অভিযোগ", "অ্যাকাউন্ট, পেমেন্ট, কনটেন্ট বা privacy সমস্যায় নিচের Admin যোগাযোগ লিংক ব্যবহার করো। অভিযোগে প্রয়োজনীয় বিবরণ দাও, কিন্তু পাসওয়ার্ড বা গোপন চাবি পাঠাবে না।"],
] as const;

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  const Icon = privacy ? ShieldCheck : FileText;
  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-5">
        <Button asChild variant="ghost" size="icon"><Link to="/" aria-label="Back to SSC Master AI"><ArrowLeft className="h-5 w-5" /></Link></Button>
        <span className="font-bold">SSC Master AI</span>
      </div>
    </header>
    <article className="mx-auto max-w-3xl px-5 py-10">
      <Icon className="mb-4 h-8 w-8 text-primary" />
      <h1 className="text-3xl font-bold">{privacy ? "Privacy Policy" : "Terms & Conditions"}</h1>
      <p className="mt-3 text-sm text-muted-foreground">সর্বশেষ হালনাগাদ: ৫ ডিসেম্বর ২০২৬</p>
      <div className="mt-8 divide-y divide-border">
        {(privacy ? PRIVACY : TERMS).map(([title, text], index) => <section key={title} className="py-6 first:pt-0">
          <h2 className="mb-3 text-lg font-semibold">{index + 1}. {title}</h2>
          <p className="text-sm leading-7 text-muted-foreground">{text}</p>
        </section>)}
      </div>
      <footer className="mt-6 flex flex-wrap gap-3 border-t border-border pt-6">
        <Button asChild variant="outline"><Link to={privacy ? "/terms" : "/privacy-policy"}>{privacy ? "Terms & Conditions" : "Privacy Policy"}</Link></Button>
        <Button asChild><a href={adminWhatsAppUrl(COMMUNITY_LINKS.adminMessageDefault)} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Admin Support</a></Button>
      </footer>
    </article>
  </main>;
}