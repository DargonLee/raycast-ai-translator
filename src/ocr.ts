/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  closeMainWindow,
  environment,
  getPreferenceValues,
  launchCommand,
  LaunchType,
  PopToRootType,
  showHUD,
  updateCommandMetadata,
} from "@raycast/api";
import { spawnSync } from "child_process";
import fs from "fs";
import { TranslateMode } from "./providers/types";

async function fetchUnreadNotificationCount() {
  return 10;
}

function screencapture(file: string) {
  const { status } = spawnSync("/usr/sbin/screencapture", ["-i", file], { stdio: "ignore" });

  return status;
}

export default async function Command() {
  const { mode, language, level, customWords } = getPreferenceValues<{
    mode: TranslateMode;
    language: string;
    level: string;
    customWords: string;
  }>();
  await closeMainWindow({ clearRootSearch: true });
  const ocrPath = `${environment.assetsPath}/ocr_img`;
  const binary = `${environment.assetsPath}/ocr`;
  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const tmpFile = `${ocrPath}/${Date.now()}.png`;
  await fs.promises.mkdir(ocrPath, { recursive: true });
  try {
    await fs.promises.access(binary, fs.constants.X_OK);
  } catch {
    await fs.promises.chmod(binary, 0o775);
  }
  screencapture(tmpFile);
  if (fs.existsSync(tmpFile)) {
    showHUD("Processing...");
    await delay(1);

    const { status, stdout, stderr } = spawnSync(binary, [tmpFile, language, `"${customWords}"`, level, mode]);
    if (status != 0) {
      showHUD(`Failed:${stderr ? stderr.toString() : "none"}`);
    } else {
      await launchCommand({
        name: mode,
        type: LaunchType.UserInitiated,
        context: {
          txt: stdout.toString(),
          mode,
          img: tmpFile,
        },
      });
    }
  } else {
    showHUD("Cancel");
  }
}
