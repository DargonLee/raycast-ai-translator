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
import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorText } from "./providers/utils";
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

const GRADE_ACTIONS: { grade: Grade; title: string; key: "1" | "2" | "3"; icon: Icon; color: Color }[] = [
  { grade: "again", title: "不认识", key: "1", icon: Icon.ArrowClockwise, color: Color.Red },
  { grade: "hard", title: "模糊", key: "2", icon: Icon.CircleProgress, color: Color.Yellow },
  { grade: "good", title: "认识", key: "3", icon: Icon.CheckCircle, color: Color.Green },
];

function detailMarkdown(entry: VocabEntry, revealed: boolean) {
  const head = `# ${entry.word}\n\n${entry.ipa ? `\`${entry.ipa}\`\n\n` : ""}`;
  if (!revealed) {
    return `${head}---\n\n_释义已遮住，按 ⌘⏎ 揭晓_`;
  }
  const body = entry.raw || entry.meanings.map((meaning) => `- ${meaning}`).join("\n");
  return `${head}${body}`;
}

function accessories(entry: VocabEntry) {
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
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const snapshot = await readVocabulary();
    setEntries(snapshot.entries);
    if (snapshot.degraded) {
      await showToast({
        title: "生词本已从缓存恢复",
        message: "原文件损坏，已备份为 .corrupt 文件",
        style: Toast.Style.Failure,
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const due = useMemo(() => entries?.filter((entry) => isDue(entry)) ?? [], [entries]);

  const grade = useCallback(async (entry: VocabEntry, value: Grade) => {
    try {
      const updated = await gradeWord(entry.id, value);
      if (!updated) return;
      setEntries((prev) => prev?.map((item) => (item.id === entry.id ? updated : item)));
      setRevealed((prev) => ({ ...prev, [entry.id]: false }));
      await showToast({
        title: `${entry.word} 已评分`,
        message: `下次复习：${describeDue(updated.review.dueAt)}`,
        style: Toast.Style.Success,
      });
    } catch (error) {
      await showToast({ title: "复习进度没写进去", message: getErrorText(error), style: Toast.Style.Failure });
    }
  }, []);

  const remove = useCallback(async (entry: VocabEntry) => {
    if (!(await confirmAlert({ title: `从生词本删除 ${entry.word}？` }))) return;
    try {
      await deleteWord(entry.id);
      setEntries((prev) => prev?.filter((item) => item.id !== entry.id));
    } catch (error) {
      await showToast({ title: "删除失败", message: getErrorText(error), style: Toast.Style.Failure });
    }
  }, []);

  const item = (entry: VocabEntry) => {
    const revealedNow = revealed[entry.id] ?? false;
    return (
      <List.Item
        key={entry.id}
        id={entry.id}
        icon={entry.ipa ? Icon.Book : Icon.Text}
        title={entry.word}
        subtitle={entry.meanings[0]}
        keywords={entry.meanings}
        accessories={accessories(entry)}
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

  return (
    <List
      isLoading={entries == undefined}
      isShowingDetail
      navigationTitle="Vocabulary"
      searchBarPlaceholder="搜索生词或释义"
    >
      {entries != undefined && entries.length === 0 ? (
        <List.EmptyView
          icon={Icon.Book}
          title="生词本还是空的"
          description="用 Translate 查一个英文单词，结果会自动收录到这里"
        />
      ) : (
        <>
          <List.Section title="Today" subtitle={due.length > 0 ? `${due.length} 个待复习` : "没有到期的词"}>
            {due.length > 0 ? (
              due.map(item)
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
            {(entries ?? []).map(item)}
          </List.Section>
        </>
      )}
    </List>
  );
}
