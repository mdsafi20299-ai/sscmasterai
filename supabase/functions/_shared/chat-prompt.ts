export const isSimpleGreeting = (message: string) => {
  const normalizedMessage = message
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/[.!?।]+$/u, "")
    .trim();

  return /^(hi|hello|hey|how are you|good morning|good afternoon|good evening|হাই|হ্যালো|নমস্কার|কেমন আছো|শুভ সকাল|শুভ সন্ধ্যা)$/u.test(
    normalizedMessage,
  );
};