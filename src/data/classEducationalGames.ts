export type ClassGameQuestion = { prompt: string; choices: string[]; answer: string; explanation: string };
type QuestionTuple = [prompt: string, choices: string[], answer: string, explanation: string];
export type ClassEducationalGame = {
  id: string;
  classLevel: number;
  subject: string;
  title: string;
  description: string;
  emoji: string;
  questions: ClassGameQuestion[];
};

const makeMathQuestions = (grade: number): ClassGameQuestion[] => {
  const base = grade <= 2 ? grade + 2 : grade <= 5 ? grade * 3 : grade * 7;
  return Array.from({ length: 5 }, (_, index) => {
    const a = base + index + 2;
    const b = grade <= 2 ? index + 1 : grade <= 5 ? index + 2 : index + 3;
    const answer = a + b;
    return { prompt: `${a} + ${b} = কত?`, choices: [String(answer + 1), String(answer), String(Math.max(0, answer - 2))], answer: String(answer), explanation: `${a} এর সঙ্গে ${b} যোগ করলে ${answer} হয়।` };
  });
};

const makeScienceQuestions = (grade: number): ClassGameQuestion[] => {
  const early = grade <= 5;
  const middle = grade <= 8;
  const bank: QuestionTuple[] = early ? [
    ["গাছের কোন অংশ মাটি থেকে পানি নেয়?", ["মূল", "ফুল", "ফল"], "মূল", "মূল মাটি থেকে পানি শোষণ করে।"],
    ["দিনে আলো ও তাপের প্রধান উৎস কোনটি?", ["সূর্য", "চাঁদ", "তারা"], "সূর্য", "সূর্য পৃথিবীর আলো ও তাপের প্রধান উৎস।"],
    ["কোন প্রাণী দুধ দেয়?", ["গরু", "কাক", "মাছ"], "গরু", "গরু একটি স্তন্যপায়ী প্রাণী।"],
    ["মানুষ শ্বাস নিতে কোন গ্যাস ব্যবহার করে?", ["অক্সিজেন", "হিলিয়াম", "নিয়ন"], "অক্সিজেন", "মানুষ শ্বাস-প্রশ্বাসে অক্সিজেন গ্রহণ করে।"],
    ["বরফ গলে কী হয়?", ["পানি", "বালি", "ধোঁয়া"], "পানি", "বরফ হলো পানির কঠিন অবস্থা।"],
  ] : middle ? [
    ["বল প্রয়োগে বস্তুর কী পরিবর্তন হতে পারে?", ["গতি বা আকৃতি", "রং সবসময়", "ভর সবসময়"], "গতি বা আকৃতি", "বল বস্তুর গতি বা আকৃতি বদলাতে পারে।"],
    ["পানির রাসায়নিক সংকেত কী?", ["H₂O", "CO₂", "O₂"], "H₂O", "পানির অণুতে দুই হাইড্রোজেন ও এক অক্সিজেন থাকে।"],
    ["উদ্ভিদ খাদ্য তৈরি করে কোন প্রক্রিয়ায়?", ["সালোকসংশ্লেষণ", "বাষ্পীভবন", "ঘনীভবন"], "সালোকসংশ্লেষণ", "উদ্ভিদ আলো ব্যবহার করে খাদ্য তৈরি করে।"],
    ["পৃথিবীকে ঘিরে থাকা গ্যাসের স্তর কী?", ["বায়ুমণ্ডল", "শিলামণ্ডল", "জলমণ্ডল"], "বায়ুমণ্ডল", "বায়ুমণ্ডল পৃথিবীকে ঘিরে আছে।"],
    ["অম্লের pH সাধারণত কতের কম?", ["৭", "১০", "১৪"], "৭", "সাধারণভাবে pH ৭-এর কম হলে দ্রবণ অম্লীয়।"],
  ] : [
    ["বেগের SI একক কোনটি?", ["m/s", "kg", "N"], "m/s", "বেগের SI একক মিটার প্রতি সেকেন্ড।"],
    ["নিউটনের দ্বিতীয় সূত্রের গাণিতিক রূপ কোনটি?", ["F = ma", "V = IR", "P = VI"], "F = ma", "বল = ভর × ত্বরণ।"],
    ["পারমাণবিক সংখ্যা কী নির্দেশ করে?", ["প্রোটন সংখ্যা", "নিউট্রন সংখ্যা", "অরবিট সংখ্যা"], "প্রোটন সংখ্যা", "পারমাণবিক সংখ্যা নিউক্লিয়াসের প্রোটন সংখ্যা।"],
    ["NaCl কোন ধরনের যৌগ?", ["আয়নিক", "সমযোজী", "ধাতব"], "আয়নিক", "সোডিয়াম ক্লোরাইড একটি আয়নিক যৌগ।"],
    ["কোষের শক্তিঘর বলা হয় কাকে?", ["মাইটোকন্ড্রিয়া", "নিউক্লিয়াস", "রাইবোজোম"], "মাইটোকন্ড্রিয়া", "মাইটোকন্ড্রিয়া কোষে ATP উৎপাদনে গুরুত্বপূর্ণ।"],
  ];
  return bank.map(([prompt, choices, answer, explanation]) => ({ prompt, choices, answer, explanation }));
};



const makePhysicsQuestions = (grade: number): ClassGameQuestion[] => {
  const bank = grade <= 8 ? [
    { prompt: "বল প্রয়োগে বস্তুর কী পরিবর্তন হতে পারে?", choices: ["গতি বা আকৃতি", "শুধু রং", "শুধু গন্ধ"], answer: "গতি বা আকৃতি", explanation: "বল বস্তুর গতি বা আকৃতি বদলাতে পারে।" },
    { prompt: "আলোর প্রতিফলনে কী ঘটে?", choices: ["আলো ফিরে আসে", "আলো শব্দ হয়", "আলো জমে যায়"], answer: "আলো ফিরে আসে", explanation: "প্রতিফলনে আলো পৃষ্ঠ থেকে ফিরে আসে।" },
    { prompt: "শব্দ চলাচলের জন্য কী প্রয়োজন?", choices: ["মাধ্যম", "শুধু অন্ধকার", "কোনোটিই নয়"], answer: "মাধ্যম", explanation: "শব্দ চলাচলের জন্য বস্তুগত মাধ্যম প্রয়োজন।" },
    { prompt: "তাপ পেলে বরফ কী হয়?", choices: ["গলে যায়", "পাথর হয়", "চুম্বক হয়"], answer: "গলে যায়", explanation: "বরফ গলে পানিতে পরিণত হয়।" },
    { prompt: "বিদ্যুৎ বর্তনীতে সুইচের কাজ কী?", choices: ["প্রবাহ চালু বা বন্ধ", "পানি ঠান্ডা", "শব্দ বাড়ানো"], answer: "প্রবাহ চালু বা বন্ধ", explanation: "সুইচ বর্তনী খুলে বা বন্ধ করে।" },
  ] : [
    { prompt: "বেগের SI একক কোনটি?", choices: ["m/s", "kg", "N"], answer: "m/s", explanation: "বেগের SI একক মিটার প্রতি সেকেন্ড।" },
    { prompt: "নিউটনের দ্বিতীয় সূত্র কোনটি?", choices: ["F = ma", "V = IR", "P = VI"], answer: "F = ma", explanation: "বল = ভর × ত্বরণ।" },
    { prompt: "ওহমের সূত্র কোনটি?", choices: ["V = IR", "F = ma", "E = mc²"], answer: "V = IR", explanation: "বিভব পার্থক্য = প্রবাহ × রোধ।" },
    { prompt: "ক্ষমতার SI একক কোনটি?", choices: ["Watt", "Joule", "Newton"], answer: "Watt", explanation: "ক্ষমতার SI একক ওয়াট।" },
    { prompt: "আলোর বেগ সবচেয়ে বেশি কোথায়?", choices: ["শূন্যস্থানে", "পানিতে", "কাঁচে"], answer: "শূন্যস্থানে", explanation: "শূন্যস্থানে আলোর বেগ সর্বাধিক।" },
  ];
  return bank;
};

const makeChemistryQuestions = (grade: number): ClassGameQuestion[] => {
  const bank = grade <= 8 ? [
    { prompt: "পানির রাসায়নিক সংকেত কী?", choices: ["H₂O", "CO₂", "O₂"], answer: "H₂O", explanation: "পানিতে দুই হাইড্রোজেন ও এক অক্সিজেন থাকে।" },
    { prompt: "নিচের কোনটি মৌল?", choices: ["অক্সিজেন", "পানি", "লবণ পানি"], answer: "অক্সিজেন", explanation: "অক্সিজেন একটি মৌল।" },
    { prompt: "কঠিন পদার্থের কণাগুলো কেমন থাকে?", choices: ["ঘনভাবে সাজানো", "অনেক দূরে", "কোনো কণা নেই"], answer: "ঘনভাবে সাজানো", explanation: "কঠিন পদার্থে কণাগুলো কাছাকাছি থাকে।" },
    { prompt: "সাধারণ খাবার লবণের নাম কী?", choices: ["সোডিয়াম ক্লোরাইড", "অক্সিজেন", "পানি"], answer: "সোডিয়াম ক্লোরাইড", explanation: "খাবার লবণের রাসায়নিক নাম সোডিয়াম ক্লোরাইড।" },
    { prompt: "লোহায় মরিচা ধরতে কী প্রয়োজন?", choices: ["অক্সিজেন ও আর্দ্রতা", "শুধু আলো", "শুধু শব্দ"], answer: "অক্সিজেন ও আর্দ্রতা", explanation: "লোহা অক্সিজেন ও পানির উপস্থিতিতে মরিচা ধরে।" },
  ] : [
    { prompt: "পারমাণবিক সংখ্যা কী নির্দেশ করে?", choices: ["প্রোটন সংখ্যা", "নিউট্রন সংখ্যা", "অরবিট সংখ্যা"], answer: "প্রোটন সংখ্যা", explanation: "পারমাণবিক সংখ্যা নিউক্লিয়াসের প্রোটন সংখ্যা।" },
    { prompt: "NaCl কোন ধরনের যৌগ?", choices: ["আয়নিক", "সমযোজী", "ধাতব"], answer: "আয়নিক", explanation: "সোডিয়াম ক্লোরাইড একটি আয়নিক যৌগ।" },
    { prompt: "অম্লীয় দ্রবণের pH সাধারণত কত?", choices: ["৭-এর কম", "৭-এর বেশি", "ঠিক ১৪"], answer: "৭-এর কম", explanation: "pH ৭-এর কম হলে দ্রবণ অম্লীয়।" },
    { prompt: "সমযোজী বন্ধনে কী ভাগাভাগি হয়?", choices: ["ইলেকট্রন জোড়া", "প্রোটন", "নিউট্রন"], answer: "ইলেকট্রন জোড়া", explanation: "সমযোজী বন্ধনে পরমাণু ইলেকট্রন জোড়া ভাগ করে।" },
    { prompt: "একই গ্রুপের মৌলগুলোর কী মিল থাকে?", choices: ["যোজ্যতা ইলেকট্রন", "ভর সবসময় সমান", "নিউট্রন সবসময় সমান"], answer: "যোজ্যতা ইলেকট্রন", explanation: "একই গ্রুপের মৌলগুলোর যোজ্যতা ইলেকট্রন সাধারণত সমান।" },
  ];
  return bank;
};

const makeLanguageQuestions = (grade: number): ClassGameQuestion[] => {
  const bank: QuestionTuple[] = grade <= 3 ? [
    ["Which is a vowel?", ["A", "B", "C"], "A", "A is a vowel."],
    ["Choose the plural of cat.", ["cats", "cates", "cat"], "cats", "Most nouns form a plural by adding s."],
    ["Which word names an animal?", ["tiger", "table", "blue"], "tiger", "Tiger is an animal."],
    ["Choose the opposite of hot.", ["cold", "warm", "heat"], "cold", "Cold is the opposite of hot."],
    ["Complete: I ___ a student.", ["am", "is", "are"], "am", "Use am with I."],
  ] : [
    ["Choose the correct verb: She ___ to school.", ["goes", "go", "going"], "goes", "Use goes with she in the present simple."],
    ["Choose the synonym of happy.", ["glad", "angry", "tired"], "glad", "Glad means happy."],
    ["Which is a preposition?", ["under", "quickly", "beautiful"], "under", "Under shows a position or relationship."],
    ["Choose the correct article: ___ apple.", ["An", "A", "Thee"], "An", "Use an before a vowel sound."],
    ["Choose the past form of write.", ["wrote", "written", "writing"], "wrote", "Wrote is the simple past form."],
  ];
  return bank.map(([prompt, choices, answer, explanation]) => ({ prompt, choices, answer, explanation }));
};

const makeBanglaQuestions = (grade: number): ClassGameQuestion[] => {
  const bank: QuestionTuple[] = grade <= 3 ? [
    ["কোনটি স্বরবর্ণ?", ["অ", "ক", "ম"], "অ", "অ বাংলা স্বরবর্ণ।"],
    ["‘মা’ শব্দে কয়টি বর্ণ?", ["২", "৩", "৪"], "২", "ম + আ-কার মিলে মা।"],
    ["কোনটি ফল?", ["আম", "কলম", "খাতা"], "আম", "আম একটি ফল।"],
    ["‘দিন’-এর বিপরীত শব্দ কী?", ["রাত", "সকাল", "আলো"], "রাত", "দিনের বিপরীত রাত।"],
    ["কোনটি প্রাণীর নাম?", ["বাঘ", "বই", "ঘর"], "বাঘ", "বাঘ একটি প্রাণী।"],
  ] : [
    ["‘সুন্দর’-এর সমার্থক শব্দ কোনটি?", ["মনোরম", "কঠিন", "অন্ধকার"], "মনোরম", "মনোরম শব্দটি সুন্দর অর্থে ব্যবহৃত হয়।"],
    ["‘উন্নতি’-এর বিপরীত শব্দ কী?", ["অবনতি", "অগ্রগতি", "সমৃদ্ধি"], "অবনতি", "অবনতি হলো উন্নতির বিপরীত।"],
    ["কোনটি শুদ্ধ বানান?", ["পৃথিবী", "পিথিবী", "পৃথিবি"], "পৃথিবী", "শুদ্ধ বানান পৃথিবী।"],
    ["‘সে বই পড়ে’—ক্রিয়া কোনটি?", ["পড়ে", "সে", "বই"], "পড়ে", "পড়ে কাজ বোঝায়, তাই এটি ক্রিয়া।"],
    ["‘নীল আকাশ’—বিশেষণ কোনটি?", ["নীল", "আকাশ", "দুটিই"], "নীল", "নীল আকাশের গুণ প্রকাশ করছে।"],
  ];
  return bank.map(([prompt, choices, answer, explanation]) => ({ prompt, choices, answer, explanation }));
};

const makeLogicQuestions = (grade: number): ClassGameQuestion[] => Array.from({ length: 5 }, (_, index) => {
  const start = grade <= 3 ? index + 1 : grade * (index + 1);
  const answer = start * 2;
  return { prompt: `ধারাটি সম্পূর্ণ করো: ${start}, ${answer}, ${answer * 2}, ?`, choices: [String(answer * 3), String(answer * 4), String(answer + 2)], answer: String(answer * 4), explanation: "প্রতিটি ধাপে সংখ্যা দ্বিগুণ হচ্ছে।" };
});

const makeDigitalQuestions = (grade: number): ClassGameQuestion[] => {
  const bank: QuestionTuple[] = grade <= 5 ? [
    ["কম্পিউটারে লেখা টাইপ করতে কোনটি কাজে লাগে?", ["Keyboard", "Speaker", "Monitor"], "Keyboard", "Keyboard দিয়ে লেখা টাইপ করা হয়।"],
    ["কম্পিউটারের পর্দাকে কী বলে?", ["Monitor", "Mouse", "Printer"], "Monitor", "Monitor-এ ছবি ও লেখা দেখা যায়।"],
    ["অনলাইনে নিজের পাসওয়ার্ড কাকে বলা উচিত?", ["কাউকে নয়", "অচেনা বন্ধুকে", "সবাইকে"], "কাউকে নয়", "পাসওয়ার্ড ব্যক্তিগত ও গোপন রাখতে হয়।"],
    ["মাউস দিয়ে কী করা হয়?", ["ক্লিক", "প্রিন্ট", "শব্দ রেকর্ড"], "ক্লিক", "মাউস দিয়ে পয়েন্ট ও ক্লিক করা হয়।"],
    ["কম্পিউটার বন্ধ করার নিরাপদ উপায় কী?", ["Shut down", "তার টেনে খোলা", "পানি ঢালা"], "Shut down", "সঠিকভাবে Shut down করতে হয়।"],
  ] : [
    ["ওয়েব ঠিকানার শুরুতে HTTPS কী বোঝায়?", ["এনক্রিপ্টেড সংযোগ", "ফ্রি ইন্টারনেট", "অফলাইন মোড"], "এনক্রিপ্টেড সংযোগ", "HTTPS সংযোগে ডেটা এনক্রিপ্ট করা হয়।"],
    ["Binary-তে কোন দুটি অঙ্ক ব্যবহৃত হয়?", ["0 ও 1", "1 ও 2", "0 ও 9"], "0 ও 1", "Binary সংখ্যা পদ্ধতিতে 0 এবং 1 ব্যবহৃত হয়।"],
    ["ভুয়া লগইন পেজ দিয়ে তথ্য চুরির চেষ্টা কী?", ["Phishing", "Formatting", "Debugging"], "Phishing", "Phishing হলো প্রতারণার মাধ্যমে তথ্য নেওয়ার চেষ্টা।"],
    ["HTML-এর প্রধান কাজ কী?", ["ওয়েব কনটেন্টের কাঠামো", "বিদ্যুৎ তৈরি", "ছবি প্রিন্ট"], "ওয়েব কনটেন্টের কাঠামো", "HTML ওয়েব পেজের কাঠামো নির্ধারণ করে।"],
    ["অ্যালগরিদম কী?", ["ধাপে ধাপে নির্দেশনা", "একটি হার্ডওয়্যার", "একটি রং"], "ধাপে ধাপে নির্দেশনা", "অ্যালগরিদম হলো সমস্যা সমাধানের ধাপ।"],
  ];
  return bank.map(([prompt, choices, answer, explanation]) => ({ prompt, choices, answer, explanation }));
};

const makeNatureQuestions = (grade: number): ClassGameQuestion[] => {
  const bank: QuestionTuple[] = grade <= 5 ? [
    ["পরিবেশ পরিষ্কার রাখতে কোনটি করা উচিত?", ["আবর্জনা ডাস্টবিনে ফেলা", "নদীতে ফেলা", "রাস্তায় ফেলা"], "আবর্জনা ডাস্টবিনে ফেলা", "আবর্জনা নির্দিষ্ট স্থানে ফেললে পরিবেশ পরিষ্কার থাকে।"],
    ["মৌমাছি কী সংগ্রহ করে?", ["মধুরস", "পাথর", "বালি"], "মধুরস", "মৌমাছি ফুল থেকে মধুরস সংগ্রহ করে।"],
    ["কোনটি জলজ প্রাণী?", ["মাছ", "বাঘ", "ঘোড়া"], "মাছ", "মাছ পানিতে বাস করে।"],
    ["গাছ লাগালে কী উপকার হয়?", ["পরিবেশ ভালো থাকে", "বায়ু দূষণ বাড়ে", "পানি নষ্ট হয়"], "পরিবেশ ভালো থাকে", "গাছ পরিবেশ ও জীববৈচিত্র্যে সাহায্য করে।"],
    ["বৃষ্টির পানি কোথা থেকে আসে?", ["মেঘ", "মাটি", "পাথর"], "মেঘ", "মেঘের জলীয়বাষ্প ঘনীভূত হয়ে বৃষ্টি হয়।"],
  ] : [
    ["খাদ্যশৃঙ্খলে উৎপাদক সাধারণত কারা?", ["সবুজ উদ্ভিদ", "মাংসাশী প্রাণী", "ছত্রাক"], "সবুজ উদ্ভিদ", "সবুজ উদ্ভিদ সূর্যালোক ব্যবহার করে খাদ্য তৈরি করে।"],
    ["জীববৈচিত্র্য রক্ষার একটি উপায় কী?", ["আবাসস্থল সংরক্ষণ", "বন উজাড়", "দূষণ বাড়ানো"], "আবাসস্থল সংরক্ষণ", "আবাসস্থল রক্ষা জীববৈচিত্র্যের জন্য গুরুত্বপূর্ণ।"],
    ["নবায়নযোগ্য শক্তির উৎস কোনটি?", ["সৌরশক্তি", "কয়লা", "প্রাকৃতিক গ্যাস"], "সৌরশক্তি", "সৌরশক্তি পুনর্নবীকরণযোগ্য।"],
    ["গ্রিনহাউস গ্যাসের একটি উদাহরণ কোনটি?", ["কার্বন ডাই-অক্সাইড", "অক্সিজেন", "আর্গন"], "কার্বন ডাই-অক্সাইড", "কার্বন ডাই-অক্সাইড তাপ আটকে রাখতে ভূমিকা রাখে।"],
    ["পানির চক্রে বাষ্প ঠান্ডা হয়ে কী হয়?", ["ঘনীভবন", "দহন", "গলন"], "ঘনীভবন", "জলীয়বাষ্প ঠান্ডা হয়ে ক্ষুদ্র জলকণায় পরিণত হয়।"],
  ];
  return bank.map(([prompt, choices, answer, explanation]) => ({ prompt, choices, answer, explanation }));
};

export const buildClassEducationalGames = (classLevel: number): ClassEducationalGame[] => {
  const grade = Math.max(1, Math.min(10, Math.round(classLevel || 1)));
  const child = grade <= 5;
  const advanced = grade >= 9;
  const definitions = child ? [
    ["math", "Number & Math Adventure", "সংখ্যা, যোগ-বিয়োগ ও সহজ গুণের মজার খেলা।", "🔢", makeMathQuestions(grade)],
    ["bangla", "বাংলা বর্ণ ও শব্দ", "বর্ণ, শব্দ ও সহজ বানান চিনে নাও।", "🔤", makeBanglaQuestions(grade)],
    ["english", "English Word Garden", "বর্ণ, শব্দ ও সহজ বাক্য অনুশীলন করো।", "🌱", makeLanguageQuestions(grade)],
    ["science", "Little Science Explorer", "প্রকৃতি, প্রাণী ও দৈনন্দিন বিজ্ঞান জানো।", "🔬", makeScienceQuestions(grade)],
    ["logic", "Shape & Logic Quest", "প্যাটার্ন ও সহজ যুক্তির ধাঁধা সমাধান করো।", "🧩", makeLogicQuestions(grade)],
    ["nature", "Nature Care Hero", "গাছপালা, প্রাণী ও পরিবেশ সম্পর্কে শেখো।", "🌳", makeNatureQuestions(grade)],
    ["digital", "Digital Safety Junior", "কম্পিউটার ও নিরাপদ প্রযুক্তি ব্যবহার শেখো।", "💻", makeDigitalQuestions(grade)],
    ["memory", "Memory Star Match", "মনে রাখার ছোট ছোট চ্যালেঞ্জ খেলো।", "⭐", makeLogicQuestions(grade)],
  ] : [
    ["math", advanced ? "SSC Math Solver Arena" : "Math Mission Lab", "শ্রেণি অনুযায়ী গণিত ও সমস্যা সমাধান।", "➗", makeMathQuestions(grade)],
    ["bangla", "বাংলা ভাষা ও ব্যাকরণ", "শ্রেণির উপযোগী বাংলা ভাষা অনুশীলন।", "📘", makeBanglaQuestions(grade)],
    ["english", "English Grammar Quest", "Vocabulary, grammar ও sentence practice।", "📚", makeLanguageQuestions(grade)],
    ["physics", "Physics Motion Lab", "গতি, বল, আলো ও বিদ্যুতের ধারণা অনুশীলন।", "⚙️", makePhysicsQuestions(grade)],
    ["chemistry", "Chemistry Element Lab", "মৌল, যৌগ ও রাসায়নিক ধারণা শেখো।", "⚗️", makeChemistryQuestions(grade)],
    ["nature", advanced ? "Biology & Environment Lab" : "Biology Explorer", "জীববিজ্ঞান, পরিবেশ ও প্রকৃতি।", "🧬", makeNatureQuestions(grade)],
    ["digital", "ICT & Coding Quest", "ICT, ডিজিটাল নিরাপত্তা ও অ্যালগরিদম।", "💻", makeDigitalQuestions(grade)],
    ["geography", "Bangladesh & World Explorer", "বাংলাদেশ ও বিশ্বের সাধারণ জ্ঞান।", "🌍", makeNatureQuestions(grade)],
  ];
  return definitions.map(([subject, title, description, emoji, questions], index) => ({
    id: `class-${grade}-${subject}`,
    classLevel: grade,
    subject: String(subject),
    title: String(title),
    description: String(description),
    emoji: String(emoji),
    questions: questions as ClassGameQuestion[],
  }));
};
