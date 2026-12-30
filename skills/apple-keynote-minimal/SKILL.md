---
name: apple-keynote-minimal
description: |
  生成苹果发布会风格的高对比度极简演示文稿（纯黑/径向暗角背景、纯白大字、淡出转场），
  产出可编辑的 .pptx 文件。Use this skill when the user asks for "苹果风""Apple 发布会风格"
  "极简高级感""发布会级" 演示文稿 / PPT / slides / keynote / deck，或给出现有内容要求排成
  暗色留白风格的提案。Trigger on phrases like "做成发布会风格", "Apple 风格 PPT", "极简暗色幻灯片",
  "minimal dark keynote". 不要用于: 需要图表/数据可视化/动效编排的商务 PPT、需要浅色背景的品牌模板、
  需要 Word/Excel/图文排版的文档、或者只要一份文字大纲而不需要成品的请求。
---

# Apple Keynote Minimal

把一组内容排成苹果发布会风格的极简暗色演示文稿，产出 .pptx。

核心约束：黑底、单页一个信息、大字、留白、只用淡出转场。
这套约束全部由 `scripts/lib/tokens.mjs` 唯一定义，并由构建脚本强制执行——
不要凭感觉调样式，违反规则的 deck 会被构建阶段拦下。

## Inputs to collect

从用户请求里确认这四项，缺一项就问：

1. **受众与场景** — 对谁讲、在什么场合（发布会 / 内部评审 / 客户提案）
2. **时长与页数** — 决定节奏，每页一个信息，页数 = 时长 ÷ 单页节奏
3. **核心信息** — 整场要观众记住的那一句话；每页只能承载一个核心信息
4. **硬约束确认** — 用户是否要求浅色底、图表、多页对比、动效；有则说明本 skill 不适用

用户没给内容时，先用占位文案生成结构，不要自己编造业务数据。

## Procedure

1. **读规格文件**
   `scripts/lib/tokens.mjs` 是视觉 token 的唯一来源（颜色、字号、留白、强调色、转场时长）。
   版式在 `scripts/lib/layout.mjs`，版式类型：`cover` `statement` `stat` `list` `split` `quote` `closing`。
   改样式改这个文件，不要在 spec 里硬写数值。

2. **逐页策划，每页只定一个 core_message**
   先列出每页的一句话核心信息，确认没有一页承担两件事，再动手写 spec。
   排版顺序建议：cover → statement → stat → list → split → quote → closing。

3. **写 spec JSON**
   结构与字段见 `references/spec-format.md`。要点：
   - 强调色只出现在 `stat` 的数字或 `cta` 的动词上，全 deck 只有一种强调色
   - 标题一律居中；正文左对齐在 `split` 版式内使用
   - `list` 每条不超过一行文字，否则会触发文字面积超限

4. **构建**
   ```bash
   node scripts/build.mjs <spec.json> -o out.pptx
   ```
   构建脚本会先跑约束检查，违规直接报错退出，不要绕过检查去改 XML。

5. **校验成品**
   ```bash
   node scripts/verify.mjs <spec.json> out.pptx
   ```
   校验背景处理、淡出转场、无装饰形状、字体白名单、字号与配色。

6. **视觉验收**
   ```bash
   python ../scripts/preview.py out.pptx -o preview
   ```
   逐页看 PNG，检查重心是否居中、留白是否充足、有无溢出。
   版式 engine 用估算字宽预排，真实字体渲染可能有出入，这一步是最终裁判。
   不合格就改 spec 重新构建，不要手动改 PPTX。

7. **交付**
   给用户 .pptx 文件路径 + 每页一句话说明。PPTX 在 PowerPoint / Keynote / WPS 中均可编辑。

## Style rules

这些规则由代码强制执行，违反会构建失败：

- 背景：径向暗角（中心 #2B3036 → 边缘 #050506），或纯黑
- 文字：纯白 #FFFFFF 为主，浅银灰 #A0A0A5 为辅；无衬线粗体
- 标题绝对居中；字号 96–120pt；正文 24–32pt；辅助文字 14–18pt
- 每页文字墨迹面积 ≤ 画面的 35%（按估算字宽×行高计算）
- 转场只有淡出（fade），无飞入、弹跳、旋转
- 全 deck 只有一种强调色 #00A1FF，只用于关键数字或核心动词
- 无装饰图形、无边框、无无关图标

## Output contract

- 一个 `.pptx` 文件：16:9，13.333 × 7.5 英寸，每页含淡出转场
- 一个 `.report.json`（可选，用 `--report` 生成）：每页文字占比、字号、颜色
- 回复中给出文件路径，并简述每页的核心信息

## Failure handling

- **构建报 `[text-area]` 超限**：文案太长。缩短文案或拆页，不要调小字号——字号下限 24pt 是硬约束
- **构建报 `[accent]`**：强调色用在了 stat/cta 之外的角色上。把强调色移到关键数字或动词上
- **构建报 `[overflow]`**：文本框超出画布或自身宽度。减少字数或换用更宽松的版式
- **预览显示文字被裁切**：说明真实字体比估算更宽，缩短该页文案后重建
- **用户要浅色底 / 图表 / 复杂动效**：本 skill 不适用，直接说明并给出替代做法

## Windows (win32) platform notes

在 PowerShell 中执行时：

```powershell
node scripts/build.mjs examples/launch.spec.json -o examples/output/launch.pptx
node scripts/verify.mjs examples/launch.spec.json examples/output/launch.pptx
python scripts/preview.py examples/output/launch.pptx -o examples/output/preview
```

- Windows 没有 `python3`，用 `python`
- PowerShell 5.1 不支持 `&&`，多步执行请分开跑或用 `;`
- 预览渲染需要 Pillow：`python -m pip install pillow`

## Examples

**输入**：把「我们的产品 3 个月增长 40%，主要来自自然流量」做成发布会风格的 PPT。

**执行**：spec 写成三页——`cover`（eyebrow + 标题）、`stat`（value "40%" + label，accent 落在数字上）、
`statement`（自然流量是主要增长来源）。构建后 verify 通过，预览三页文字占比分别约 17% / 8% / 19%。

**输出**：`out.pptx` 三页 + 每页一句话说明。
