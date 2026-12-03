# 生词本以 JSON 文件为真相源，LocalStorage 只做兜底索引

生词本词条及其复习状态存成 `vocabulary.json`，放在 Raycast 扩展的数据目录（`environment.supportPath`）；LocalStorage 的 `vocabulary-index` 只保存派生出来的轻量索引，仅在文件解析失败时用于降级展示，永不反向写回文件；也不做首屏缓存——本地读文件足够快，双读只会多一份不同步的列表。

考虑过的替代方案：像已有的 `history` 一样全部放 LocalStorage。那样实现最省事，但清一次缓存或换台机器就全丢，数据也完全不可读、不可备份；而词条里最重的部分是模型返回的 markdown，塞进 LocalStorage 也不合适。反过来「纯 Markdown 文件」人能直接读，却要把复习状态编进正文或另存一份，写坏一次就不可解析。

代价是引入了两套存储和一致性问题，所以规则写死为：文件不存在即视为清空（索引不复活旧词），文件解析失败才备份坏文件并回退索引。见 `.thinkrail/context/DESIGN.md` 4.2。