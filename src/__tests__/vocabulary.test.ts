import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment, resetRaycastStub } from "./stubs/raycast-api";
import { parseEntry, readVocabulary, saveWord, schedule, type Grade, type VocabReview } from "../vocabulary";

const DAY = 24 * 60 * 60 * 1000;
const NOT_THE_ANSWER = "__query_text__";

function daysFrom(now: Date, dueAt: string) {
  return (new Date(dueAt).getTime() - now.getTime()) / DAY;
}

function review(level: number): VocabReview {
  return {
    level,
    dueAt: "2026-01-01T00:00:00.000Z",
    reviews: 0,
  };
}

describe("parseEntry", () => {
  it("extracts the word from the answer itself, not from the query", () => {
    const raw = `serendipity
[英语] · /ˌserənˈdɪpəti/
[n.] 意外发现美好事物的运气；机缘巧合
例句：
1. Finding this cafe was pure serendipity. (发现这家咖啡馆纯属运气。)`;

    const parsed = parseEntry(raw, NOT_THE_ANSWER);

    expect(parsed.word).toBe("serendipity");
    expect(parsed.ipa).toBe("/ˌserənˈdɪpəti/");
    expect(parsed.parts).toEqual([{ pos: "n.", meaning: "意外发现美好事物的运气；机缘巧合" }]);
    expect(parsed.meanings).toEqual(["意外发现美好事物的运气；机缘巧合"]);
  });

  it("survives markdown decoration and keeps every sense with its part of speech", () => {
    const raw = `**ephemeral**
[英语] · /ɪˈfem(ə)rəl/
[adj.] 短暂的，转瞬即逝的
[adj.] （网络）瞬间即逝的帖子
例句：
1. Fame is ephemeral. (名声是短暂的。)`;

    const parsed = parseEntry(raw, NOT_THE_ANSWER);

    expect(parsed.word).toBe("ephemeral");
    expect(parsed.parts).toEqual([
      { pos: "adj.", meaning: "短暂的，转瞬即逝的" },
      { pos: "adj.", meaning: "（网络）瞬间即逝的帖子" },
    ]);
    expect(parsed.meanings).not.toContain("例句：");
  });

  it("reads the word form and the lemma separately", () => {
    const raw = `ran（原形：run）
[英语] · /ræn/
[v.] run 的过去式`;

    const parsed = parseEntry(raw, NOT_THE_ANSWER);

    expect(parsed.word).toBe("ran");
    expect(parsed.lemma).toBe("run");
    expect(parsed.ipa).toBe("/ræn/");
    expect(parsed.parts).toEqual([{ pos: "v.", meaning: "run 的过去式" }]);
  });

  it("falls back to the query when the answer has no structure", () => {
    const raw = "这是一个没有任何结构的回答，直接给出一段解释文字。";

    const parsed = parseEntry(raw, "nonsense");

    expect(parsed.word).toBe("nonsense");
    expect(parsed.ipa).toBeUndefined();
    expect(parsed.meanings).toEqual(["这是一个没有任何结构的回答，直接给出一段解释文字。"]);
  });
});

describe("schedule", () => {
  const now = new Date("2026-03-01T09:00:00.000Z");

  it.each([
    [0, 1, 1],
    [1, 2, 2],
    [2, 3, 4],
    [3, 4, 7],
    [4, 5, 15],
    [5, 6, 30],
    [6, 7, 60],
    [7, 7, 60],
  ])("good at level %i moves to level %i and back in %i days", (startingLevel, expectedLevel, expectedDays) => {
    const next = schedule(review(startingLevel), "good", now);

    expect(next.level).toBe(expectedLevel);
    expect(daysFrom(now, next.dueAt)).toBe(expectedDays);
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])("hard at level %i keeps the level and comes back tomorrow", (level) => {
    const next = schedule(review(level), "hard", now);

    expect(next.level).toBe(level);
    expect(daysFrom(now, next.dueAt)).toBe(1);
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])("again at level %i resets to level 0 and comes back tomorrow", (level) => {
    const next = schedule(review(level), "again", now);

    expect(next.level).toBe(0);
    expect(daysFrom(now, next.dueAt)).toBe(1);
  });

  it.each(["good", "hard", "again"] satisfies Grade[])("counts a %s grade as one more review", (grade) => {
    const start = { ...review(2), reviews: 4 };

    expect(schedule(start, grade, now).reviews).toBe(5);
  });
});

describe("vocabulary file", () => {
  let dir: string;

  beforeEach(async () => {
    resetRaycastStub();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "vocab-"));
    environment.supportPath = dir;
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("keeps the whole answer as raw when the entry has no structure", async () => {
    const raw = "一段没有任何结构的回答";

    await saveWord({ text: "nonsense", raw, from: "en", to: "zh-Hans" });

    const snapshot = await readVocabulary();
    expect(snapshot.degraded).toBe(false);
    expect(snapshot.entries).toHaveLength(1);
    expect(snapshot.entries[0].raw).toBe(raw);
  });
});
