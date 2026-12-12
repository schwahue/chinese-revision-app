import { bank, sentenceText, withinLevel } from "../vocabulary.ts";

export type CustomWord = { hanzi: string; pinyin: string };
export type Prompt = { id: string; word: string; looked: boolean; personal?: true } & (
  { kind?: "sentence"; example: number; sentence: string } | { kind: "word" }
);
type History = { due: string; last: string; step: number; visits: number; lastExample?: string };
export type Progress = {
  day: string;
  reviewLevels: number[];
  myWords: string[];
  custom: Record<string, CustomWord>;
  extraHSK: boolean;
  credited: string[];
  history: Record<string, History>;
  lastSentence?: string;
  prompt: Prompt | null;
  practice?: { level: number; prompt: Prompt | null };
};
export const milestones = [10, 15, 30];
export const reviewLevels = [1, 2, 3];
const intervals = [3, 7, 14, 30];

export function isReviewStep(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= intervals.length;
}

export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function fresh(): Progress {
  return {
    day: localDay(),
    reviewLevels: [3],
    myWords: [], custom: {}, extraHSK: false,
    credited: [],
    history: {},
    prompt: null,
  };
}
export function rollover(s: Progress, today: string) {
  if (s.day === today) return;
  s.day = today;
  s.extraHSK = false;
  s.credited = [];
}
function firstByPriority(s: Progress, available: string[]) {
  function priority(w: string) {
    const h = s.history[w];
    if (!h) return "1";
    return h.due <= s.day ? "0" + h.due : "2" + h.last;
  }
  return available.sort((a, b) => priority(a).localeCompare(priority(b)))[0];
}
export function choose(s: Progress, words: string[]) {
  return firstByPriority(s, words.filter(word => !s.credited.includes(word)));
}

export function activePrompt(s: Progress) {
  return s.practice ? s.practice.prompt : s.prompt;
}

export function practiseLevel(s: Progress, level: number) {
  if (s.practice?.level === level) return;
  // Keep the normal prompt intact while practising a different collection.
  const current = s.prompt;
  const resume = current && current.kind !== "word" && bank[current.word].level === level &&
    !s.credited.includes(current.word) && withinLevel(current.word, current.sentence);
  s.practice = { level, prompt: resume ? current : null };
}

export function endPractice(s: Progress, keepWord?: string) {
  const prompt = s.practice?.prompt;
  if (prompt && prompt.word === keepWord) s.prompt = prompt;
  delete s.practice;
}

export function personalSession(s: Progress) {
  return !s.practice && s.myWords.length > 0 && !s.extraHSK;
}

export function eligiblePersonalWords(s: Progress) {
  const credited = new Set(s.credited);
  return s.myWords.filter(word => !credited.has(word) && (!s.history[word] || s.history[word].due <= s.day));
}

export function nextPersonal(s: Progress) {
  return firstByPriority(s, eligiblePersonalWords(s));
}

export function removePersonal(s: Progress, word: string) {
  s.myWords = s.myWords.filter(id => id !== word);
  if (s.prompt?.word === word && s.prompt.personal) s.prompt = null;
  if (!s.myWords.length) s.extraHSK = false;
}

export function newPromptId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

function nextExample(s: Progress, word: string, lines: string[]) {
  const history = s.history[word];
  const visits = history?.visits ?? 0;
  const last = history?.lastExample ? lines.indexOf(history.lastExample) : -1;
  const next = last < 0 ? visits : last + 1;
  const current = activePrompt(s);
  const previous = current && current.kind !== "word" ? sentenceText(current.sentence) : s.lastSentence;

  // When only two examples fit, avoid repeating the sentence still on screen.
  let fallback = 0;
  for (let offset = 0; offset < lines.length; offset++) {
    const index = (next + offset) % lines.length;
    if ((s.practice || visits < 2) && !withinLevel(word, lines[index])) continue;
    if (sentenceText(lines[index]) === previous) continue;
    if (index !== last) return index;
    fallback = index;
  }
  return fallback;
}

export function start(s: Progress, word: string, examples: string[] | null, personal = false) {
  const session = personal ? s : s.practice ?? s;
  if (session.prompt?.word === word) {
    if (personal) session.prompt.personal = true;
    return;
  }
  if (examples === null) {
    session.prompt = { id: newPromptId(), kind: "word", word, looked: false, personal: true };
    return;
  }
  const example = nextExample(s, word, examples);
  session.prompt = {
    id: newPromptId(),
    word,
    example,
    ...(personal && { personal: true }),
    sentence: examples[example],
    looked: false,
  };
}
export function advance(s: Progress, reviewedAt = new Date(), activeDay = localDay(reviewedAt), priorCredits = s.day === localDay(reviewedAt) ? s.credited : []) {
  const reviewDay = localDay(reviewedAt);
  rollover(s, activeDay);
  const prompt = activePrompt(s);
  if (!prompt) return null;
  const { word, looked } = prompt;
  s.lastSentence = prompt.kind === "word" ? undefined : sentenceText(prompt.sentence);
  const prev = s.history[word];
  const step = looked ? 0 : Math.min((prev?.step ?? 0) + 1, intervals.length);
  const date = new Date(reviewedAt);
  date.setDate(date.getDate() + (looked ? 1 : intervals[step - 1]));
  const early = prev && prev.due > reviewDay && !looked;
  s.history[word] = {
    due: early ? prev.due : localDay(date),
    step: early ? prev.step : step,
    last: reviewDay,
    visits: (prev?.visits ?? 0) + 1,
    ...(prompt.kind !== "word" && { lastExample: prompt.sentence }),
  };
  if (s.practice) s.practice.prompt = null;
  if (s.prompt?.word === word) s.prompt = null;
  // The daily stack may already belong to the day after this visit.
  const credits = reviewDay === activeDay ? s.credited : [...priorCredits];
  if (credits.includes(word)) return null;
  credits.push(word);
  return milestones.includes(credits.length) ? { day: reviewDay, words: [...credits] } : null;
}
