import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment, resetRaycastStub } from "./stubs/raycast-api";
import { readVocabulary, saveWord, setWordContext, type WordInput } from "../vocabulary";

const ANSWER = `serendipity
[英语] · /ˌserənˈdɪpəti/
[n.] 机缘凑巧
例句：
1. Finding this cafe was pure serendipity. (发现这家咖啡馆纯属运气。)`;

function word(text: string, context?: string): WordInput {
  return { text, raw: ANSWER, from: "en", to: "zh-Hans", provider: "OpenAI", context };
}

describe("vocabulary context", () => {
  let dir: string;

  beforeEach(async () => {
    resetRaycastStub();
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "vocab-context-"));
    environment.supportPath = dir;
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("stores the encountered sentence on lookup", async () => {
    const entry = await saveWord(word("serendipity", "I met serendipity in a novel."));
    expect(entry.context).toBe("I met serendipity in a novel.");
  });

  it("keeps the existing context when a later lookup has none", async () => {
    await saveWord(word("serendipity", "I met serendipity in a novel."));
    const again = await saveWord(word("serendipity"));
    expect(again.context).toBe("I met serendipity in a novel.");
  });

  it("setWordContext attaches a sentence to an existing word", async () => {
    const entry = await saveWord(word("serendipity"));
    const updated = await setWordContext("serendipity", "We found it by serendipity.");
    expect(updated?.id).toBe(entry.id);
    expect(updated?.context).toBe("We found it by serendipity.");
    const snapshot = await readVocabulary();
    expect(snapshot.entries[0].context).toBe("We found it by serendipity.");
  });

  it("setWordContext returns undefined for an unknown word", async () => {
    expect(await setWordContext("nosuchword", "x")).toBeUndefined();
  });
});
