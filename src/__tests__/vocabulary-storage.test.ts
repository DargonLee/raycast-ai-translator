import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment, resetRaycastStub } from "./stubs/raycast-api";
import { isDue, gradeWord, readVocabulary, saveWord, vocabularyPath, type WordInput } from "../vocabulary";

const RICH_ANSWER = `serendipity
[英语] · /ˌserənˈdɪpəti/
[n.] 意外发现美好事物的运气；机缘巧合
[n.] 机缘，天降的好运
例句：
1. Finding this cafe was pure serendipity. (发现这家咖啡馆纯属运气。)`;

const THIN_ANSWER = "只有一句解释，没有任何结构。";

const RUN_ANSWER = `run
[英语] · /rʌn/
[v.] 跑
[n.] 奔跑`;

const RAN_ANSWER = `ran（原形：run）
[英语] · /ræn/
[v.] run 的过去式`;

function word(text: string, raw: string): WordInput {
  return { text, raw, from: "en", to: "zh-Hans", provider: "OpenAI" };
}

describe("vocabulary storage", () => {
  let dir: string;

  beforeEach(async () => {
    resetRaycastStub();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "vocab-store-"));
    environment.supportPath = dir;
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("puts a new word in tomorrow's queue instead of today's", async () => {
    const entry = await saveWord(word("serendipity", RICH_ANSWER));

    expect(isDue(entry)).toBe(false);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    expect(isDue(entry, tomorrow)).toBe(true);
  });

  it("keeps one entry and the review progress when the same word is looked up again", async () => {
    const first = await saveWord(word("serendipity", RICH_ANSWER));
    const graded = await gradeWord(first.id, "good");

    const second = await saveWord(word("serendipity", RICH_ANSWER));

    expect(second.id).toBe(first.id);
    expect(second.lookups).toBe(2);
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.review).toEqual(graded?.review);
    expect((await readVocabulary()).entries).toHaveLength(1);
  });

  it("merges a word form into its lemma entry and keeps the richer answer", async () => {
    await saveWord(word("run", RUN_ANSWER));
    const ran = await saveWord(word("ran", RAN_ANSWER));

    const snapshot = await readVocabulary();
    expect(ran.id).toBe("run");
    expect(snapshot.entries).toHaveLength(1);
    expect(snapshot.entries[0].word).toBe("run");
    expect(snapshot.entries[0].ipa).toBe("/rʌn/");
    expect(snapshot.entries[0].meanings).toHaveLength(2);
  });

  it("keeps the richer answer when a later lookup comes back thinner", async () => {
    await saveWord(word("serendipity", RICH_ANSWER));

    const second = await saveWord(word("serendipity", THIN_ANSWER));

    expect(second.lookups).toBe(2);
    expect(second.raw).toBe(RICH_ANSWER);
    expect(second.meanings).toHaveLength(2);
  });

  it("replaces the answer when a later lookup is richer", async () => {
    await saveWord(word("serendipity", THIN_ANSWER));

    const second = await saveWord(word("serendipity", RICH_ANSWER));

    expect(second.raw).toBe(RICH_ANSWER);
    expect(second.meanings).toHaveLength(2);
  });

  it("treats a deleted vocabulary file as an empty notebook", async () => {
    await saveWord(word("serendipity", RICH_ANSWER));
    await fs.rm(vocabularyPath());

    expect(await readVocabulary()).toEqual({ entries: [], degraded: false });
  });

  it("backs up a corrupt file, restores the notebook from the cached index and keeps serving it", async () => {
    await saveWord(word("serendipity", RICH_ANSWER));
    await fs.writeFile(vocabularyPath(), "{ broken json");

    const first = await readVocabulary();
    const files = await fs.readdir(dir);

    expect(first.degraded).toBe(true);
    expect(first.entries.map((entry) => entry.id)).toEqual(["serendipity"]);
    expect(files.some((file) => file.includes(".corrupt-"))).toBe(true);

    const second = await readVocabulary();
    expect(second.degraded).toBe(false);
    expect(second.entries.map((entry) => entry.id)).toEqual(["serendipity"]);
  });

  it("writes both updates and leaves a valid file when two lookups land at the same time", async () => {
    await Promise.all([saveWord(word("serendipity", RICH_ANSWER)), saveWord(word("run", RUN_ANSWER))]);

    const ids = (await readVocabulary()).entries.map((entry) => entry.id).sort();
    const onDisk = JSON.parse(await fs.readFile(vocabularyPath(), "utf-8")) as { entries: { id: string }[] };

    expect(ids).toEqual(["run", "serendipity"]);
    expect(onDisk.entries.map((entry) => entry.id).sort()).toEqual(["run", "serendipity"]);
  });

  it("refuses to write and tells the caller when another process holds the lock", async () => {
    const lock = `${vocabularyPath()}.lock`;
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(lock, "held");

    await expect(saveWord(word("serendipity", RICH_ANSWER))).rejects.toThrow("生词本正被占用");
    expect((await fs.readdir(dir)).filter((file) => file === "vocabulary.json")).toHaveLength(0);
  });

  it("takes over a lock that was left behind by a dead process", async () => {
    const lock = `${vocabularyPath()}.lock`;
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(lock, "stale");
    const longAgo = new Date(Date.now() - 60_000);
    await fs.utimes(lock, longAgo, longAgo);

    const entry = await saveWord(word("serendipity", RICH_ANSWER));

    expect(entry.id).toBe("serendipity");
    expect((await readVocabulary()).entries).toHaveLength(1);
    expect((await fs.readdir(dir)).filter((file) => file.endsWith(".lock"))).toHaveLength(0);
  });
});
