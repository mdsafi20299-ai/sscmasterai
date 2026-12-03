export const isChatHistoryRecallPrompt = (message: string) =>
  /(আগের|পুরোনো|পূর্বের|কথা\s*মনে|মনে\s*(আছে|রাখ)|কী\s*নিয়ে|কি\s*নিয়ে|আলোচনা|প্রজেক্টের\s*কথা|বলেছিলাম|previous|earlier|last\s+chat|old\s+chat|what\s+did\s+we\s+discuss|do\s+you\s+remember|remember\s+(my|our))/iu.test(message);

export const shouldCheckSavedHistory = (message: string, privacyMode: string, historyEnabled: boolean) =>
  privacyMode === "normal" && historyEnabled && isChatHistoryRecallPrompt(message);