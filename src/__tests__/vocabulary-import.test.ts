import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalStorage, environment, resetRaycastStub } from "./stubs/raycast-api";
import { importFromHistory } from "../vocabulary-import";
import { isDue, readVocabulary } from "../vocabulary";

const RICH_ANSWER = `serendipity
[英语] · /ˌserənˈdɪpəti/
[n.] 意外发现美好事物的运气；机缘巧合
例句：
1. Finding this cafe was pure serendipity. (发现这家咖啡馆纯属运气。)`;

const EPHEMERAL_ANSWER = `ephemeral
[英语] · /ɪˈfem(ə)rəl/
[adj.] 短暂的，转瞬即逝的
例句：
1. Fame is ephemeral. (名声是短暂的。)`;

interface HistoryRecord {
  id: string;
  created_at: string;
  mode: string;
  result: { original: string; text: string; from: string; to: string; error?: string };
  provider?: string;
}

function record(overrides: Partial<HistoryRecord> & { original: string; text: string }): HistoryRecord {
  return {
    id: `id-${overrides.original}`,
    created_at: "2026-11-01T00:00:00.000Z",
    mode: "translate",
    result: { original: overrides.original, text: overrides.text, from: "en", to: "zh-Hans" },
    provider: "OpenAI",
    ...overrides,
  };
}

describe("importFromHistory", () => {
  let dir: string;

  beforeEach(async () => {
    resetRaycastStub();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "vocab-import-"));
    environment.supportPath = dir;
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  async function seedHistory(records: HistoryRecord[]) {
    await LocalStorage.setItem("history", JSON.stringify(records));
  }

  it("imports only word lookups in the translate mode without errors", async () => {
    await seedHistory([
      record({ original: "serendipity", text: RICH_ANSWER }),
      record({ original: "hello there my friend", text: RICH_ANSWER }),
      record({ original: "polished", text: RICH_ANSWER, mode: "polishing" }),
      record({
        original: "broken",
        text: RICH_ANSWER,
        result: { original: "broken", text: RICH_ANSWER, from: "en", to: "zh-Hans", error: "network" },
      }),
      record({
        original: "韧性",
        text: RICH_ANSWER,
        result: { original: "韧性", text: RICH_ANSWER, from: "zh-Hans", to: "en" },
      }),
    ]);

    const result = await importFromHistory();

    expect(result).toEqual({ added: 1, merged: 0, skipped: 4 });
    expect((await readVocabulary()).entries.map((entry) => entry.id)).toEqual(["serendipity"]);
  });

  it("counts a second run as merges and never duplicates an entry", async () => {
    await seedHistory([
      record({ original: "serendipity", text: RICH_ANSWER }),
      record({ original: "ephemeral", text: EPHEMERAL_ANSWER }),
    ]);

    const first = await importFromHistory();
    const second = await importFromHistory();
    const entries = (await readVocabulary()).entries;

    expect(first).toEqual({ added: 2, merged: 0, skipped: 0 });
    expect(second).toEqual({ added: 0, merged: 2, skipped: 0 });
    expect(entries.map((entry) => entry.id).sort()).toEqual(["ephemeral", "serendipity"]);
    expect(entries.every((entry) => entry.lookups === 2)).toBe(true);
  });

  it("leaves the history it read untouched", async () => {
    const records = [record({ original: "serendipity", text: RICH_ANSWER })];
    await seedHistory(records);
    const before = await LocalStorage.getItem("history");

    await importFromHistory();

    expect(await LocalStorage.getItem("history")).toBe(before);
  });

  it("schedules imported words like any other new word: tomorrow, not today", async () => {
    await seedHistory([record({ original: "serendipity", text: RICH_ANSWER })]);

    await importFromHistory();
    const [entry] = (await readVocabulary()).entries;

    expect(isDue(entry)).toBe(false);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    expect(isDue(entry, tomorrow)).toBe(true);
  });

  it("does nothing and says so when the history is empty", async () => {
    const result = await importFromHistory();

    expect(result).toEqual({ added: 0, merged: 0, skipped: 0 });
    expect((await readVocabulary()).entries).toEqual([]);
  });
});

describe("history edge cases", () => {
  let dir: string;

  beforeEach(async () => {
    resetRaycastStub();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "vocab-import-edge-"));
    environment.supportPath = dir;
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("does not import a Chinese word looked up into another Chinese variant", async () => {
    await LocalStorage.setItem(
      "history",
      JSON.stringify([
        record({
          original: "韧性",
          text: "韧性\n[中文] · /rèn xìng/\n[n.] 坚韧不拔的性质",
          result: {
            original: "韧性",
            text: "韧性\n[中文] · /rèn xìng/\n[n.] 坚韧不拔的性质",
            from: "zh-Hans",
            to: "zh-Hant",
          },
        }),
      ]),
    );

    expect(await importFromHistory()).toEqual({ added: 0, merged: 0, skipped: 1 });
  });

  it("does not import a classical Chinese word either", async () => {
    await LocalStorage.setItem(
      "history",
      JSON.stringify([
        record({
          original: "韧性",
          text: "韧性\n[中文] · /rèn xìng/\n[n.] 坚韧不拔的性质",
          result: {
            original: "韧性",
            text: "韧性\n[中文] · /rèn xìng/\n[n.] 坚韧不拔的性质",
            from: "lzh",
            to: "zh-Hans",
          },
        }),
      ]),
    );

    expect(await importFromHistory()).toEqual({ added: 0, merged: 0, skipped: 1 });
  });

  it("applies the newest history record last so its answer wins", async () => {
    const RUN = "run\n[英语] · /rʌn/\n[v.] 跑";
    const RAN = "ran（原形：run）\n[英语] · /ræn/\n[v.] run 的过去式";
    await LocalStorage.setItem(
      "history",
      JSON.stringify([
        record({ original: "ran", text: RAN, created_at: "2026-11-02T00:00:00.000Z" }),
        record({ original: "run", text: RUN, created_at: "2026-11-01T00:00:00.000Z" }),
      ]),
    );

    await importFromHistory();
    const [entry] = (await readVocabulary()).entries;

    expect(entry.queried).toBe("ran");
    expect(entry.raw).toBe(RAN);
    expect(entry.lookups).toBe(2);
  });

  it("skips records with blank content instead of failing the whole import", async () => {
    await LocalStorage.setItem(
      "history",
      JSON.stringify([
        record({ original: "serendipity", text: RICH_ANSWER }),
        record({ original: "   ", text: "   " }),
      ]),
    );

    expect(await importFromHistory()).toEqual({ added: 1, merged: 0, skipped: 1 });
  });

  it("treats a corrupt history blob as nothing to import", async () => {
    await LocalStorage.setItem("history", "{ not json");

    expect(await importFromHistory()).toEqual({ added: 0, merged: 0, skipped: 0 });
  });
});
