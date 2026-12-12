import words from "./words.json" with { type: "json" };
import contexts from "./practice-sentences.json" with { type: "json" };

type Entry = {
  level: number;
  syllabusId: number;
  hanzi?: string;
  pinyin: string;
  meaning: string;
  sense?: string;
  tip?: string;
  usage?: string[];
  measure?: string[];
  examples?: string[];
};

export const bank: Record<string, Entry> = words;
const ids = Object.keys(bank);
export const targets = ids.filter(word => bank[word].examples);
export function reviewPool(levels: number[]) {
  return ids.filter(word => levels.includes(bank[word].level));
}
export function label(token: string) {
  return bank[token]?.hanzi ?? token;
}

export function otherMeanings(word: string) {
  const spelling = label(word);
  return ids.filter(id => id !== word && label(id) === spelling).map(id => bank[id]);
}

export function sentenceText(line: string) {
  return line.split(" ").map(label).join("");
}

// Keep source order for old saves that only recorded a sentence index.
const byWord = new Map<string, string[]>();
const difficulty = new Map<string, number>();
for (const line of [...targets.flatMap(word => bank[word].examples!), ...contexts]) {
  const tokens = new Set(line.split(" "));
  difficulty.set(line, Math.max(...Array.from(tokens, token => bank[token]?.level ?? 0)));
  for (const token of tokens) {
    if (!Object.hasOwn(bank, token)) continue;
    const lines = byWord.get(token);
    if (lines) lines.push(line);
    else byWord.set(token, [line]);
  }
}
export function originalExamples(word: string) {
  return bank[word].examples ?? byWord.get(word)!;
}

export function withinLevel(word: string, line: string) {
  return (difficulty.get(line) ?? 0) <= bank[word].level;
}

const graded = new Map<string, string[]>();
for (const word of ids) {
  const lines = originalExamples(word);
  const harder = (line: string) => Number(!withinLevel(word, line));
  if (lines.some(harder)) graded.set(word, [...lines].sort((a, b) => harder(a) - harder(b)));
}
export function examples(word: string) {
  return graded.get(word) ?? originalExamples(word);
}
