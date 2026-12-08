const EXAMPLE_START = /^(例句|例\s*句|examples?|e\.g\.)/i;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripLead = (line: string) =>
  line
    .replace(/^#{1,6}\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/^\d+[.)、]\s*/, "")
    .trim();

export function exampleSentences(raw: string, word: string): string[] {
  const boundary = new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
  const lines = raw.split("\n");
  const start = lines.findIndex((line) => EXAMPLE_START.test(line.trim()));
  if (start < 0) return [];
  const sentences: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const english = stripLead(line.trim()).split(/[（(]/)[0].trim();
    if (english && boundary.test(english)) sentences.push(english);
  }
  return sentences;
}

export function clozeSentence(sentence: string, word: string): string {
  return sentence.replace(new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi"), "____");
}

export function recallCloze(raw: string, word: string, seed: number): string | undefined {
  const examples = exampleSentences(raw, word);
  if (examples.length === 0) return undefined;
  const index = ((seed % examples.length) + examples.length) % examples.length;
  return clozeSentence(examples[index], word);
}

export function preferredCloze(entry: {
  raw: string;
  word: string;
  context?: string;
  reviews: number;
}): string | undefined {
  if (entry.context && new RegExp(`\\b${escapeRegExp(entry.word)}\\b`, "i").test(entry.context)) {
    return clozeSentence(entry.context, entry.word);
  }
  return recallCloze(entry.raw, entry.word, entry.reviews);
}

export function reviewSubtitle(options: {
  meanings: string[];
  revealed: boolean;
  recall: boolean;
  cloze?: string;
}): string {
  if (options.recall && !options.revealed) return options.cloze ?? "释义已遮住";
  return options.meanings[0] ?? "";
}
