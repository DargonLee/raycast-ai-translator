import { SocksProxyAgent } from "socks-proxy-agent";

export type TranslateMode = "translate" | "polishing" | "summarize" | "what";

export interface TranslateQuery {
  text: string;
  detectFrom: string;
  detectTo: string;
  mode: TranslateMode;
  signal: AbortSignal;
  agent?: SocksProxyAgent;
}

export interface TranslateResult {
  original: string;
  text: string;
  from: string;
  to: string;
  error?: string;
}

export interface IModel {
  id: string;
  name: string;
  description?: string;
}

export interface IConfig {
  requireModel: boolean;
  defaultModel: IModel | undefined;
  supportCustomModel: boolean;
  listModels(apikey: string | undefined, entrypoint: string | undefined): Promise<IModel[]>;

  defaultEntrypoint: string;
  supportCustomEntrypoint: boolean;

  requireApiKey: boolean;
  hasApiKey: boolean;

  /**
   * 标记该 provider 走 OpenAI 兼容协议（`{entrypoint}` 直接收 chat 请求、`/models` 可刷列表），
   * 表单据此显示「测试连通」入口。非兼容协议（Gemini/Claude/Azure 等）不设此项。
   */
  openaiCompatible?: boolean;
}

export interface ProviderProps {
  name: string;
  apikey: string | undefined;
  apiModel: string | undefined;
  entrypoint: string;
}
