import { Action, ActionPanel, Form, Icon, showToast, Toast, useNavigation } from "@raycast/api";
import { useState } from "react";
import { getErrorText } from "../providers/utils";
import { setWordContext } from "../vocabulary";

export function ContextForm(props: { word: string; initial?: string; onDone?: () => void }) {
  const { pop } = useNavigation();
  const [value, setValue] = useState(props.initial ?? "");

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed) {
      await showToast({ title: "语境句不能为空", style: Toast.Style.Failure });
      return;
    }
    try {
      const updated = await setWordContext(props.word, trimmed);
      if (!updated) {
        await showToast({ title: "生词本里没有这个词", style: Toast.Style.Failure });
        return;
      }
      await showToast({ title: "已保存语境句", style: Toast.Style.Success });
      props.onDone?.();
      pop();
    } catch (error) {
      await showToast({ title: "保存语境句失败", message: getErrorText(error), style: Toast.Style.Failure });
    }
  };

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Context" icon={Icon.Checkmark} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="context"
        title="语境句"
        placeholder="粘贴你当时遇到这个词的句子，复习时会优先挖空它"
        value={value}
        onChange={setValue}
      />
    </Form>
  );
}
