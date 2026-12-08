import {
  Action,
  ActionPanel,
  Color,
  confirmAlert,
  Icon,
  LaunchType,
  launchCommand,
  List,
  showInFinder,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getErrorText } from "./providers/utils";
import { preferredCloze, reviewSubtitle } from "./vocabulary-cloze";
import { ContextForm } from "./views/context-form";
import {
  deleteWord,
  describeDue,
  gradeWord,
  isDue,
  levelLabel,
  readVocabulary,
  VocabEntry,
  vocabularyPath,
  type Grade,
} from "./vocabulary";
import { importFromHistory } from "./vocabulary-import";
import {
  buildTodayQueue,
  dropEntry,
  reconcileSession,
  recordGrade,
  sessionProgress,
  type ReviewSession,
} from "./vocabulary-queue";

const GRADE_ACTIONS: { grade: Grade; title: string; key: "1" | "2" | "3"; icon: Icon }[] = [
  { grade: "again", title: "不认识", key: "1", icon: Icon.ArrowClockwise },
  { grade: "hard", title: "模糊", key: "2", icon: Icon.CircleProgress },
  { grade: "good", title: "认识", key: "3", icon: Icon.CheckCircle },
];

function detailMarkdown(entry: VocabEntry, revealed: boolean) {
  const head = `# ${entry.word}\n\n${entry.ipa ? `\`${entry.ipa}\`\n\n` : ""}`;
  if (!revealed) {
    const cloze = preferredCloze({
      raw: entry.raw,
      word: entry.word,
      context: entry.context,
      reviews: entry.review.reviews,
    });
    const prompt = cloze ? `> ${cloze}\n\n_先回忆空格处的词，按 ⌘⏎ 揭晓_` : "_释义已遮住，按 ⌘⏎ 揭晓_";
    return `${head}---\n\n${prompt}`;
  }
  const body = entry.raw || entry.meanings.map((meaning) => `- ${meaning}`).join("\n");
  return `${head}${body}`;
}

function dueAccessories(entry: VocabEntry, isGraded: boolean) {
  if (isGraded) {
    return [{ tag: { value: "已判定", color: Color.Green } }];
  }
  return [{ tag: { value: "待复习", color: Color.Red } }, { text: describeDue(entry.review.dueAt) }];
}

function libraryAccessories(entry: VocabEntry) {
  const due = isDue(entry);
  return [
    due
      ? { tag: { value: "待复习", color: Color.Red } }
      : { tag: { value: levelLabel(entry.review.level), color: entry.review.level >= 4 ? Color.Green : Color.Blue } },
    { text: due ? "今天" : describeDue(entry.review.dueAt) },
  ];
}

export default function Command() {
  const [entries, setEntries] = useState<VocabEntry[]>();
  const [session, setSession] = useState<ReviewSession>({ queue: [], graded: [] });
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const grading = useRef(new Set<string>());
  const importing = useRef(false);
  const sessionRef = useRef<ReviewSession>(session);

  const updateSession = useCallback((next: ReviewSession) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const refreshEntries = useCallback(async () => {
    const snapshot = await readVocabulary();
    setEntries(snapshot.entries);
    if (snapshot.degraded) {
      await showToast({
        title: "生词本已从缓存恢复",
        message: "原文件损坏，已备份为 .corrupt 文件",
        style: Toast.Style.Failure,
      });
    }
    return snapshot;
  }, []);

  const load = useCallback(async () => {
    const snapshot = await refreshEntries();
    const today = buildTodayQueue(snapshot.entries);
    updateSession({ queue: today, graded: [], selectedId: today[0] });
  }, [refreshEntries, updateSession]);

  useEffect(() => {
    void load();
  }, [load]);

  const byId = useMemo(() => new Map((entries ?? []).map((entry) => [entry.id, entry])), [entries]);
  const queueEntries = useMemo(
    () => session.queue.map((id) => byId.get(id)).filter((entry): entry is VocabEntry => entry != undefined),
    [session.queue, byId],
  );
  const progress = sessionProgress(session);
  const libraryEntries = useMemo(
    () => [...(entries ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [entries],
  );

  const grade = useCallback(
    async (entry: VocabEntry, value: Grade) => {
      const before = sessionRef.current;
      const inQueue = before.queue.includes(entry.id);
      if (grading.current.has(entry.id) || (inQueue && before.graded.includes(entry.id))) return;
      grading.current.add(entry.id);
      try {
        const updated = await gradeWord(entry.id, value);
        if (!updated) return;
        setEntries((prev) => prev?.map((item) => (item.id === entry.id ? updated : item)));
        setRevealed((prev) => ({ ...prev, [entry.id]: false }));
        if (!inQueue) {
          await showToast({
            title: `${entry.word} 已判定`,
            message: `下次复习：${describeDue(updated.review.dueAt)}`,
            style: Toast.Style.Success,
          });
          return;
        }
        const nextSession = recordGrade(sessionRef.current, entry.id);
        const nextProgress = sessionProgress(nextSession);
        updateSession(nextSession);
        await showToast({
          title: nextProgress.complete ? "今日已完成" : `${entry.word} 已判定`,
          message: `下次复习：${describeDue(updated.review.dueAt)} · 本次 ${nextProgress.done}/${nextProgress.total}`,
          style: Toast.Style.Success,
        });
        if (nextProgress.complete) {
          await load();
        }
      } catch (error) {
        await showToast({ title: "复习进度没写进去", message: getErrorText(error), style: Toast.Style.Failure });
      } finally {
        grading.current.delete(entry.id);
      }
    },
    [load, updateSession],
  );

  const importHistory = useCallback(async () => {
    if (importing.current) return;
    importing.current = true;
    try {
      const result = await importFromHistory();
      const imported = result.added + result.merged;
      if (imported > 0) {
        const snapshot = await refreshEntries();
        updateSession(reconcileSession(sessionRef.current, snapshot.entries));
      }
      await showToast({
        title: imported > 0 ? "历史导入完成" : "没有可导入的词",
        message: `新增 ${result.added} · 合并 ${result.merged} · 跳过 ${result.skipped}`,
        style: imported > 0 ? Toast.Style.Success : Toast.Style.Failure,
      });
    } catch (error) {
      await showToast({ title: "历史导入失败", message: getErrorText(error), style: Toast.Style.Failure });
    } finally {
      importing.current = false;
    }
  }, [refreshEntries, updateSession]);

  const remove = useCallback(async (entry: VocabEntry) => {
    if (!(await confirmAlert({ title: `从生词本删除 ${entry.word}？` }))) return;
    try {
      await deleteWord(entry.id);
      setEntries((prev) => prev?.filter((item) => item.id !== entry.id));
      setSession((prev) => dropEntry(prev, entry.id));
    } catch (error) {
      await showToast({ title: "删除失败", message: getErrorText(error), style: Toast.Style.Failure });
    }
  }, []);

  const item = (entry: VocabEntry, accessories: ReturnType<typeof dueAccessories>, idPrefix = "", recall = false) => {
    const revealedNow = revealed[entry.id] ?? false;
    const cloze = preferredCloze({
      raw: entry.raw,
      word: entry.word,
      context: entry.context,
      reviews: entry.review.reviews,
    });
    return (
      <List.Item
        key={`${idPrefix}${entry.id}`}
        id={`${idPrefix}${entry.id}`}
        icon={entry.ipa ? Icon.Book : Icon.Text}
        title={entry.word}
        subtitle={reviewSubtitle({ meanings: entry.meanings, revealed: revealedNow, recall, cloze })}
        keywords={entry.meanings}
        accessories={accessories}
        detail={<List.Item.Detail markdown={detailMarkdown(entry, revealedNow)} />}
        actions={
          <ActionPanel>
            <ActionPanel.Section title="Recall">
              <Action
                title={revealedNow ? "Hide Meaning" : "Reveal Meaning"}
                icon={revealedNow ? Icon.EyeSlash : Icon.Eye}
                shortcut={{ modifiers: ["cmd"], key: "return" }}
                onAction={() => setRevealed((prev) => ({ ...prev, [entry.id]: !revealedNow }))}
              />
            </ActionPanel.Section>
            <ActionPanel.Section title="Grade">
              {GRADE_ACTIONS.map((action) => (
                <Action
                  key={action.grade}
                  title={action.title}
                  icon={action.icon}
                  shortcut={{ modifiers: ["cmd"], key: action.key }}
                  onAction={() => void grade(entry, action.grade)}
                />
              ))}
            </ActionPanel.Section>
            <ActionPanel.Section title="Word">
              <Action.Push
                title="Set Context Sentence"
                icon={Icon.Link}
                target={<ContextForm word={entry.word} initial={entry.context} onDone={() => void refreshEntries()} />}
              />
              <Action
                title="Look Up Again"
                icon={Icon.MagnifyingGlass}
                onAction={() =>
                  launchCommand({
                    name: "translate",
                    type: LaunchType.UserInitiated,
                    context: { mode: "translate", txt: entry.word, autoStart: true },
                  })
                }
              />
              <Action.CopyToClipboard
                title="Copy Word"
                content={entry.word}
                shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
              />
              <Action.CopyToClipboard title="Copy Meaning" content={entry.meanings.join("\n")} />
            </ActionPanel.Section>
            <ActionPanel.Section title="Vocabulary">
              <Action
                title="Import From History"
                icon={Icon.Clock}
                shortcut={{ modifiers: ["cmd"], key: "i" }}
                onAction={() => void importHistory()}
              />
              <Action
                title="Show Vocabulary File"
                icon={Icon.Finder}
                shortcut={{ modifiers: ["shift", "cmd"], key: "o" }}
                onAction={() => showInFinder(vocabularyPath())}
              />
              <Action
                title="Delete Word"
                icon={{ source: Icon.Trash, tintColor: Color.Red }}
                style={Action.Style.Destructive}
                shortcut={{ modifiers: ["ctrl"], key: "x" }}
                onAction={() => void remove(entry)}
              />
            </ActionPanel.Section>
          </ActionPanel>
        }
      />
    );
  };

  const todaySubtitle = progress.total > 0 ? `本次 ${progress.done}/${progress.total}` : "没有到期的词";

  return (
    <List
      isLoading={entries == undefined}
      isShowingDetail
      selectedItemId={session.selectedId}
      onSelectionChange={(id) =>
        setSession((prev) => (prev.selectedId === id ? prev : { ...prev, selectedId: id ?? undefined }))
      }
      navigationTitle="Vocabulary"
      searchBarPlaceholder="搜索生词或释义"
    >
      {entries != undefined && entries.length === 0 ? (
        <List.EmptyView
          icon={Icon.Book}
          title="生词本还是空的"
          description="用 Translate 查一个英文单词，结果会自动收录到这里"
          actions={
            <ActionPanel>
              <Action title="Import From History" icon={Icon.Clock} onAction={() => void importHistory()} />
            </ActionPanel>
          }
        />
      ) : (
        <>
          <List.Section title="Today" subtitle={todaySubtitle}>
            {queueEntries.length > 0 ? (
              queueEntries.map((entry) =>
                item(entry, dueAccessories(entry, session.graded.includes(entry.id)), "", true),
              )
            ) : (
              <List.Item
                icon={Icon.CheckCircle}
                title="今天复习完了"
                subtitle="明天再来"
                detail={<List.Item.Detail markdown={"# 没有到期的词\n\n今天没有要复习的词，去查点新的吧。"} />}
                actions={
                  <ActionPanel>
                    <Action
                      title="Show Vocabulary File"
                      icon={Icon.Finder}
                      onAction={() => showInFinder(vocabularyPath())}
                    />
                  </ActionPanel>
                }
              />
            )}
          </List.Section>
          <List.Section title="All Words" subtitle={`${entries?.length ?? 0}`}>
            {libraryEntries.map((entry) => item(entry, libraryAccessories(entry), "all:"))}
          </List.Section>
        </>
      )}
    </List>
  );
}
