export type WordMiningVerb = {
  id: string;
  forms: [string, string, string, string, string, string];
  meaning: string;
  pronunciation: string;
};

type IrregularVerb = [string, string, string, string, string, string, string];

const irregularVerbs: IrregularVerb[] = [
  ["go", "went", "gone", "goes", "going", "যাওয়া", "গো"],
  ["be", "was / were", "been", "is", "being", "হওয়া; থাকা", "বি"],
  ["have", "had", "had", "has", "having", "থাকা; রাখা", "হ্যাভ"],
  ["do", "did", "done", "does", "doing", "করা", "ডু"],
  ["make", "made", "made", "makes", "making", "তৈরি করা", "মেইক"],
  ["take", "took", "taken", "takes", "taking", "নেওয়া", "টেইক"],
  ["come", "came", "come", "comes", "coming", "আসা", "কাম"],
  ["see", "saw", "seen", "sees", "seeing", "দেখা", "সি"],
  ["give", "gave", "given", "gives", "giving", "দেওয়া", "গিভ"],
  ["get", "got", "got", "gets", "getting", "পাওয়া; হওয়া", "গেট"],
  ["eat", "ate", "eaten", "eats", "eating", "খাওয়া", "ইট"],
  ["write", "wrote", "written", "writes", "writing", "লেখা", "রাইট"],
  ["read", "read", "read", "reads", "reading", "পড়া", "রিড"],
  ["speak", "spoke", "spoken", "speaks", "speaking", "কথা বলা", "স্পিক"],
  ["run", "ran", "run", "runs", "running", "দৌড়ানো", "রান"],
  ["know", "knew", "known", "knows", "knowing", "জানা", "নো"],
  ["find", "found", "found", "finds", "finding", "খুঁজে পাওয়া", "ফাইন্ড"],
  ["tell", "told", "told", "tells", "telling", "বলা; জানানো", "টেল"],
  ["say", "said", "said", "says", "saying", "বলা", "সে"],
  ["buy", "bought", "bought", "buys", "buying", "কেনা", "বাই"],
  ["bring", "brought", "brought", "brings", "bringing", "নিয়ে আসা", "ব্রিং"],
  ["begin", "began", "begun", "begins", "beginning", "শুরু করা", "বিগিন"],
  ["break", "broke", "broken", "breaks", "breaking", "ভাঙা", "ব্রেইক"],
  ["choose", "chose", "chosen", "chooses", "choosing", "বেছে নেওয়া", "চুজ"],
  ["drive", "drove", "driven", "drives", "driving", "গাড়ি চালানো", "ড্রাইভ"],
  ["drink", "drank", "drunk", "drinks", "drinking", "পান করা", "ড্রিংক"],
  ["fall", "fell", "fallen", "falls", "falling", "পড়ে যাওয়া", "ফল"],
  ["feel", "felt", "felt", "feels", "feeling", "অনুভব করা", "ফিল"],
  ["keep", "kept", "kept", "keeps", "keeping", "রাখা; চালিয়ে যাওয়া", "কিপ"],
  ["leave", "left", "left", "leaves", "leaving", "ছেড়ে যাওয়া", "লিভ"],
  ["meet", "met", "met", "meets", "meeting", "দেখা করা", "মিট"],
  ["pay", "paid", "paid", "pays", "paying", "পরিশোধ করা", "পে"],
  ["put", "put", "put", "puts", "putting", "রাখা; বসানো", "পুট"],
  ["send", "sent", "sent", "sends", "sending", "পাঠানো", "সেন্ড"],
  ["sit", "sat", "sat", "sits", "sitting", "বসা", "সিট"],
  ["sleep", "slept", "slept", "sleeps", "sleeping", "ঘুমানো", "স্লিপ"],
  ["stand", "stood", "stood", "stands", "standing", "দাঁড়ানো", "স্ট্যান্ড"],
  ["understand", "understood", "understood", "understands", "understanding", "বোঝা", "আন্ডারস্ট্যান্ড"],
  ["wear", "wore", "worn", "wears", "wearing", "পরা", "ওয়্যার"],
  ["win", "won", "won", "wins", "winning", "জেতা", "উইন"],
  ["build", "built", "built", "builds", "building", "নির্মাণ করা", "বিল্ড"],
  ["teach", "taught", "taught", "teaches", "teaching", "শেখানো", "টিচ"],
  ["catch", "caught", "caught", "catches", "catching", "ধরা", "ক্যাচ"],
  ["draw", "drew", "drawn", "draws", "drawing", "আঁকা", "ড্র"],
  ["hold", "held", "held", "holds", "holding", "ধরে রাখা", "হোল্ড"],
  ["hear", "heard", "heard", "hears", "hearing", "শোনা", "হিয়ার"],
  ["lose", "lost", "lost", "loses", "losing", "হারানো", "লুজ"],
  ["sell", "sold", "sold", "sells", "selling", "বিক্রি করা", "সেল"],
  ["spend", "spent", "spent", "spends", "spending", "ব্যয় করা; সময় কাটানো", "স্পেন্ড"],
  ["swim", "swam", "swum", "swims", "swimming", "সাঁতার কাটা", "সুইম"],
  ["throw", "threw", "thrown", "throws", "throwing", "ছোড়া", "থ্রো"],
  ["wake", "woke", "woken", "wakes", "waking", "জেগে ওঠা", "ওয়েইক"],
  ["bring", "brought", "brought", "brings", "bringing", "নিয়ে আসা", "ব্রিং"],
];

const regularVerbs: Array<[string, string, string]> = [
  ["accept", "গ্রহণ করা", "অ্যাকসেপ্ট"], ["add", "যোগ করা", "অ্যাড"], ["admire", "প্রশংসা করা", "অ্যাডমায়ার"],
  ["advise", "পরামর্শ দেওয়া", "অ্যাডভাইজ"], ["agree", "একমত হওয়া", "অ্যাগ্রি"], ["allow", "অনুমতি দেওয়া", "অ্যালাউ"],
  ["answer", "উত্তর দেওয়া", "আনসার"], ["appear", "দেখা দেওয়া", "অ্যাপিয়ার"], ["arrange", "সাজানো; ব্যবস্থা করা", "অ্যারেঞ্জ"],
  ["arrive", "পৌঁছানো", "অ্যারাইভ"], ["ask", "জিজ্ঞাসা করা", "আস্ক"], ["bake", "সেঁকা", "বেইক"],
  ["believe", "বিশ্বাস করা", "বিলিভ"], ["belong", "অন্তর্ভুক্ত হওয়া", "বিলং"], ["borrow", "ধার নেওয়া", "বরো"],
  ["brush", "ব্রাশ করা", "ব্রাশ"], ["call", "ডাকা; ফোন করা", "কল"], ["carry", "বহন করা", "ক্যারি"],
  ["change", "বদলানো", "চেইঞ্জ"], ["check", "যাচাই করা", "চেক"], ["clean", "পরিষ্কার করা", "ক্লিন"],
  ["climb", "ওঠা", "ক্লাইম্ব"], ["close", "বন্ধ করা", "ক্লোজ"], ["collect", "সংগ্রহ করা", "কালেক্ট"],
  ["compare", "তুলনা করা", "কমপেয়ার"], ["complain", "অভিযোগ করা", "কমপ্লেইন"], ["complete", "সম্পন্ন করা", "কমপ্লিট"],
  ["consider", "বিবেচনা করা", "কনসিডার"], ["continue", "চালিয়ে যাওয়া", "কন্টিনিউ"], ["cook", "রান্না করা", "কুক"],
  ["copy", "নকল করা; অনুলিপি করা", "কপি"], ["count", "গণনা করা", "কাউন্ট"], ["cover", "ঢেকে রাখা", "কভার"],
  ["create", "সৃষ্টি করা", "ক্রিয়েট"], ["cross", "পার হওয়া", "ক্রস"], ["dance", "নাচা", "ড্যান্স"],
  ["decide", "সিদ্ধান্ত নেওয়া", "ডিসাইড"], ["deliver", "পৌঁছে দেওয়া", "ডেলিভার"], ["depend", "নির্ভর করা", "ডিপেন্ড"],
  ["describe", "বর্ণনা করা", "ডিসক্রাইব"], ["develop", "বিকশিত করা", "ডেভেলপ"], ["discover", "আবিষ্কার করা", "ডিসকভার"],
  ["divide", "ভাগ করা", "ডিভাইড"], ["enjoy", "উপভোগ করা", "এনজয়"], ["explain", "ব্যাখ্যা করা", "এক্সপ্লেইন"],
  ["finish", "শেষ করা", "ফিনিশ"], ["follow", "অনুসরণ করা", "ফলো"], ["happen", "ঘটা", "হ্যাপন"],
  ["help", "সাহায্য করা", "হেল্প"], ["hope", "আশা করা", "হোপ"], ["improve", "উন্নতি করা", "ইমপ্রুভ"],
  ["include", "অন্তর্ভুক্ত করা", "ইনক্লুড"], ["invite", "আমন্ত্রণ জানানো", "ইনভাইট"], ["join", "যোগ দেওয়া", "জয়েন"],
  ["jump", "লাফ দেওয়া", "জাম্প"], ["laugh", "হাসা", "লাফ"], ["like", "পছন্দ করা", "লাইক"],
  ["listen", "মন দিয়ে শোনা", "লিসেন"], ["live", "বাস করা", "লিভ"], ["look", "তাকানো; দেখা", "লুক"],
  ["love", "ভালোবাসা", "লাভ"], ["manage", "পরিচালনা করা", "ম্যানেজ"], ["marry", "বিয়ে করা", "ম্যারি"],
  ["miss", "মিস করা", "মিস"], ["move", "সরানো; নড়া", "মুভ"], ["need", "প্রয়োজন হওয়া", "নিড"],
  ["offer", "প্রস্তাব করা", "অফার"], ["open", "খোলা", "ওপেন"], ["order", "আদেশ করা; অর্ডার করা", "অর্ডার"],
  ["paint", "রং করা", "পেইন্ট"], ["pass", "পাস করা; অতিক্রম করা", "পাস"], ["prepare", "প্রস্তুত করা", "প্রিপেয়ার"],
  ["promise", "প্রতিশ্রুতি দেওয়া", "প্রমিস"], ["protect", "রক্ষা করা", "প্রোটেক্ট"], ["pull", "টানা", "পুল"],
  ["push", "ঠেলা", "পুশ"], ["receive", "গ্রহণ করা", "রিসিভ"], ["remember", "মনে রাখা", "রিমেম্বার"],
  ["repeat", "পুনরাবৃত্তি করা", "রিপিট"], ["return", "ফিরে আসা; ফেরত দেওয়া", "রিটার্ন"], ["save", "সংরক্ষণ করা", "সেইভ"],
  ["seem", "মনে হওয়া", "সিম"], ["share", "ভাগ করে নেওয়া", "শেয়ার"], ["start", "শুরু করা", "স্টার্ট"],
  ["stay", "থাকা", "স্টে"], ["study", "পড়াশোনা করা", "স্টাডি"], ["suggest", "পরামর্শ দেওয়া", "সাজেস্ট"],
  ["talk", "কথা বলা", "টক"], ["try", "চেষ্টা করা", "ট্রাই"], ["use", "ব্যবহার করা", "ইউজ"],
  ["visit", "দেখতে যাওয়া; পরিদর্শন করা", "ভিজিট"], ["wait", "অপেক্ষা করা", "ওয়েইট"], ["walk", "হাঁটা", "ওয়াক"],
  ["want", "চাওয়া", "ওয়ান্ট"], ["wash", "ধোয়া", "ওয়াশ"], ["watch", "দেখা", "ওয়াচ"],
  ["work", "কাজ করা", "ওয়ার্ক"], ["worry", "চিন্তা করা", "ওয়ারি"], ["wish", "কামনা করা", "উইশ"],
  ["yell", "চিৎকার করা", "ইয়েল"], ["zip", "চেইন লাগানো", "জিপ"], ["act", "অভিনয় করা; কাজ করা", "অ্যাক্ট"],
  ["breathe", "শ্বাস নেওয়া", "ব্রিদ"], ["celebrate", "উদ্‌যাপন করা", "সেলিব্রেট"], ["cheer", "উৎসাহ দেওয়া", "চিয়ার"],
  ["clap", "তালি দেওয়া", "ক্ল্যাপ"], ["connect", "সংযুক্ত করা", "কানেক্ট"], ["correct", "সংশোধন করা", "কারেক্ট"],
  ["design", "নকশা করা", "ডিজাইন"], ["email", "ইমেইল করা", "ইমেইল"], ["enter", "প্রবেশ করা", "এন্টার"],
  ["escape", "পালানো", "এসকেইপ"], ["exercise", "ব্যায়াম করা", "এক্সারসাইজ"], ["expect", "আশা করা", "এক্সপেক্ট"],
  ["fill", "ভরা", "ফিল"], ["fix", "মেরামত করা", "ফিক্স"], ["greet", "অভিবাদন জানানো", "গ্রিট"],
  ["guess", "অনুমান করা", "গেস"], ["hurry", "তাড়াহুড়ো করা", "হারি"], ["identify", "শনাক্ত করা", "আইডেন্টিফাই"],
  ["invent", "উদ্ভাবন করা", "ইনভেন্ট"], ["knock", "কড়া নাড়া", "নক"], ["lock", "তালা দেওয়া", "লক"],
  ["measure", "মাপা", "মেজার"], ["notice", "লক্ষ্য করা", "নোটিস"], ["own", "মালিক হওয়া", "ওন"],
  ["pack", "গুছিয়ে রাখা", "প্যাক"], ["park", "গাড়ি রাখা", "পার্ক"], ["phone", "ফোন করা", "ফোন"],
  ["place", "রাখা; স্থাপন করা", "প্লেইস"], ["practice", "অনুশীলন করা", "প্র্যাকটিস"], ["print", "ছাপানো", "প্রিন্ট"],
  ["repair", "মেরামত করা", "রিপেয়ার"], ["rest", "বিশ্রাম নেওয়া", "রেস্ট"], ["smile", "হাসা", "স্মাইল"],
  ["solve", "সমাধান করা", "সলভ"], ["travel", "ভ্রমণ করা", "ট্রাভেল"], ["treat", "আচরণ করা; চিকিৎসা করা", "ট্রিট"],
  ["turn", "ঘোরা; ঘোরানো", "টার্ন"], ["unlock", "তালা খোলা", "আনলক"], ["volunteer", "স্বেচ্ছাসেবা করা", "ভলান্টিয়ার"],
  ["water", "পানি দেওয়া", "ওয়াটার"], ["welcome", "স্বাগত জানানো", "ওয়েলকাম"], ["whisper", "ফিসফিস করা", "হুইসপার"],
  ["wonder", "ভাবা; বিস্মিত হওয়া", "ওয়ান্ডার"], ["wrap", "মোড়ানো", "র‍্যাপ"], ["x-ray", "এক্স-রে করা", "এক্স-রে"],
  ["yawn", "হাই তোলা", "ইয়ন"], ["zoom", "জুম করা", "জুম"],
];

const doubleFinalVerbs = new Set(["clap", "zip"]);
const regularPast = (word: string) => word.endsWith("e") ? `${word}d` : /[^aeiou]y$/u.test(word) ? `${word.slice(0, -1)}ied` : doubleFinalVerbs.has(word) ? `${word}${word.slice(-1)}ed` : `${word}ed`;
const regularThird = (word: string) => word.endsWith("y") && /[^aeiou]y$/u.test(word) ? `${word.slice(0, -1)}ies` : /(?:s|sh|ch|x|z|o)$/u.test(word) ? `${word}es` : `${word}s`;
const regularIng = (word: string) => word.endsWith("ie") ? `${word.slice(0, -2)}ying` : word.endsWith("e") ? `${word.slice(0, -1)}ing` : doubleFinalVerbs.has(word) ? `${word}${word.slice(-1)}ing` : `${word}ing`;

const toRecord = ([base, past, participle, third, present, meaning, pronunciation]: IrregularVerb): WordMiningVerb => ({
  id: `verb-${base}`,
  forms: [base, base, past, participle, third, present],
  meaning,
  pronunciation,
});

const irregularRecords = irregularVerbs.map(toRecord);
const regularRecords = regularVerbs.map(([base, meaning, pronunciation]) => ({
  id: `verb-${base}`,
  forms: [base, base, regularPast(base), regularPast(base), regularThird(base), regularIng(base)] as WordMiningVerb["forms"],
  meaning,
  pronunciation,
}));

export const WORD_MINING_VERBS = [...new Map([...irregularRecords, ...regularRecords].map((verb) => [verb.id, verb])).values()]
  .sort((a, b) => a.forms[0].localeCompare(b.forms[0]));