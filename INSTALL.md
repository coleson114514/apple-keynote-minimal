# 安装

## 作为 Claude Code / MiniMax Code Skill 使用

把 `skills/apple-keynote-minimal/` 整个目录复制到 skill 搜索路径：

| 平台 | 路径 | 命令 |
|---|---|---|
| Claude Code（个人） | `~/.claude/skills/apple-keynote-minimal/` | macOS/Linux `cp -r` |
| Claude Code（项目） | `<项目>/.claude/skills/apple-keynote-minimal/` | 同上 |
| MiniMax Code（个人） | `~/.minimax/skills/apple-keynote-minimal/` | 同上 |
| MiniMax Code（项目） | `<项目>/.minimax/skills/apple-keynote-minimal/` | 同上 |

Windows PowerShell：

```powershell
Copy-Item -Recurse -Force `
  .\skills\apple-keynote-minimal `
  "$HOME\.claude\skills\apple-keynote-minimal"
```

复制后目录结构应保持不变：

```
apple-keynote-minimal/
├── SKILL.md
├── references/
│   ├── spec-format.md
│   └── layouts.md
└── scripts/
    ├── build.mjs
    ├── verify.mjs
    └── lib/
```

安装后用自然语言触发："把这个做成苹果发布会风格的 PPT"。

## 作为独立工具使用

不需要 skill 集成时，直接用构建脚本：

```bash
git clone https://github.com/coleson114514/apple-keynote-minimal.git
cd apple-keynote-minimal
npm install
npm run check
```

`npm install` 会装 `pptxgenjs`（生成 PPTX）和 `jszip`（注入 OOXML）。

## 视觉验收依赖（可选）

导出 PNG 预览需要 Pillow：

```bash
python -m pip install pillow
```

Windows 上 `python3` 通常不存在，用 `python`。

## 系统要求

- Node.js 18 或更高
- 生成的 `.pptx` 在 PowerPoint / Keynote / WPS 中均可编辑
- 字体：拉丁文 Helvetica Neue，中文 PingFang SC（macOS 自带；Windows 建议安装苹方，
  缺失时回退到系统字体，版式不会出现明显偏移）
