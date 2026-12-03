# 模型配置与旧 provider 体系并存，新配置优先

新增一套 `Base URL + API Key + Model` 的单配置（LocalStorage `model-config`），与原有的扩展偏好（`provider/apikey/entrypoint/apiModel`）和 `Setup Providers` 多配置列表同时保留。只要 `model-config` 存在，所有命令都只读它；没有则完全回到旧逻辑。表单里提供 `Use Legacy Providers` 一键清掉新配置。

考虑过的替代方案：直接删掉 8 家 provider 实现与整个多配置列表。那是最干净的一半代码，但 Raycast AI 走订阅、Claude/Gemini 走各自协议，删掉就再也切不回来；而且这次改造的目的只是「我不想配那么多东西」，不是「我不再需要那些协议」。先并存、用一段时间再决定是否删除，代价是界面上出现了两套配置来源。

由此带来的可辨识性要求写进了设计：表单顶部显示当前生效来源，翻译结果的 Provider 元数据在走新配置时显示 `主机名 · 模型名`，而不是容易骗人的「OpenAI」。见 `.thinkrail/context/DESIGN.md` 5.2。