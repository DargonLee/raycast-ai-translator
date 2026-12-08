# 查词之后如何真正记住：记忆机制调研

> 面向 ai-translator 生词本/复习。产品机制取官方一手来源，认知结论取原始论文；未核实处已标注。

## ① 结论摘要
- 长期记住靠**主动检索 + 间隔重复**，而非重读。本扩展「遮释义→⌘⏎揭晓→⌘1/2/3 评分」已是检索+SRS 雏形，方向正确（[Dunlosky 2013](https://doi.org/10.1177/1529100612453266)、[Roediger 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x)、[Cepeda 2006](https://doi.org/10.1037/0033-2909.132.3.354)）。
- **个人语境/场景带入**有多条独立证据收敛支持，但属间接外推、且情境依存经典实验存在复制失败 → 支持强度**中等**，宜作记忆锚点而非唯一语境。
- **语境多样性**比单一场景更利于迁移到新语境（[Norman 2023](https://doi.org/10.1177/17470218221126976)）→ 个人原句应与多例句并存。
- 性价比最高的第一步：复习卡 **cloze 挖空已有例句** + **堵住释义泄漏**（零新增数据）。

## ② 产品机制对照（官方来源）
| 产品 | 记忆机制 | 来源 |
|---|---|---|
| Anki | 主动回忆+间隔重复；cloze 挖空；主张「语言要在句子语境中学」「自制卡最有效」；FSRS 用复习历史机器学习优化间隔 | [studying](https://docs.ankiweb.net/studying.html)/[editing](https://docs.ankiweb.net/editing.html)/[getting-started](https://docs.ankiweb.net/getting-started.html)/[FSRS](https://docs.ankiweb.net/deck-options.html) |
| Mochi | 间隔重复(默认)+可选 FSRS；cloze/可要求打字填词；笔记即卡 | [reviewing](https://mochi.cards/docs/reviewing/)/[cloze](https://mochi.cards/docs/reviewing/cloze-deletions/) |
| SuperMemo | SM 算法+增量阅读；20 规则含 cloze(5)、图像(6)、助记(7)、**个性化举例(14)**、情绪(15)、语境线索(16) | [20 rules](https://super-memory.com/articles/20rules.htm) |
| 不背单词 | 150万+影视**原声例句**(真实语境)、艾宾浩斯智能复习、词根词缀、拼写测试 | [App Store](https://apps.apple.com/cn/app/id698570469) |
| 墨墨 | 1200亿记忆行为数据定位遗忘临界点(KDD/TKDE 论文)、千万用户助记库、例句、**我的例句/我的助记**(个人化)、云词本 | [App Store](https://apps.apple.com/cn/app/id888483369)/[官网](https://www.maimemo.com/) |
| 欧路词典 | 生词本+单词复习/自定计划、50万例句库、笔记/录音/图片、划词取词；欧路背单词:原声例句+艾宾浩斯 | [官网](https://www.eudic.net/v4/en/app/eudic)/[背单词 App Store](https://apps.apple.com/cn/app/id998437373) |
| Quizlet | Learn 自适应检索(选择→书写、难度递进、智能评分)、Test 自测；官方称 spaced repetition | [help](https://help.quizlet.com/hc/zh-cn/articles/360030841732)/[App Store](https://apps.apple.com/app/id546473125) |

## ③ 认知科学依据（原始论文）
- **检索练习**：测试比重读更利长期保持。Roediger & Karpicke 2006, *Psych Science* 17(3):249–255. [DOI](https://doi.org/10.1111/j.1467-9280.2006.01693.x)
- **间隔效应**：分散练习优于集中。Cepeda et al. 2006, *Psych Bulletin* 132(3):354–380. [DOI](https://doi.org/10.1037/0033-2909.132.3.354)
- **语境多样性**：语境数比词频更能预测词汇加工（Adelman et al. 2006, *Psych Science* 17(9):814–823 [DOI](https://doi.org/10.1111/j.1467-9280.2006.01787.x)）；多样语境→更好泛化到新语境，单一重复语境→只在原语境占优（Norman et al. 2023, *QJEP* 76(7):1658–1671 [DOI](https://doi.org/10.1177/17470218221126976)）。
- **自我参照效应**：与自我关联的编码记忆更好。Rogers, Kuiper & Kirker 1977, *JPSP* 35(9):677–688 [DOI](https://doi.org/10.1037/0022-3514.35.9.677)；Symons & Johnson 1997 元分析, *Psych Bulletin* 121(3):371–394 [DOI](https://doi.org/10.1037/0033-2909.121.3.371)。
- **生成效应**：自己生成>被动阅读。Slamecka & Graf 1978, *JEP:HLM* 4(6):592–604. [DOI](https://doi.org/10.1037/0278-7393.4.6.592)
- **双重编码**：言语+图像双通道记忆更好。Clark & Paivio 1991, *Educ Psychol Rev* 3(3):149–210. [DOI](https://doi.org/10.1007/BF01320076)
- **情境依存记忆**：编码情境可作提取线索。Godden & Baddeley 1975, *BJP* 66(3):325–331 [DOI](https://doi.org/10.1111/j.2044-8295.1975.tb01468.x)；**注意** 2021 复制研究未复现回忆优势（Murre, *R Soc Open Sci* [DOI](https://doi.org/10.1098/rsos.200724)）。

## ④ 个人语境/场景带入的证据
- **机制收敛**：自我参照（把词挂到自身经历）+ 生成（自己造/补句）+ 情境依存（回到当时场景作线索）三条独立证据都指向「个人化语境有益」。
- **产品一手实践**：SuperMemo 规则14 明言「Personalize and provide examples…personalization might be the most effective way」，称个人化例子抗干扰、省时（[20 rules](https://super-memory.com/articles/20rules.htm)）；墨墨设「我的例句/我的助记」（[官网](https://www.maimemo.com/)）；Anki 主张语言在句子语境中学、鼓励自制卡（[editing](https://docs.ankiweb.net/editing.html)）；不背单词用真实影视语境（非个人但真实，[App Store](https://apps.apple.com/cn/app/id698570469)）。
- **强度评估：中等偏强但间接**。① 经典 SRE 多用形容词自我描述判断，并非「L2 词汇+个人遭遇句」，外推需谨慎；② 情境依存潜水实验有复制失败，场景线索不如早期认为的稳健；③ **未找到直接 RCT 证明「记录查词原句提升词汇长期保持」→ 此论断标注为推断**；④ Norman 2023 提示单一场景利原境回忆、不利迁移 → 个人原句作锚点，须配多样例句。

## ⑤ 映射到本扩展的功能候选（按价值/成本排序）
**现有数据**：`VocabEntry.raw` 已含 3 条双语例句（word-mode prompt 生成），复习揭晓时展示 raw；meanings/ipa/parts 齐全；review 已遮释义+⌘⏎+⌘1/2/3。**缺口**：`WordInput`/`VocabEntry` 无 context 字段，查词只存单词本身（`content.tsx` saveWord text=word）；`review.tsx` 列表 subtitle 常显 `meanings[0]`，遮释义时仍泄漏答案。

1. **高价值/低成本｜复习 cloze 挖空例句**：用 raw 已有例句遮目标词，先回忆/填词再 ⌘⏎ 揭晓。只改 `detailMarkdown`+挖空函数，零新数据。依据 cloze+生成+检索；注意 Anki 警告别让上下文易猜答案（[editing](https://docs.ankiweb.net/editing.html)）。
2. **高价值/低成本｜堵释义泄漏**：Today 队列揭晓前隐藏 subtitle 的 `meanings[0]`，纯 UI，强化检索。
3. **高价值/中成本｜查词捕获个人原句**：新增 `VocabEntry.context`+`WordInput.context`；从选中/剪贴板句子或整句翻译取原句，或加「添加语境句」动作；复习优先 cloze 该句。依据自我参照+情境依存+规则14+墨墨我的例句。需新字段与捕获交互。
4. **中价值/低成本｜多例句轮换**：复习随机展示 raw 中不同例句，增语境多样性（Norman 2023）。
5. **中价值/中成本｜自造句**：复习卡让用户用词造一句存为 personalExample（生成效应）。
6. **中价值/高成本｜音频/图像双重编码**：TTS 朗读例句或配图（Clark & Paivio；不背原声）。
7. **低优先/高成本｜FSRS 替换固定 INTERVALS**：现 1/2/4/7/15/30/60 阶梯已可用，FSRS 需更多评分数据与实现，边际收益，后置。

**推荐第一个功能**：#1+#2（cloze 已有例句 + 堵泄漏），零新数据立即提升检索强度；#3 个人原句捕获紧随其后，兑现「场景带入」偏好。