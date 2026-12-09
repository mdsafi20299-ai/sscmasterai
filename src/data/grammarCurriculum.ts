import { WORD_MINING_VERBS } from "@/data/wordMiningVerbs";

export const GRAMMAR_RULES_PATH = "/word-mining?level=grammar&view=rules";
export type GrammarLesson = { id: string; title: string; structure: string; explanation: string; example: string; translation: string; mistake: string; question: string; answer: string };
export type GrammarSection = { id: string; title: string; lessons: GrammarLesson[] };
const lesson = (id: string, title: string, structure: string, explanation: string, example: string, translation: string, mistake: string, question: string, answer: string): GrammarLesson => ({ id, title, structure, explanation, example, translation, mistake, question, answer });
export const GRAMMAR_SECTIONS: GrammarSection[] = [
  { id: "clues", title: "With Clues", lessons: [
    lesson("clue-habit", "অভ্যাসের সংকেত", "Subject + V1 / V1+s/es", "Usually, often, every day নিয়মিত কাজ বোঝালে present simple হয়। he/she/it-এর পরে s/es বসে।", "She reads every day.", "সে প্রতিদিন পড়ে।", "She read every day লিখবে না, যদি বর্তমান অভ্যাস বোঝাও।", "He usually ___ (walk) to school.", "walks"),
    lesson("clue-now", "এখন চলছে", "Subject + am/is/are + V-ing", "Now, at the moment চলমান কাজের সংকেত; stative verb যেমন know সাধারণত continuous হয় না।", "They are playing now.", "তারা এখন খেলছে।", "They playing now-তে are বাদ পড়েছে।", "I ___ (write) a letter now.", "am writing"),
    lesson("clue-past", "অতীত সময়", "Subject + V2", "Yesterday, last week, ago দিয়ে শেষ হওয়া অতীত কাজ বোঝালে past simple ব্যবহার করো।", "We visited Dhaka yesterday.", "আমরা গতকাল ঢাকা গিয়েছিলাম।", "Yesterday-এর সঙ্গে have visited নয়।", "She ___ (go) home yesterday.", "went"),
    lesson("clue-perfect", "ইতিমধ্যে শেষ", "Subject + have/has + V3", "Already, just, yet দিয়ে বর্তমানের সঙ্গে সম্পর্কিত সম্পন্ন কাজ বোঝাতে present perfect ব্যবহৃত হয়। প্রসঙ্গ দেখে tense বেছে নাও।", "He has already finished the work.", "সে ইতিমধ্যে কাজটি শেষ করেছে।", "has finished-এর বদলে has finish ভুল।", "They have just ___ (arrive).", "arrived"),
    lesson("clue-word-bank", "শব্দের বাক্স থেকে উত্তর", "Clue → Part of speech → Meaning → Correct form", "প্রথমে পুরো বাক্য পড়ো, তারপর শূন্যস্থানে noun/verb/adjective/adverb কোনটি লাগবে বোঝো। শব্দের অর্থ মিলিয়ে প্রয়োজনীয় রূপ বসাও।", "Honesty is a great virtue.", "সততা একটি বড় গুণ।", "Subject হিসেবে honest নয়; noun honesty লাগে।", "Clues: honest, honesty. ___ is the best policy.", "Honesty"),
  ] },
  { id: "basic", title: "Basic Rules", lessons: [
    lesson("basic-subject", "Subject ও predicate", "Subject + Verb + Object / Complement", "বাক্যে কে কাজ করছে তা subject; verb কাজ বা অবস্থা বলে। সব বাক্যে object লাগে না।", "The baby sleeps.", "শিশুটি ঘুমায়।", "প্রতিটি বাক্যে object বসানোর দরকার নেই।", "The birds ___ (fly) in the sky.", "fly"),
    lesson("basic-agreement", "Subject–verb agreement", "Singular subject + singular verb", "Present simple-এ singular third-person subject-এর সঙ্গে s/es; plural subject-এর সঙ্গে base form।", "The boys play football.", "ছেলেরা ফুটবল খেলে।", "The boys plays ভুল।", "My sister ___ (study) English.", "studies"),
    lesson("basic-question", "প্রশ্নের গঠন", "Do/Does/Did + Subject + V1?", "Do/does/did-এর পরে মূল verb base form-এ থাকে। be verb-এর প্রশ্নে be সামনে আসে।", "Does he know the answer?", "সে কি উত্তর জানে?", "Does he knows ভুল।", "Did she ___ (come) yesterday?", "come"),
    lesson("basic-negative", "না-বোধক বাক্য", "Subject + do/does/did + not + V1", "সাধারণ verb-এর negative-এ auxiliary লাগে। auxiliary tense ও agreement বহন করে।", "He does not like tea.", "সে চা পছন্দ করে না।", "He does not likes ভুল।", "They did not ___ (finish) the task.", "finish"),
  ] },
  { id: "substitution", title: "Substitution Table", lessons: [
    lesson("substitution-present", "বাক্যের অংশ মেলানো", "Subject → Verb → Object → Extension", "একই সারির উপযুক্ত অংশ বেছে বাক্য তৈরি করো; subject বদলালে verb-এর agreement পরীক্ষা করো।", "She reads a book every morning.", "সে প্রতিদিন সকালে একটি বই পড়ে।", "She read a book every morning ভুল।", "She | reads / read | a book | every morning — সঠিক verb কোনটি?", "reads"),
    lesson("substitution-past", "অতীতের বাক্য তৈরি", "Subject → V2 → Object → Past time", "শেষে yesterday থাকলে সম্পন্ন অতীত কাজের জন্য V2 বেছে নাও।", "They visited the museum yesterday.", "তারা গতকাল জাদুঘর পরিদর্শন করেছিল।", "They visits ... yesterday ভুল।", "They | visit / visited | the museum | yesterday — সঠিক verb কোনটি?", "visited"),
    lesson("substitution-modal", "Modal দিয়ে বাক্য", "Subject → can/should/must → V1 → Extension", "Modal-এর পরে base verb ব্যবহার করো। can সামর্থ্য, should পরামর্শ, must বাধ্যবাধকতা বোঝায়।", "We should respect our teachers.", "আমাদের শিক্ষকদের সম্মান করা উচিত।", "should respects ভুল।", "We | should | respect / respected | our teachers — সঠিক রূপ কোনটি?", "respect"),
  ] },
  { id: "right-form", title: "Right Form of Verbs", lessons: [
    lesson("verb-modal", "Modal-এর পরে V1", "Modal + V1", "Can, could, may, might, must, should, will, would-এর পরে মূল verb-এর base form বসে।", "She can swim.", "সে সাঁতার কাটতে পারে।", "can swims ভুল।", "You must ___ (obey) the rules.", "obey"),
    lesson("verb-infinitive", "Infinitive", "to + V1", "Want, decide, hope-এর পরে to-infinitive বসতে পারে। তবে look forward to-এর to preposition, তার পরে -ing।", "I want to learn English.", "আমি ইংরেজি শিখতে চাই।", "want to learning ভুল।", "She decided to ___ (study).", "study"),
    lesson("verb-gerund", "Gerund", "enjoy / avoid / finish + V-ing", "Enjoy, avoid, finish-এর পরে verb ব্যবহার করলে -ing হয়। Preposition-এর পরেও সাধারণত -ing হয়।", "He enjoys reading.", "সে পড়তে উপভোগ করে।", "enjoys to read ভুল।", "She avoided ___ (answer) the question.", "answering"),
    lesson("verb-passive", "Passive-এর verb", "be + V3", "Passive voice-এ tense অনুযায়ী be-এর রূপ, তারপর past participle।", "The letter was written yesterday.", "চিঠিটি গতকাল লেখা হয়েছিল।", "was wrote ভুল।", "The work has been ___ (complete).", "completed"),
    lesson("verb-conditional", "First conditional", "If + present simple, will + V1", "বাস্তব ভবিষ্যৎ সম্ভাবনায় if-clause present simple, main clause will + base form হয়।", "If it rains, we will stay home.", "বৃষ্টি হলে আমরা বাড়িতে থাকব।", "এই গঠনে If it will rain ভুল।", "If he studies, he ___ (pass).", "will pass"),
    lesson("verb-second", "Second conditional", "If + past simple, would + V1", "বর্তমান/ভবিষ্যতের কাল্পনিক অবস্থায় past form ও would ব্যবহৃত হয়। আনুষ্ঠানিক ভাষায় If I were ব্যবহৃত হয়।", "If I were you, I would wait.", "আমি তোমার জায়গায় হলে অপেক্ষা করতাম।", "would waited ভুল।", "If I had time, I ___ (help) you.", "would help"),
    lesson("verb-third", "Third conditional", "If + had + V3, would have + V3", "অতীতে যা ঘটেনি, তার কাল্পনিক ফল বোঝায়।", "If she had studied, she would have passed.", "সে পড়লে পাস করত।", "would have pass ভুল।", "If he had left early, he would have ___ (arrive) on time.", "arrived"),
    lesson("verb-before", "অতীতের দুটি কাজ", "Earlier action: had + V3; later action: V2", "অতীতের একটি কাজ অন্যটির আগে সম্পন্ন বোঝাতে past perfect ব্যবহার করা যায়। ঘটনার ক্রম ও প্রসঙ্গ দেখো।", "The train had left before we arrived.", "আমরা পৌঁছানোর আগেই ট্রেন ছেড়ে গিয়েছিল।", "had leave ভুল।", "She had ___ (finish) before I arrived.", "finished"),
  ] },
  { id: "additional", title: "Additional Grammar", lessons: [
    lesson("extra-tense", "Tense", "Time + aspect → verb phrase", "Present, past, future এবং simple, continuous, perfect, perfect continuous মিলিয়ে ১২টি প্রচলিত গঠন হয়।", "I have been studying for two hours.", "আমি দুই ঘণ্টা ধরে পড়ছি।", "for-এর পরে সময়ের শুরু নয়; since Monday, for two days।", "She has been working ___ morning. (since/for)", "since"),
    lesson("extra-pos", "Parts of Speech", "Word's role → part of speech", "একই শব্দ প্রসঙ্গভেদে ভিন্ন পদ হতে পারে; noun নাম, verb কাজ/অবস্থা, adjective noun-এর গুণ, adverb verb/adjective/adverb-কে বর্ণনা করে।", "She sings beautifully.", "সে সুন্দরভাবে গান গায়।", "sings beautiful নয়; এখানে adverb লাগে।", "She speaks ___. (clear/clearly)", "clearly"),
    lesson("extra-article", "Articles", "a / an + singular countable noun; the + specific noun", "A/an বেছে নাও পরের উচ্চারণের প্রথম ধ্বনি দিয়ে, শুধু অক্ষর দিয়ে নয়। নির্দিষ্ট বোঝালে the।", "He is an honest man.", "তিনি একজন সৎ মানুষ।", "a honest নয়; h এখানে উচ্চারিত হয় না।", "She studies at ___ university. (a/an)", "a"),
    lesson("extra-preposition", "Prepositions", "at + point; on + day/date; in + month/year", "সময়ের সাধারণ নিয়ম: at 5 pm, on Monday, in July। বিশেষ ব্যবহারে প্রসঙ্গ অনুযায়ী preposition শিখতে হয়।", "We meet on Friday.", "আমরা শুক্রবার দেখা করি।", "in Friday ভুল।", "The class begins ___ 9 am.", "at"),
    lesson("extra-voice", "Voice Change", "Object → subject + be + V3 (+ by agent)", "সাধারণত transitive verb-এর active বাক্য passive করা যায়। নতুন subject অনুযায়ী be-এর রূপ ঠিক করো।", "Rice is eaten by them.", "তাদের দ্বারা ভাত খাওয়া হয়।", "They sleep-কে object ছাড়া এভাবে passive করা যায় না।", "They write letters. → Letters are ___ by them.", "written"),
    lesson("extra-narration", "Narration", "Reporting verb + reported clause", "অতীত reporting verb-এ প্রায়ই tense backshift হয়; pronoun ও সময়ের শব্দ প্রসঙ্গমতো বদলায়। চিরসত্যে backshift সবসময় দরকার নয়।", "He said that he was tired.", "সে বলেছিল যে সে ক্লান্ত ছিল।", "প্রসঙ্গ না দেখে সব I-কে he বানানো যাবে না।", "He said, ‘I am busy.’ → He said that he ___ busy.", "was"),
    lesson("extra-transformation", "Transformation of Sentences", "Meaning unchanged → structure changed", "অর্থ অক্ষত রেখে simple/complex/compound বা তুলনার গঠন বদলাও। too ... to-কে so ... that ... cannot দিয়ে প্রকাশ করা যায়।", "He is so weak that he cannot walk.", "সে এত দুর্বল যে হাঁটতে পারে না।", "cannot বাদ দিলে মূল অর্থ বদলে যায়।", "He is too weak to walk. → He is so weak that he ___ walk.", "cannot"),
    lesson("extra-completing", "Completing Sentences", "Clause + appropriate dependent clause", "অসম্পূর্ণ অংশের conjunction, tense ও অর্থ দেখে বাক্য শেষ করো। although-এর সঙ্গে একই গঠনে but বসিও না।", "Although he is poor, he is honest.", "সে দরিদ্র হলেও সৎ।", "Although ... but একই বাক্যের এই গঠনে ভুল।", "Although it was raining, we ___ (continue) working.", "continued"),
    lesson("extra-connectors", "Connectors", "Cause: because; result: so; contrast: but", "বাক্যের সম্পর্ক বুঝে connector বেছে নাও; because কারণ, so ফল, but বিপরীত তথ্য যোগ করে।", "I stayed home because I was ill.", "অসুস্থ ছিলাম বলে বাড়িতে ছিলাম।", "because ... so একসঙ্গে অকারণে ব্যবহার নয়।", "He was tired, ___ he went to bed early. (so/but)", "so"),
    lesson("extra-tag", "Tag Questions", "Positive statement → negative tag", "Auxiliary ও subject pronoun মিলাও। সাধারণ positive বাক্যে negative tag, negative বাক্যে positive tag; বিশেষ ব্যতিক্রম আলাদা শিখতে হয়।", "She is a student, isn't she?", "সে একজন শিক্ষার্থী, তাই না?", "isn't he নয়, subject she।", "They don't play, ___?", "do they"),
    lesson("extra-modifier", "Modifiers", "Modifier placed near the word it describes", "বর্ণনাকারী অংশ ঠিক শব্দের কাছে রাখো; participle phrase-এর কর্তা main clause-এর কর্তার সঙ্গে মিলতে হবে।", "Walking home, I saw a bird.", "বাড়ি যাওয়ার পথে আমি একটি পাখি দেখলাম।", "Walking home, a bird was seen by me-তে কর্তা বিভ্রান্তিকর।", "She is a ___ student. (careful/carefully)", "careful"),
    lesson("extra-correction", "Sentence Correction", "Check agreement → tense → form → meaning", "প্রথমে subject ও verb, তারপর tense, article, preposition ও শব্দের রূপ দেখো।", "He does not know me.", "সে আমাকে চেনে না।", "He does not knows me ভুল।", "Correct: She don't like coffee. → She ___ like coffee.", "doesn't"),
    lesson("extra-punctuation", "Punctuation", "Sentence starts with capital; ends with . / ? / !", "প্রশ্নে question mark, বক্তব্যে full stop; সরাসরি উক্তিতে quotation mark। Apostrophe মালিকানা বা contraction বোঝায়।", "Where are you going?", "তুমি কোথায় যাচ্ছ?", "Question-এর শেষে full stop নয়।", "Where do you live___ (শেষ চিহ্ন)", "?"),
    lesson("extra-word-form", "Appropriate Forms of Words", "Noun / adjective / adverb chosen by position", "পদের চাহিদা দেখে root word বদলাও: success (noun), successful (adjective), successfully (adverb)।", "She completed the task successfully.", "সে সফলভাবে কাজটি শেষ করেছে।", "completed ... successful নয়; এখানে adverb।", "He is a ___ writer. (success)", "successful"),
  ] },
];

export const SUBSTITUTION_ROWS = [
  ["She", "reads", "a book", "every morning"],
  ["They", "visited", "the museum", "yesterday"],
  ["We", "should respect", "our teachers", "at all times"],
];
export const VERB_FORM_LABELS = ["Base Form (V1)", "Third Person (s/es)", "Past Form (V2)", "Past Participle (V3)", "-ing Form"] as const;
export function getGrammarVerbForms(verb: (typeof WORD_MINING_VERBS)[number]) {
  const indices = [1, 4, 2, 3, 5] as const;
  const goMeanings = ["যাওয়া", "যায়", "গেল / গিয়েছিল", "গিয়েছে / যাওয়া হয়েছে", "যাচ্ছে / যাওয়া"];
  return indices.map((index, position) => ({ label: VERB_FORM_LABELS[position], word: verb.forms[index], meaning: verb.id === "verb-go" ? goMeanings[position] : verb.meaning }));
}
export function isGrammarPracticeCorrect(answer: string, expected: string) {
  const normalize = (value: string) => value.trim().toLocaleLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  return normalize(answer) === normalize(expected);
}
