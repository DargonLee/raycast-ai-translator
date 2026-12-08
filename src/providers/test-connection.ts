import fetch from "node-fetch";

export interface TestResult {
  ok: boolean;
  ms: number;
  message: string;
}

/**
 * 对 OpenAI 兼容网关发一次 1 token 的真实 chat 请求，验证连通性。
 * `entrypoint` 已是完整的 `/chat/completions` 地址。
 */
export async function testOpenAICompatible(
  entrypoint: string,
  apikey: string | undefined,
  model: string | undefined,
): Promise<TestResult> {
  if (!entrypoint) {
    return { ok: false, ms: 0, message: "Entrypoint 为空" };
  }
  const started = Date.now();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apikey && apikey !== "none") {
    headers["Authorization"] = `Bearer ${apikey}`;
  }
  try {
    const response = await fetch(entrypoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "ping" }],
        max_tokens: 1,
        stream: false,
      }),
    });
    const ms = Date.now() - started;
    if (!response.ok) {
      const snippet = (await response.text().catch(() => "")).slice(0, 200);
      return { ok: false, ms, message: `HTTP ${response.status}${snippet ? ` · ${snippet}` : ""}` };
    }
    return { ok: true, ms, message: `${ms}ms` };
  } catch (error) {
    return {
      ok: false,
      ms: Date.now() - started,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}
