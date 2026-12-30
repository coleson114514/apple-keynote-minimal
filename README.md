# apple-keynote-minimal

[![CI](https://github.com/coleson114514/apple-keynote-minimal/actions/workflows/ci.yml/badge.svg)](https://github.com/coleson114514/apple-keynote-minimal/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/coleson114514/apple-keynote-minimal)](https://github.com/coleson114514/apple-keynote-minimal/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> Apple-keynote-style minimal dark deck generator — 高对比度极简演示文稿，产出可编辑的 `.pptx`。

生成苹果发布会风格的演示文稿：纯黑 / 径向暗角背景，纯白大字，大量留白，
每页只讲一件事，转场只用淡出。全 deck 单一强调色，只落在关键数字或核心动词上。

风格规则由代码强制执行——违反约束的 deck 在构建阶段就会被拦下，而不是在观众面前。

**English summary**: A generator for Apple-keynote-style minimal presentations. It emits
editable `.pptx` files with a radial-vignette dark background, large centered white type,
generous whitespace, one idea per slide, fade-only transitions, and a single accent color
reserved for key numbers and core verbs. Every style rule is enforced in code, so a deck
that builds is a deck that already satisfies the visual constraints.

## 特点

- **硬约束即代码** — 文字面积 ≤35%、字号区间、配色白名单、淡出转场，全部在构建时校验
- **可编辑的 PPTX** — 不是图片拼接，在 PowerPoint / Keynote / WPS 里都能继续改
- **径向暗角背景** — PptxGenJS 不支持径向渐变，脚本直接注入 OOXML 实现
- **转场** — 同样通过 OOXML 注入 `<p:fade/>`，杜绝飞入与弹跳
- **中文友好** — CJK 按字断行测量，中英混排不会溢出

## 安装与仓库

```bash
git clone https://github.com/coleson114514/apple-keynote-minimal.git
cd apple-keynote-minimal
```

仓库地址：<https://github.com/coleson114514/apple-keynote-minimal>

## 快速开始

```bash
npm install
npm run check          # 构建示例 + 校验 + 产出报告
```

单独构建：

```bash
node skills/apple-keynote-minimal/scripts/build.mjs my.spec.json -o out.pptx
node skills/apple-keynote-minimal/scripts/verify.mjs my.spec.json out.pptx
```

视觉验收（导出 PNG 逐页检查）：

```bash
python scripts/preview.py out.pptx -o preview
```

安装说明见 [INSTALL.md](INSTALL.md)。

## 作为 Skill 使用

本仓库同时是一个 Skill。把 `skills/apple-keynote-minimal/` 放进你的 skill 目录：

| 平台 | 路径 |
|---|---|
| Claude Code | `~/.claude/skills/apple-keynote-minimal/` |
| MiniMax Code | `~/.minimax/skills/apple-keynote-minimal/` |
| 通用 | 任何 skill 搜索路径下的 `apple-keynote-minimal/` |

之后用自然语言触发："把这个做成苹果发布会风格的 PPT"。

`SKILL.md` 是给模型读的执行规范，`references/` 是规格细节。

## 目录结构

```
apple-keynote-minimal/
├── skills/apple-keynote-minimal/
│   ├── SKILL.md                    # Skill 主文件（给模型读）
│   ├── references/
│   │   ├── spec-format.md          # spec JSON 格式与错误码
│   │   └── layouts.md              # 七种版式说明与节奏建议
│   └── scripts/
│       ├── build.mjs               # 构建：spec -> pptx
│       ├── verify.mjs              # 校验：spec + pptx -> 规则检查
│       └── lib/
│           ├── tokens.mjs          # 视觉 token 唯一来源
│           ├── layout.mjs          # 版式几何计算
│           ├── text-metrics.mjs    # 字宽估算（CJK 按字断行）
│           ├── render.mjs          # PptxGenJS 渲染
│           ├── postprocess.mjs     # OOXML 注入暗角背景与淡出转场
│           ├── analyze.mjs         # 约束检查
│           └── spec.mjs            # spec 加载与校验
├── scripts/preview.py              # PPTX -> PNG 视觉验收
├── examples/
│   ├── launch.spec.json            # 示例 deck 规格
│   └── output/                     # 构建产物（gitignore）
├── INSTALL.md
├── LICENSE
└── README.md
```

## 设计约束

| 项 | 规则 |
|---|---|
| 背景 | 径向暗角（#2B3036 → #050506）或纯黑 |
| 主文字 | #FFFFFF；次要文字 #A0A0A5 |
| 标题 | 96–120pt，无衬线粗体，绝对居中 |
| 正文 | 24–32pt |
| 辅助文字 | 14–18pt |
| 文字面积 | ≤ 画面的 35% |
| 强调色 | 全 deck 一种（#00A1FF），仅用于关键数字或核心动词 |
| 转场 | 仅淡出 fade |
| 装饰 | 无图形、无边框、无无关图标 |

## 视觉预览

| | |
|---|---|
| ![cover](docs/preview/slide-01.png) | ![statement](docs/preview/slide-02.png) |
| ![stat](docs/preview/slide-03.png) | ![list](docs/preview/slide-04.png) |
| ![split](docs/preview/slide-05.png) | ![quote](docs/preview/slide-06.png) |
| ![closing](docs/preview/slide-07.png) | |

## 示例 deck

`examples/launch.spec.json` 是一份 7 页示例，覆盖全部七种版式。

| 页 | 版式 | 文字占比 |
|---|---|---|
| 1 | cover | 17.0% |
| 2 | statement | 19.2% |
| 3 | stat（强调色） | 8.1% |
| 4 | list | 16.8% |
| 5 | split | 15.1% |
| 6 | quote | 32.9% |
| 7 | closing | 20.1% |

## 环境要求

- Node.js 18+
- 可选：`pillow`，用于视觉验收导出 PNG

## License

MIT
