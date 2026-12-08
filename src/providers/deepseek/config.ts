import { IConfig, IModel } from "../types";
import fetch from "node-fetch";

const DEFAULT_BASE = "https://api.deepseek.com";

const fallbackModels: IModel[] = [
  { name: "deepseek-flash", id: "deepseek-flash" },
  { name: "deepseek-v4-pro", id: "deepseek-v4-pro" },
];

function modelsUrl(entrypoint: string | undefined): string {
  if (entrypoint && entrypoint !== "") {
    return entrypoint.replace("/chat/completions", "/models");
  }
  return `${DEFAULT_BASE}/models`;
}

const config: IConfig = {
  requireModel: true,
  defaultModel: { id: "deepseek-flash", name: "deepseek-flash" },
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
      console.error("Failed to fetch DeepSeek model list, using fallback:", error);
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
