import { IConfig, IModel } from "../types";
import fetch from "node-fetch";

const DEFAULT_BASE = "https://api.minimax.cn/v1";

const fallbackModels: IModel[] = [
  { name: "MiniMax-M3.1-Flash", id: "MiniMax-M3.1-Flash" },
  { name: "MiniMax-M4", id: "MiniMax-M4" },
  { name: "MiniMax-M3", id: "MiniMax-M3" },
];

function modelsUrl(entrypoint: string | undefined): string {
  if (entrypoint && entrypoint !== "") {
    return entrypoint.replace("/chat/completions", "/models");
  }
  return `${DEFAULT_BASE}/models`;
}

const config: IConfig = {
  requireModel: true,
  defaultModel: { id: "MiniMax-M3.1-Flash", name: "MiniMax-M3.1-Flash" },
  supportCustomModel: true,
  async listModels(apikey: string | undefined, entrypoint: string | undefined): Promise<IModel[]> {
    try {
      const headers: Record<string, string> = {};
      if (apikey && apikey !== "none") {
        headers["Authorization"] = `Bearer ${apikey}`;
      }
      const resp = await fetch(modelsUrl(entrypoint), { method: "GET", headers });
      if (resp.ok) {
        const data = (await resp.json()) as { data?: { id: string }[] };
        if (Array.isArray(data.data) && data.data.length > 0) {
          return data.data.map((m) => ({ id: m.id, name: m.id }));
        }
      }
    } catch (error) {
      console.error("Failed to fetch MiniMax model list, using fallback:", error);
    }
    return fallbackModels;
  },
  defaultEntrypoint: `${DEFAULT_BASE}/chat/completions`,
  supportCustomEntrypoint: true,
  requireApiKey: true,
  hasApiKey: true,
  openaiCompatible: true,
};

export default config;
