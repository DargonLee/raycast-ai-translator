# AI Translator

个人定制的 Raycast AI 翻译扩展：查词、翻译、润色、总结，并把查过的单词积累成可复习的生词本。

## 学习闭环

**生词本** / Vocabulary
查过的单词的持久集合，存在扩展数据目录的 `vocabulary.json`。
_Avoid_: 词库、单词表

**词条** / Entry
生词本里的一条记录，身份键是原形。
_Avoid_: 卡片、item、记录

**原形** / Lemma
单词的词典形态，词条以它为身份键，`ran` 归到 `run`。
_Avoid_: 词根、原词

**收录** / Capture
一次查词结果被写入生词本的动作，只发生在单词模式的翻译。
_Avoid_: 收藏、保存、入库

**到期** / Due
词条的下次复习时间（`dueAt`）不晚于当前时刻，因此出现在 TODAY 区。
_Avoid_: 待办、需要复习

**复习档位** / Grade
自测后对词条的三档判断：认识 / 模糊 / 不认识；这个动作叫「打档位」。
_Avoid_: 评分、评分卡、难度

**熟练阶** / Level
连续「认识」的次数（0–7），决定下次间隔；代码字段是 `review.level`，新词为 0。
_Avoid_: 档位、等级、熟练度

**间隔** / Interval
两次复习之间相隔的天数，按 1/2/4/7/15/30/60 天逐级拉长，封顶后维持 60 天。
_Avoid_: 周期、复习频率

**今日队列** / Today Queue
打开 Vocabulary 命令时对当时到期的词拍下的快照，复习过程中不重排，走完才刷新。
_Avoid_: 待办列表、背词列表

**已掌握** / Mastered
`level ≥ 4` 的词条标签，即连续四次「认识」、间隔已到 7 天以上。
_Avoid_: 学完、毕业、完成

**自测** / Recall
先只给单词和音标、揭晓后才看释义的复习动作。
_Avoid_: 测验、闪卡

## 模型配置

**模型配置** / Model Config
单一网关的三项配置：Base URL、API Key、Model。
_Avoid_: 供应商、provider 设置（那是旧体系的名字）

**网关地址** / Base URL
`https://api.openai.com/v1` 这样的根地址，`/chat/completions` 与 `/models` 由它拼出。
_Avoid_: entrypoint、endpoint（完整接口地址才叫 endpoint）

**旧配置** / Legacy Providers
扩展偏好里的 `provider/apikey/entrypoint/apiModel` 与 `Setup Providers` 的多配置列表，与模型配置并存但优先级更低。
_Avoid_: 老配置、Custom 配置

**生效来源** / Effective Source
当前真正在用的配置来源：模型配置存在时是它，否则是旧配置。
_Avoid_: 当前 provider、active provider