import { describe, expect, it } from "vitest";
import {
  buildTodayQueue,
  dropEntry,
  nextQueueId,
  reconcileSession,
  recordGrade,
  sessionProgress,
} from "../vocabulary-queue";
import type { VocabEntry } from "../vocabulary";

function entry(id: string, dueAt: string, createdAt = "2026-01-01T00:00:00.000Z"): VocabEntry {
  return {
    id,
    word: id,
    queried: id,
    parts: [],
    meanings: [],
    raw: "",
    from: "en",
    to: "zh-Hans",
    createdAt,
    updatedAt: createdAt,
    lookups: 1,
    review: { level: 0, dueAt, reviews: 0 },
  };
}

describe("buildTodayQueue", () => {
  it("keeps only due words and puts the longest overdue first", () => {
    const now = new Date("2026-03-10T12:00:00.000Z");
    const entries = [
      entry("due-today", "2026-03-10T08:00:00.000Z"),
      entry("not-due", "2026-03-11T00:00:00.000Z"),
      entry("overdue-two-days", "2026-03-08T08:00:00.000Z"),
      entry("new-word-tonight", "2026-03-11T00:00:00.000Z"),
    ];

    expect(buildTodayQueue(entries, now)).toEqual(["overdue-two-days", "due-today"]);
  });

  it("breaks ties by the time the word was added", () => {
    const now = new Date("2026-03-10T12:00:00.000Z");
    const entries = [
      entry("later", "2026-03-09T08:00:00.000Z", "2026-03-02T00:00:00.000Z"),
      entry("earlier", "2026-03-09T08:00:00.000Z", "2026-03-01T00:00:00.000Z"),
    ];

    expect(buildTodayQueue(entries, now)).toEqual(["earlier", "later"]);
  });

  it("is a snapshot: later changes to the entry list do not reorder or extend the queue", () => {
    const now = new Date("2026-03-10T12:00:00.000Z");
    const entries = [entry("a", "2026-03-09T08:00:00.000Z")];
    const queue = buildTodayQueue(entries, now);

    entries.push(entry("b", "2026-03-08T08:00:00.000Z"));

    expect(queue).toEqual(["a"]);
  });
});

describe("nextQueueId", () => {
  it("starts at the head when nothing has been graded yet", () => {
    expect(nextQueueId(["a", "b", "c"], [])).toBe("a");
  });

  it("skips what is already graded and moves down the queue", () => {
    expect(nextQueueId(["a", "b", "c"], ["a"])).toBe("b");
  });

  it("wraps around when the tail is graded", () => {
    expect(nextQueueId(["a", "b", "c"], ["b", "c"], "a")).toBe("a");
  });

  it("reports that the queue is finished", () => {
    expect(nextQueueId(["a", "b"], ["a", "b"])).toBeUndefined();
  });

  it("has nothing to select when the queue is empty", () => {
    expect(nextQueueId([], [])).toBeUndefined();
  });

  it("falls back to the first ungraded word when the current one is not in the queue", () => {
    expect(nextQueueId(["a", "b"], [], "outside")).toBe("a");
  });
});

describe("review session", () => {
  it("counts only words that belong to the snapshot", () => {
    const session = { queue: ["a", "b"], graded: [], selectedId: "a" };

    const afterGradingAnOutsideWord = recordGrade(session, "outside");

    expect(afterGradingAnOutsideWord).toEqual(session);
    expect(sessionProgress(afterGradingAnOutsideWord)).toEqual({ done: 0, total: 2, complete: false });
  });

  it("ignores a second grading of the same word", () => {
    const session = { queue: ["a", "b"], graded: ["a"], selectedId: "b" };

    expect(recordGrade(session, "a")).toEqual(session);
  });

  it("advances the selection and reports completion", () => {
    const session = { queue: ["a", "b"], graded: [], selectedId: "a" };

    const half = recordGrade(session, "a");
    const done = recordGrade(half, "b");

    expect(half.selectedId).toBe("b");
    expect(sessionProgress(half)).toEqual({ done: 1, total: 2, complete: false });
    expect(sessionProgress(done)).toEqual({ done: 2, total: 2, complete: true });
    expect(done.selectedId).toBeUndefined();
  });

  it("keeps the snapshot consistent when a queued word is deleted", () => {
    const session = { queue: ["a", "b", "c"], graded: ["a"], selectedId: "b" };

    const after = dropEntry(session, "b");

    expect(after.queue).toEqual(["a", "c"]);
    expect(after.graded).toEqual(["a"]);
    expect(after.selectedId).toBe("c");
  });

  it("clears a selection that belonged to the deleted library row", () => {
    const session = { queue: [], graded: [], selectedId: "all:a" };

    const after = dropEntry(session, "a");

    expect(after.selectedId).toBeUndefined();
  });

  it("ends at nothing when the last ungraded word is deleted", () => {
    const session = { queue: ["a"], graded: [], selectedId: "a" };

    const after = dropEntry(session, "a");

    expect(after.queue).toEqual([]);
    expect(after.selectedId).toBeUndefined();
  });
});

describe("reconcileSession", () => {
  const entry = (id: string, dueAt: string) =>
    ({
      id,
      word: id,
      queried: id,
      parts: [],
      meanings: [],
      raw: "",
      from: "en",
      to: "zh-Hans",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      lookups: 1,
      review: { level: 0, dueAt, reviews: 0 },
    }) satisfies VocabEntry;

  it("drops an ungraded word that is no longer due, but keeps a graded one in the snapshot", () => {
    const session = { queue: ["graded", "stale"], graded: ["graded"], selectedId: "stale" };

    const after = reconcileSession(session, [
      entry("graded", "2026-12-31T00:00:00.000Z"),
      entry("stale", "2026-12-31T00:00:00.000Z"),
    ]);

    expect(after.queue).toEqual(["graded"]);
    expect(after.graded).toEqual(["graded"]);
    expect(after.selectedId).toBeUndefined();
  });

  it("drops words that no longer exist and moves the selection on", () => {
    const session = { queue: ["gone", "next"], graded: [], selectedId: "gone" };

    const after = reconcileSession(session, [entry("next", "2020-01-01T00:00:00.000Z")]);

    expect(after.queue).toEqual(["next"]);
    expect(after.selectedId).toBe("next");
  });
});
