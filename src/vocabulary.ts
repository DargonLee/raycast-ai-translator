import { environment, LocalStorage } from "@raycast/api";
import { promises as fs } from "fs";
import path from "path";

export type Grade = "again" | "hard" | "good";

export interface VocabPart {
  pos?: string;
  meaning: string;
}

export interface VocabReview {
  level: number;
  dueAt: string;
  lastGrade?: Grade;
  lastReviewedAt?: string;
  reviews: number;
}

export interface VocabEntry {
  id: string;
  word: string;
  queried: string;
  ipa?: string;
  parts: VocabPart[];
  meanings: string[];
  raw: string;
  context?: string;
  from: string;
  to: string;
  provider?: string;
  createdAt: string;
  updatedAt: string;
  lookups: number;
  review: VocabReview;
}

export interface VocabularySnapshot {
  entries: VocabEntry[];
  degraded: boolean;
}

export interface ParsedEntry {
  word: string;
  lemma?: string;
  ipa?: string;
  parts: VocabPart[];
  meanings: string[];
}

export interface WordInput {
  text: string;
  raw: string;
  from: string;
  to: string;
  provider?: string;
  context?: string;
}

const FILE_NAME = "vocabulary.json";
const INDEX_KEY = "vocabulary-index";
const INTERVALS = [1, 2, 4, 7, 15, 30, 60];
const DAY = 24 * 60 * 60 * 1000;

export function vocabularyPath(): string {
  return path.join(environment.supportPath, FILE_NAME);
}

const stripMarkdown = (line: string) =>
  line
    .replace(/^#{1,6}\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/^\d+[.)]\s+/, "")
    .trim();

const IPA_PATTERN = /\/\s*([^/\u4e00-\u9fff]{2,40}?)\s*\//;
const POS_PATTERN = /^[[【(]?([a-z]{1,6}\.)[\]】)]?\s*(.+)$/i;
const STOP_PATTERN = /^(例句|例\s*句|examples?|e\.g\.)/i;
const LEMMA_PATTERN = /原形\s*[:：]?\s*([^\s,，()（）]+)/;
const MAX_LEVEL = INTERVALS.length;

export function parseEntry(raw: string, fallbackWord: string): ParsedEntry {
  const lines = raw
    .split("\n")
    .map((line) => stripMarkdown(line.trim()))
    .filter((line) => line.length > 0);

  let word = "";
  let lemma: string | undefined;
  let ipa: string | undefined;
  const parts: VocabPart[] = [];

  for (const line of lines) {
    if (STOP_PATTERN.test(line)) break;
    const ipaMatch = line.match(IPA_PATTERN);
    if (ipaMatch) {
      if (!ipa) ipa = `/${ipaMatch[1].trim()}/`;
      const rest = line
        .replace(ipaMatch[0], "")
        .replace(/[[【][^\]】]*[\]】]/g, "")
        .replace(/[·|:：]/g, "")
        .trim();
      const restPos = rest.match(POS_PATTERN);
      if (restPos) parts.push({ pos: restPos[1], meaning: restPos[2].trim() });
      continue;
    }
    if (!word) {
      const head = line
        .replace(/[（(].*$/, "")
        .replace(/[[\]【】：:]/g, "")
        .trim();
      if (head.length > 0 && head.length <= 40 && !/[\u4e00-\u9fff]/.test(head) && /\p{L}/u.test(head)) {
        word = head.split(/\s+/)[0];
        lemma = line.match(LEMMA_PATTERN)?.[1];
        continue;
      }
    }
    const posMatch = line.match(POS_PATTERN);
    if (posMatch) {
      parts.push({ pos: posMatch[1], meaning: posMatch[2].trim() });
      continue;
    }
    const onlyPlainSoFar = parts.length < 3 && parts.every((part) => !part.pos);
    if (onlyPlainSoFar && line.length <= 80) {
      parts.push({ meaning: line });
    }
  }

  const meanings = parts.map((part) => part.meaning).filter((meaning) => meaning.length > 0);
  return {
    word: word || fallbackWord,
    lemma,
    ipa,
    parts,
    meanings,
  };
}

export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[\s\u3000]+/g, " ")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();
}

export function schedule(review: VocabReview, grade: Grade, now: Date = new Date()): VocabReview {
  let level = review.level;
  let days = 1;
  if (grade === "good") {
    level = Math.min(level + 1, MAX_LEVEL);
    days = INTERVALS[level - 1] ?? INTERVALS[0];
  } else if (grade === "hard") {
    days = 1;
  } else {
    level = 0;
    days = 1;
  }
  return {
    level,
    dueAt: new Date(now.getTime() + days * DAY).toISOString(),
    lastGrade: grade,
    lastReviewedAt: now.toISOString(),
    reviews: review.reviews + 1,
  };
}

export function isDue(entry: VocabEntry, now: Date = new Date()): boolean {
  return new Date(entry.review.dueAt).getTime() <= now.getTime();
}

export function levelLabel(level: number): string {
  if (level >= 4) return "已掌握";
  if (level >= 1) return `巩固 ${level}/${MAX_LEVEL}`;
  return "新词";
}

export function describeDue(dueAt: string, now: Date = new Date()): string {
  const diff = new Date(dueAt).getTime() - now.getTime();
  if (diff <= 0) return "今天";
  const days = Math.ceil(diff / DAY);
  return `${days} 天后`;
}

function nextLocalMidnight(now: Date): Date {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next;
}

function newEntry(input: WordInput, parsed: ParsedEntry, now: Date): VocabEntry {
  const id = normalizeWord(parsed.lemma || parsed.word) || normalizeWord(input.text);
  return {
    id,
    word: parsed.lemma || parsed.word,
    queried: input.text,
    ipa: parsed.ipa,
    parts: parsed.parts,
    meanings: parsed.meanings,
    raw: input.raw,
    context: input.context,
    from: input.from,
    to: input.to,
    provider: input.provider,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    lookups: 1,
    review: { level: 0, dueAt: nextLocalMidnight(now).toISOString(), reviews: 0 },
  };
}

function senseCount(parts: VocabPart[]): number {
  return parts.filter((part) => part.pos).length;
}

function mergeEntry(existing: VocabEntry, input: WordInput, parsed: ParsedEntry, now: Date): VocabEntry {
  const richer = senseCount(parsed.parts) >= senseCount(existing.parts);
  return {
    ...existing,
    word: parsed.lemma || existing.word,
    queried: input.text,
    ipa: richer ? parsed.ipa ?? existing.ipa : existing.ipa,
    parts: richer && parsed.parts.length > 0 ? parsed.parts : existing.parts,
    meanings: richer && parsed.meanings.length > 0 ? parsed.meanings : existing.meanings,
    raw: richer ? input.raw : existing.raw,
    context: input.context ?? existing.context,
    from: input.from,
    to: input.to,
    provider: input.provider ?? existing.provider,
    updatedAt: now.toISOString(),
    lookups: existing.lookups + 1,
  };
}

function upsert(
  entries: VocabEntry[],
  input: WordInput,
  now: Date,
): { entries: VocabEntry[]; entry: VocabEntry; created: boolean } {
  const parsed = parseEntry(input.raw, input.text);
  const id = normalizeWord(parsed.lemma || parsed.word) || normalizeWord(input.text);
  const index = entries.findIndex(
    (entry) => entry.id === id || normalizeWord(entry.queried) === normalizeWord(input.text),
  );
  if (index < 0) {
    const entry = newEntry(input, parsed, now);
    return { entries: [entry, ...entries], entry, created: true };
  }
  const entry = mergeEntry(entries[index], input, parsed, now);
  const next = [...entries];
  next[index] = entry;
  return { entries: next, entry, created: false };
}

interface ReadResult {
  entries: VocabEntry[];
  degraded: boolean;
}

async function readIndexEntries(): Promise<VocabEntry[]> {
  const cached = await LocalStorage.getItem<string>(INDEX_KEY);
  if (!cached) return [];
  try {
    const index = JSON.parse(cached) as {
      id: string;
      word: string;
      meaning?: string;
      dueAt: string;
      level: number;
    }[];
    return index.map((item) => ({
      id: item.id,
      word: item.word,
      queried: item.word,
      parts: [],
      meanings: item.meaning ? [item.meaning] : [],
      raw: "",
      from: "",
      to: "",
      createdAt: item.dueAt,
      updatedAt: item.dueAt,
      lookups: 0,
      review: { level: item.level, dueAt: item.dueAt, reviews: 0 },
    }));
  } catch {
    return [];
  }
}

async function readFile(): Promise<ReadResult> {
  const file = vocabularyPath();
  try {
    const content = await fs.readFile(file, "utf-8");
    const parsed = JSON.parse(content) as { entries?: VocabEntry[] };
    return { entries: Array.isArray(parsed.entries) ? parsed.entries : [], degraded: false };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { entries: [], degraded: false };
    }
    const backup = `${file}.corrupt-${Date.now()}`;
    try {
      await fs.rename(file, backup);
    } catch {
      void 0;
    }
    const recovered = await readIndexEntries();
    try {
      await writeFile(recovered);
    } catch {
      void 0;
    }
    return { entries: recovered, degraded: true };
  }
}

async function writeIndex(entries: VocabEntry[]) {
  const index = entries.map((entry) => ({
    id: entry.id,
    word: entry.word,
    meaning: entry.meanings[0],
    dueAt: entry.review.dueAt,
    level: entry.review.level,
  }));
  await LocalStorage.setItem(INDEX_KEY, JSON.stringify(index));
}

async function writeFile(entries: VocabEntry[]) {
  const file = vocabularyPath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ version: 1, entries }, null, 2), "utf-8");
  await fs.rename(tmp, file);
  await writeIndex(entries);
}

const LOCK_ATTEMPTS = 10;
const LOCK_RETRY_MS = 50;
const LOCK_STALE_MS = 10_000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function takeOverStaleLock(lockFile: string): Promise<boolean> {
  let stats;
  try {
    stats = await fs.stat(lockFile);
  } catch {
    return true;
  }
  if (Date.now() - stats.mtimeMs <= LOCK_STALE_MS) return false;
  const observed = await fs.readFile(lockFile, "utf-8").catch(() => null);
  const quarantine = `${lockFile}.stale-${process.pid}-${Date.now()}`;
  try {
    await fs.rename(lockFile, quarantine);
  } catch {
    return false;
  }
  const moved = await fs.readFile(quarantine, "utf-8").catch(() => null);
  if (observed !== null && moved !== observed) {
    try {
      await fs.rename(quarantine, lockFile);
    } catch {
      void 0;
    }
    return false;
  }
  await fs.rm(quarantine, { force: true });
  return true;
}

async function releaseLock(lockFile: string, token: string) {
  const current = await fs.readFile(lockFile, "utf-8").catch(() => null);
  if (current === token) {
    await fs.rm(lockFile, { force: true });
  }
}

async function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const file = vocabularyPath();
  const lockFile = `${file}.lock`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let acquired = false;
  for (let attempt = 1; attempt <= LOCK_ATTEMPTS && !acquired; attempt++) {
    try {
      await fs.writeFile(lockFile, token, { flag: "wx" });
      acquired = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (await takeOverStaleLock(lockFile)) continue;
      if (attempt === LOCK_ATTEMPTS) throw new Error("生词本正被占用");
      await delay(LOCK_RETRY_MS);
    }
  }
  if (!acquired) throw new Error("生词本正被占用");
  const heartbeat = setInterval(() => {
    void fs.utimes(lockFile, new Date(), new Date()).catch(() => undefined);
  }, 1000);
  heartbeat.unref?.();
  try {
    return await task();
  } finally {
    clearInterval(heartbeat);
    await releaseLock(lockFile, token);
  }
}

let queue: Promise<unknown> = Promise.resolve();

function locked<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function readVocabulary(): Promise<VocabularySnapshot> {
  return locked(async () => {
    const result = await readFile();
    if (!result.degraded) {
      await writeIndex(result.entries);
    }
    return result;
  });
}

export async function saveWord(input: WordInput): Promise<VocabEntry> {
  return locked(() =>
    withFileLock(async () => {
      const { entries } = await readFile();
      const { entries: next, entry } = upsert(entries, input, new Date());
      await writeFile(next);
      return entry;
    }),
  );
}

export interface ImportResult {
  added: number;
  merged: number;
}

export async function importWords(inputs: WordInput[]): Promise<ImportResult> {
  return locked(() =>
    withFileLock(async () => {
      const { entries } = await readFile();
      const now = new Date();
      let next = entries;
      let added = 0;
      let merged = 0;
      for (const input of inputs) {
        const result = upsert(next, input, now);
        next = result.entries;
        if (result.created) added += 1;
        else merged += 1;
      }
      if (inputs.length > 0) {
        await writeFile(next);
      }
      return { added, merged };
    }),
  );
}

export async function gradeWord(id: string, grade: Grade): Promise<VocabEntry | undefined> {
  return locked(() =>
    withFileLock(async () => {
      const { entries } = await readFile();
      const index = entries.findIndex((entry) => entry.id === id);
      if (index < 0) return undefined;
      const updated = { ...entries[index], review: schedule(entries[index].review, grade) };
      const next = [...entries];
      next[index] = updated;
      await writeFile(next);
      return updated;
    }),
  );
}

export async function setWordContext(word: string, context: string): Promise<VocabEntry | undefined> {
  return locked(() =>
    withFileLock(async () => {
      const { entries } = await readFile();
      const target = normalizeWord(word);
      const index = entries.findIndex(
        (entry) =>
          entry.id === target || normalizeWord(entry.word) === target || normalizeWord(entry.queried) === target,
      );
      if (index < 0) return undefined;
      const updated = { ...entries[index], context, updatedAt: new Date().toISOString() };
      const next = [...entries];
      next[index] = updated;
      await writeFile(next);
      return updated;
    }),
  );
}

export async function deleteWord(id: string): Promise<void> {
  return locked(() =>
    withFileLock(async () => {
      const { entries } = await readFile();
      const next = entries.filter((entry) => entry.id !== id);
      if (next.length === entries.length) return;
      await writeFile(next);
    }),
  );
}
