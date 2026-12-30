# Layouts

七种版式，全部由 `scripts/lib/layout.mjs` 计算几何位置。
每种版式只承载一个核心信息——这是硬约束，不要在一页里塞两种主张。

## cover

封面。eyebrow（可选，14–18pt 银灰加大字距）+ 标题（96–120pt 白）+ 副标题（可选，24–32pt 银灰）。

```json
{ "type": "cover", "eyebrow": "KEYNOTE MINIMAL", "title": "一个字，也足够", "subtitle": "每一页只讲一件事" }
```

## statement

单句主张。整页只有一行大字，用在章节转折处。

```json
{ "type": "statement", "text": "黑色是最安静的颜色" }
```

## stat

一个关键数字 + 一行说明。`accent: true` 让数字使用强调色——这是强调色最常见的落点。

```json
{ "type": "stat", "value": "35%", "label": "文字占画面的上限", "accent": true }
```

## list

标题 + 3–5 条要点。要点每条建议不超过一行；条数多或文字长会触发文字面积超限。

```json
{ "type": "list", "title": "四条硬约束", "items": ["背景纯黑或径向暗角", "文字纯白与浅银灰", "每页只承载一个核心信息", "转场只用淡出"] }
```

## split

标题 + 左右两栏对比。左右各一个 heading（加粗白字）+ 一段 body（24pt 银灰）。

```json
{ "type": "split", "title": "两种背景",
  "left": { "heading": "纯黑", "body": "适合数据密集的页面。" },
  "right": { "heading": "径向暗角", "body": "适合叙事性页面。" } }
```

## quote

引言 + 出处。适合收尾或转折，字数控制在两行内。

```json
{ "type": "quote", "quote": "留白不是空的，是让内容有地方站", "attribution": "APPLE KEYNOTE MINIMAL" }
```

## closing

结束页。标题 + CTA，CTA 用强调色——这是强调色第二个合法落点。

```json
{ "type": "closing", "title": "开始你的下一场演示", "cta": "生成 PPTX" }
```

## 节奏建议

一场 10 分钟的发布会约 12–15 页，典型顺序：

```
cover → statement → stat → list → split → stat → quote → closing
```

- 连续两页同版式会显得单调
- `statement` 和 `quote` 之间至少隔一页数据页
- 强调色全 deck 只出现一到两次，多了就失效
