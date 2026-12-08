import { describe, expect, it } from "vitest";
import { clozeSentence, exampleSentences, preferredCloze, recallCloze, reviewSubtitle } from "../vocabulary-cloze";

const RAW = [
  "serendipity",
  "[英语] · /ˌserənˈdɪpəti/",
  "[n.] 意外发现珍奇事物的本领；机缘凑巧",
  "例句：",
  "1. They found each other by pure serendipity.(他们纯属机缘凑巧才相遇。)",
  "2. Serendipity played a part in the discovery.(这次发现也有运气的成分。)",
  "3. A lucky serendipity brought them together.(一次幸运的巧合让他们走到一起。)",
].join("\n");

describe("exampleSentences", () => {
  it("extracts english examples containing the word, stripping numbering and translation", () => {
    expect(exampleSentences(RAW, "serendipity")).toEqual([
      "They found each other by pure serendipity.",
      "Serendipity played a part in the discovery.",
      "A lucky serendipity brought them together.",
    ]);
  });

  it("ignores meaning lines and examples without the word", () => {
    const raw = [
      "word",
      "[n.] 含义",
      "例句：",
      "1. An unrelated sentence.(无关。)",
      "2. The word appears here.(词在这。)",
    ].join("\n");
    expect(exampleSentences(raw, "word")).toEqual(["The word appears here."]);
  });

  it("returns empty when there is no example section", () => {
    expect(exampleSentences("word\n[n.] 含义", "word")).toEqual([]);
  });
});

describe("clozeSentence", () => {
  it("blanks the target word case-insensitively", () => {
    expect(clozeSentence("They found each other by pure serendipity.", "serendipity")).toBe(
      "They found each other by pure ____.",
    );
    expect(clozeSentence("Serendipity played a part.", "serendipity")).toBe("____ played a part.");
  });

  it("does not blank the word inside a longer word", () => {
    expect(clozeSentence("The category is wide.", "cat")).toBe("The category is wide.");
  });
});

describe("recallCloze", () => {
  it("rotates examples by seed and wraps around", () => {
    expect(recallCloze(RAW, "serendipity", 0)).toBe("They found each other by pure ____.");
    expect(recallCloze(RAW, "serendipity", 1)).toBe("____ played a part in the discovery.");
    expect(recallCloze(RAW, "serendipity", 3)).toBe("They found each other by pure ____.");
  });

  it("returns undefined when no example contains the word", () => {
    expect(recallCloze("word\n[n.] 含义", "word", 0)).toBeUndefined();
  });
});

describe("preferredCloze", () => {
  it("clozes the personal context sentence first", () => {
    expect(
      preferredCloze({ raw: RAW, word: "serendipity", context: "I met serendipity in a novel.", reviews: 0 }),
    ).toBe("I met ____ in a novel.");
  });

  it("falls back to rotated raw examples when there is no context", () => {
    expect(preferredCloze({ raw: RAW, word: "serendipity", reviews: 1 })).toBe("____ played a part in the discovery.");
  });

  it("falls back when the context does not contain the word", () => {
    expect(preferredCloze({ raw: RAW, word: "serendipity", context: "没有这个词的句子。", reviews: 0 })).toBe(
      "They found each other by pure ____.",
    );
  });
});

describe("reviewSubtitle", () => {
  const meanings = ["机缘凑巧"];

  it("hides the meaning during recall until revealed", () => {
    expect(reviewSubtitle({ meanings, revealed: false, recall: true })).toBe("释义已遮住");
    expect(reviewSubtitle({ meanings, revealed: false, recall: true, cloze: "a ____ b" })).toBe("a ____ b");
  });

  it("shows the meaning after reveal or outside recall", () => {
    expect(reviewSubtitle({ meanings, revealed: true, recall: true })).toBe("机缘凑巧");
    expect(reviewSubtitle({ meanings, revealed: false, recall: false })).toBe("机缘凑巧");
  });
});
