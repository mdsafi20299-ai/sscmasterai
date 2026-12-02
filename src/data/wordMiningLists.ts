export type WordPair = { word: string; meaning: string };

const pairs = (rows: string): WordPair[] => rows.trim().split("\n").map((line) => {
  const [word, meaning] = line.split("|").map((part) => part.trim());
  return { word, meaning };
});

export const BASIC_WORD_LIST = pairs(`
I|আমি
You|তুমি; আপনি
We|আমরা
They|তারা
He|সে (ছেলে)
She|সে (মেয়ে)
It|এটা
Me|আমাকে
Him|তাকে (ছেলে)
Her|তাকে; তার (মেয়ে)
Us|আমাদেরকে
Them|তাদেরকে
My|আমার
Our|আমাদের
Your|তোমার; আপনার
His|তার (ছেলে)
Their|তাদের
Its|এর
This|এটি
That|ওটি
These|এগুলো
Those|ওগুলো
Who|কে
What|কী
Which|কোনটি
Where|কোথায়
When|কখন
Why|কেন
How|কীভাবে
Is|হয় (একবচন)
Am|হই (I-এর সাথে)
Are|হও; হয় (বহুবচন)
Was|ছিল (একবচন)
Were|ছিল (বহুবচন)
Be|হওয়া
Have|আছে; রাখা
Has|আছে (একবচন)
Had|ছিল; রেখেছিল
Do|করা
Does|করে (একবচন)
Did|করেছিল
Can|পারা
Could|পারত
Will|করবে
Would|করত
Shall|করব
Should|উচিত
May|হতে পারে; অনুমতি
Might|হয়তো
Must|অবশ্যই
Not|না
No|না; কোনো নয়
Yes|হ্যাঁ
And|এবং
Or|অথবা
But|কিন্তু
If|যদি
Because|কারণ
So|তাই
Very|খুব
In|মধ্যে
On|উপরে
At|এ; তে
To|প্রতি; কাছে
For|জন্য
From|থেকে
With|সাথে
Of|এর
By|দ্বারা; পাশে
Go|যাওয়া
Come|আসা
Eat|খাওয়া
Drink|পান করা
Read|পড়া
Write|লেখা
See|দেখা
Know|জানা
Want|চাওয়া
Like|পছন্দ করা
Good|ভালো
Bad|খারাপ
`);

export const USEFUL_WORD_LIST = pairs(`
Please|দয়া করে
Thank you|ধন্যবাদ
Sorry|দুঃখিত
Excuse me|শুনছেন / মাফ করবেন
Help|সাহায্য
Wait|অপেক্ষা করো
Again|আবার
Always|সবসময়
Sometimes|মাঝে মাঝে
Never|কখনো না
Today|আজ
Tomorrow|আগামীকাল
Yesterday|গতকাল
Morning|সকাল
Night|রাত
Early|তাড়াতাড়ি
Late|দেরি
Already|ইতিমধ্যে
Still|এখনো
Maybe|হয়তো
Sure|অবশ্যই
Ready|প্রস্তুত
Busy|ব্যস্ত
Free|অবসর; বিনামূল্যে
Easy|সহজ
Difficult|কঠিন
Important|গুরুত্বপূর্ণ
Problem|সমস্যা
Answer|উত্তর
Question|প্রশ্ন
Understand|বোঝা
Remember|মনে রাখা
Forget|ভুলে যাওয়া
Try|চেষ্টা করা
Need|প্রয়োজন
Buy|কেনা
Pay|পরিশোধ করা
Price|দাম
Cheap|সস্তা
Expensive|দামি
Open|খোলা
Close|বন্ধ করা
Start|শুরু করা
Finish|শেষ করা
Call|ফোন করা; ডাকা
Message|বার্তা
Meet|দেখা করা
Friend|বন্ধু
Family|পরিবার
Work|কাজ
Study|পড়াশোনা
Exam|পরীক্ষা
Hungry|ক্ষুধার্ত
Tired|ক্লান্ত
Happy|খুশি
Sad|দুঃখিত; মন খারাপ
Angry|রাগান্বিত
Hurry|তাড়াহুড়া
Careful|সাবধান
Welcome|স্বাগতম
`);

export const ADVANCE_WORD_LIST = pairs(`
Abundant|প্রচুর
Accumulate|জমা করা
Adequate|যথেষ্ট
Advocate|সমর্থন করা; সমর্থক
Ambiguous|দ্ব্যর্থক; অস্পষ্ট
Analyse|বিশ্লেষণ করা
Anticipate|আগে থেকে অনুমান করা
Arbitrary|খেয়ালখুশিমতো
Beneficial|উপকারী
Coherent|সুসংগত
Comprehensive|ব্যাপক; পূর্ণাঙ্গ
Consequence|পরিণাম
Considerable|উল্লেখযোগ্য
Contemporary|সমসাময়িক
Controversial|বিতর্কিত
Crucial|অত্যন্ত গুরুত্বপূর্ণ
Decline|হ্রাস পাওয়া
Deteriorate|অবনতি হওয়া
Detrimental|ক্ষতিকর
Diminish|কমে যাওয়া
Disparity|বৈষম্য
Diverse|বৈচিত্র্যময়
Eliminate|দূর করা
Emphasise|জোর দেওয়া
Enhance|উন্নত করা
Evaluate|মূল্যায়ন করা
Evident|স্পষ্ট
Exacerbate|আরও খারাপ করা
Facilitate|সহজ করা
Feasible|বাস্তবায়নযোগ্য
Fluctuate|ওঠানামা করা
Fundamental|মৌলিক
Hypothesis|অনুমান; প্রকল্প
Implement|বাস্তবায়ন করা
Implication|অন্তর্নিহিত প্রভাব
Inevitable|অনিবার্য
Innovative|উদ্ভাবনী
Mitigate|প্রশমিত করা
Notion|ধারণা
Obsolete|অপ্রচলিত
Paramount|সর্বোচ্চ গুরুত্বপূর্ণ
Perceive|উপলব্ধি করা
Phenomenon|ঘটনা; প্রপঞ্চ
Predominantly|প্রধানত
Prevalent|ব্যাপকভাবে প্রচলিত
Profound|গভীর
Prominent|বিশিষ্ট
Rapid|দ্রুত
Reluctant|অনিচ্ছুক
Scrutinise|খুঁটিয়ে দেখা
Significant|উল্লেখযোগ্য
Substantial|বিশাল; যথেষ্ট
Sustainable|টেকসই
Tendency|প্রবণতা
Ubiquitous|সর্বত্র বিদ্যমান
Undermine|দুর্বল করা
Unprecedented|নজিরবিহীন
Viable|কার্যকর; টেকসই
Vulnerable|ঝুঁকিপূর্ণ
Widespread|ব্যাপক
`);

export const GRAMMAR_LIST = pairs(`
Noun|বিশেষ্য — কোনো ব্যক্তি, বস্তু বা স্থানের নাম (Rahim, Dhaka, book)
Pronoun|সর্বনাম — Noun-এর বদলে বসে (he, she, they)
Adjective|বিশেষণ — Noun-এর গুণ বোঝায় (good, tall, red)
Verb|ক্রিয়া — কাজ বোঝায় (go, eat, read)
Adverb|ক্রিয়া বিশেষণ — Verb-এর ধরন বোঝায় (quickly, well)
Preposition|পদান্বয়ী অব্যয় — সম্পর্ক বোঝায় (in, on, at, to)
Conjunction|সংযোজক — শব্দ বা বাক্য যুক্ত করে (and, but, or)
Interjection|আবেগসূচক — আবেগ প্রকাশ করে (Alas! Hurrah!)
Article|a / an / the — a, an অনির্দিষ্ট; the নির্দিষ্ট
Present Indefinite|Sub + V1 (s/es) — He reads a book.
Present Continuous|Sub + am/is/are + V-ing — He is reading.
Present Perfect|Sub + have/has + V3 — He has read the book.
Present Perfect Continuous|Sub + have/has been + V-ing — He has been reading for an hour.
Past Indefinite|Sub + V2 — He read a book.
Past Continuous|Sub + was/were + V-ing — He was reading.
Past Perfect|Sub + had + V3 — He had read the book.
Past Perfect Continuous|Sub + had been + V-ing — He had been reading.
Future Indefinite|Sub + shall/will + V1 — He will read.
Future Continuous|Sub + shall/will be + V-ing — He will be reading.
Future Perfect|Sub + shall/will have + V3 — He will have read.
Future Perfect Continuous|Sub + shall/will have been + V-ing — He will have been reading.
Active to Passive|Object + be + V3 + by + Subject — Rahim writes a letter → A letter is written by Rahim.
Direct to Indirect|reporting verb অনুযায়ী tense ও pronoun বদলায় — He said, "I am ill." → He said that he was ill.
Subject-Verb Agreement|Singular subject-এ singular verb — She goes; They go.
Right Form of Verbs|Tense ও subject দেখে verb-এর সঠিক রূপ বসাও — He (go) yesterday → went.
Modal Verbs|can, could, may, might, must, should — পরে সবসময় V1 বসে।
Degree of Comparison|Positive, Comparative, Superlative — good, better, best.
Sentence (Assertive)|সাধারণ বিবৃতি — I like tea.
Sentence (Interrogative)|প্রশ্নবোধক — Do you like tea?
Sentence (Imperative)|আদেশ / অনুরোধ — Please sit down.
Sentence (Exclamatory)|বিস্ময়সূচক — What a beautiful day!
Conditional (If)|If + present, will + V1 — If you study, you will pass.
Gerund|V-ing যখন Noun-এর কাজ করে — Swimming is good exercise.
Infinitive|to + V1 — I want to learn.
Participle|V-ing / V3 যখন Adjective-এর কাজ করে — a broken glass.
Tag Question|বাক্যের শেষে ছোট প্রশ্ন — He is a student, isn't he?
`);
