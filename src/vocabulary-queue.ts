import { isDue, type VocabEntry } from "./vocabulary";

export function buildTodayQueue(entries: VocabEntry[], now: Date = new Date()): string[] {
  return entries
    .filter((entry) => isDue(entry, now))
    .sort((a, b) => {
      const byDue = new Date(a.review.dueAt).getTime() - new Date(b.review.dueAt).getTime();
      if (byDue !== 0) return byDue;
      const byCreated = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (byCreated !== 0) return byCreated;
      return a.id.localeCompare(b.id);
    })
    .map((entry) => entry.id);
}

export function nextQueueId(queue: string[], graded: string[], currentId?: string): string | undefined {
  const remaining = queue.filter((id) => !graded.includes(id));
  if (remaining.length === 0) return undefined;
  const currentIndex = currentId === undefined ? -1 : queue.indexOf(currentId);
  const after = remaining.find((id) => queue.indexOf(id) > currentIndex);
  return after ?? remaining[0];
}

export interface ReviewSession {
  queue: string[];
  graded: string[];
  selectedId?: string;
}

export function recordGrade(session: ReviewSession, id: string): ReviewSession {
  if (!session.queue.includes(id) || session.graded.includes(id)) return session;
  const graded = [...session.graded, id];
  return { ...session, graded, selectedId: nextQueueId(session.queue, graded, id) };
}

export function sessionProgress(session: ReviewSession): { done: number; total: number; complete: boolean } {
  const done = session.graded.filter((id) => session.queue.includes(id)).length;
  return { done, total: session.queue.length, complete: session.queue.length > 0 && done === session.queue.length };
}

export function dropEntry(session: ReviewSession, id: string): ReviewSession {
  const queue = session.queue.filter((queued) => queued !== id);
  const graded = session.graded.filter((gradedId) => gradedId !== id);
  const selected = session.selectedId?.startsWith("all:") ? session.selectedId.slice(4) : session.selectedId;
  const selectedId = selected === id ? nextQueueId(queue, graded, id) : session.selectedId;
  return { queue, graded, selectedId };
}
