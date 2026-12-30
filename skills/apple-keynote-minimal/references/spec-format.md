# Deck Spec Format

一个 deck 是一个 JSON 文件。构建命令：`node scripts/build.mjs <spec.json> -o out.pptx`。

## 顶层字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | string | 演示文稿标题，写入 PPTX 元数据 |
| `subtitle` | string | 可选，元数据副标题 |
| `author` | string | 可选，元数据作者 |
| `company` | string | 可选，元数据公司 |
| `accent` | string | 强调色，默认 `00A1FF`。全 deck 只允许一种 |
| `slides` | array | 页面数组，不能为空 |

## 页面字段

所有页面共享 `type` 字段决定版式。各版式的字段见 `references/layouts.md`。

通用可选字段：

| 字段 | 说明 |
|---|---|
| `titleSize` | 覆盖该页标题字号，必须仍在 96–120pt 之间 |
| `accent` | `true` 表示该页使用强调色（仅 `stat` 版式有效） |

## 示例

```json
{
  "title": "产品发布会",
  "accent": "00A1FF",
  "slides": [
    { "type": "cover", "eyebrow": "2026", "title": "一个标题", "subtitle": "一句话副标题" },
    { "type": "statement", "text": "一句核心主张" },
    { "type": "stat", "value": "40%", "label": "三个月增长", "accent": true },
    { "type": "list", "title": "三个要点", "items": ["要点一", "要点二", "要点三"] },
    { "type": "split", "title": "两个对比",
      "left": { "heading": "纯黑", "body": "适合数据密集页面。" },
      "right": { "heading": "暗角", "body": "适合叙事页面。" } },
    { "type": "quote", "quote": "一句引言", "attribution": "来源" },
    { "type": "closing", "title": "行动号召", "cta": "开始使用" }
  ]
}
```

## 约束与错误

构建阶段会校验并在违规时退出：

| 规则 | 错误标记 | 触发条件 |
|---|---|---|
| 文字面积 | `[text-area]` | 单页文字墨迹 > 画面的 35% |
| 强调色位置 | `[layout]` | 强调色出现在 stat/cta 之外的角色上 |
| 强调色数量 | `[accent]` | deck 内出现多于一种强调色 |
| 字号 | `[type-scale]` | 字号超出该角色的允许区间 |
| 配色 | `[palette]` | 使用了调色板外的颜色 |
| 溢出 | `[overflow]` | 文本框超出画布或自身宽度 |
