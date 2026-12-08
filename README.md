# AI Translator

基于 ChatGPT API 的 [Raycast](https://www.raycast.com/) 翻译扩展。

> 本项目 fork 自 [douo/raycast-openai-translator](https://github.com/douo/raycast-openai-translator)（MIT），作为个人定制版本的基线。

https://user-images.githubusercontent.com/743074/226975894-de840861-d1c9-4c9e-8fe1-636f568570fe.mov


# Insipired By

- [yetone/openai-translator](https://github.com/yetone/openai-translator)
- [abielzulio/chatgpt-raycast](https://github.com/abielzulio/chatgpt-raycast)
- [yihong0618/iWhat](https://github.com/yihong0618/iWhat)

# 安装

## 商店

[Raycast OpenAI Translator](https://www.raycast.com/douo/openai-translator)

## 手动

``` shell
cd ~/Desktop/Github/raycast-ai-translator
npm install && npm run dev
```

扩展成功显示后就可以 `Ctrl-c` 结束 npm 进程，扩展能继续使用。

# 功能

![Intro](doc/configuration.png)

所有 provider 都在 `Setup Providers` 命令里管理 —— 内置 DeepSeek / Kimi / MiniMax 等 OpenAI 兼容网关，支持自定义模型、刷新模型列表与一键测试连通；扩展设置里不再有 Provider / Key / Entrypoint / Model 配置项。

![Setup Provider](doc/setup-provider.png)

## 主要功能

- 划词翻译
- 截图翻译
- 剪切板文本翻译
- 可绑定全局快捷键(需要手动去 Raycast 插件配置页配置)

![openai-translator-10](https://user-images.githubusercontent.com/743074/226171648-d138308b-837e-4b79-a84e-3f2173958066.png)

![Actions](doc/actions.png)

## 生词本

查过的单词会被自动收录，第二天（和以后）再复习。

- 用 `Translate` 查一个单词（目标语言为中文、输入是单个词）时，结果自动写入生词本；长句、润色、总结不会进。
- `Vocabulary` 命令：`Today` 区只放今天到期的词，`All Words` 全量可搜。
- 选中词后释义默认遮住，`⌘⏎` 揭晓；`⌘1` 不认识、`⌘2` 模糊、`⌘3` 认识 —— 评分决定下次到期：认识按 1/2/4/7/15/30/60 天逐级拉长，模糊明天再见，不认识回到第 1 天。
- 词库文件在 Raycast 扩展数据目录的 `vocabulary.json`，`⇧⌘O` 可在 Finder 里打开；同一个词重复查询会合并为一条并保留复习进度。

## 配置网关（Setup Providers）

`Setup Providers` 命令里除了原有协议，还内置了一批 OpenAI 兼容网关：**OpenAI / DeepSeek / Kimi / MiniMax / Moonshot / Groq / Ollama**。每个只填 `Entrypoint + API Key + Model` 三项：

- `⌘⇧R` 从 `/models` 刷新出模型列表（也可选 `Custom…` 手填模型名）。
- `⌘T` 发一次 1 token 的真实请求测试连通，成功显示耗时、失败显示状态码与响应片段（仅 OpenAI 兼容网关有此动作）。

选中的那条在所有翻译命令里生效；`⇧⌘O` 之外，列表里随时可以增删、切换多个 provider。

## 翻译模式

![Commands](doc/commands.png)

- 翻译
- 润色
- 总结
- What/What is it?(文本识别)

![Translate](doc/translate.png)
![What](doc/what-zh.png)

## 多 LLM 支持

![Multi LLM](doc/multi-llm.png)

- [OpenAI ChatGPT](https://chat.openai.com/)
- [DeepSeek](https://www.deepseek.com/)
- [Kimi (Moonshot)](https://www.moonshot.cn/)
- [MiniMax](https://www.minimax.io/)
- [Raycast AI](https://www.raycast.com/pro)
- [Azure OpenAI Service](https://azure.microsoft.com/en-us/products/cognitive-services/openai-service)
- [Gemini](https://gemini.google.com/)
- [Claude](https://claude.ai/)
- [Groq](https://groq.com/)
- [Moonshot](https://moonshot.cn/)
- [Ollama](https://ollama.com/)

### OpenAI ChatGPT

- API Entrypoint：https://api.openai.com/v1/chat/completions
- API Key: 获取你的 [OpenAI](https://platform.openai.com/account/api-keys) API Key.
- API Model: gpt-3.5-turbo/etc

### Raycast AI

- API Entrypoint：none
- API Key: none
- API Model: 无需配置

需要 [Raycast Pro](https://www.raycast.com/pro) 才能支持。

### Azure OpenAI Service

- API Entrypoint：`https://${resourceName}.openai.azure.com/openai/deployments/${deployName}/chat/completions?api-version=${apiVersion}`
- API Key: [Azure](https://portal.azure.com/) -> Azure OpenAI -> Keys and Endpoint
- API Model: 无需配置

### Gemini

- API Key: [Google AI Studio -> Get API Key](https://aistudio.google.com/app/apikey)

### Claude

- API Key: [Anthrop Console](https://console.anthropic.com/settings/keys)

### Groq

- API Key: [GroqCloud](https://console.groq.com/keys)

### Moonshot

- API Key: [Moonshot AI](https://platform.moonshot.cn/console/api-keys)

### DeepSeek

- API Entrypoint：https://api.deepseek.com/chat/completions
- API Key: [DeepSeek](https://platform.deepseek.com/api_keys)
- API Model: deepseek-flash / deepseek-v4-pro

### Kimi

- API Entrypoint：https://api.moonshot.cn/v1/chat/completions
- API Key: [Kimi 开放平台](https://platform.kimi.com/console/api-keys)
- API Model: kimi-k3.1-pro / kimi-k3 等

### MiniMax

- API Entrypoint：https://api.minimax.cn/v1/chat/completions
- API Key: [MiniMax](https://platform.minimaxi.com/)
- API Model: MiniMax-M3.1-Flash / MiniMax-M4 / MiniMax-M3

### Ollama

[OpenAI compatibility](https://ollama.com/blog/openai-compatibility)

## 其他

- [x] 历史记录
- [x] 文本复制
- [x] 流式文本显示
- [x] 手动指定文本语言（自动检测在混合有多语言字符的情况下还不太靠谱）
- [x] 自定义 API URL
- [X] Proxy
- [ ] i18n
- [ ] TTS

![Stream UI](doc/stream-text.png)
![Lang Dropdown](doc/lang-dropdown.png)
![Empty](doc/empty.png)

# 如何配置划词搜索

- 进入扩展配置（`⌘+⇧+,`）
  1. 选择 "Query Selected"
  2. 如下图所示配置快捷键
  3. 确保 "Query Mode" 为 "Translate"

![打开全局快捷键](doc/query-selected.png)
