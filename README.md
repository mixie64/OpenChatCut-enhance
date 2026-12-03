# OpenChatCut 定制工具集

一组为 [OpenChatCut](https://github.com/0xsline/OpenChatCut) 编写的外部增强工具。它解决三个实际问题：默认导出太慢、前端界面无法深度定制、以及 AI Agent 难以稳定操纵编辑会话。

**这不是 OpenChatCut 的 fork，也不包含它的任何源码或二进制文件。** 本仓库只包含独立编写的 Python 脚本、浏览器注入模块和技术文档。要使用这些工具，你需要自行合法安装 OpenChatCut。

---

## 合规说明（请先读）

| 项目 | 说明 |
|---|---|
| 上游许可证 | OpenChatCut 采用 **AGPL-3.0-or-later**，其源码与二进制版权归上游作者所有。请从官方仓库获取，并遵守其许可证。 |
| 本仓库内容 | 仅包含独立编写的外部工具代码与文档。这些代码通过公开的本地接口（HTTP / DOM / SQLite）与 OpenChatCut 交互，不包含、不修改、不重新分发上游受版权保护的源码或二进制。 |
| 本仓库许可证 | 见 [LICENSE](LICENSE)。 |
| 商标与形象 | 仓库不含 OpenChatCut 的图标、logo 或任何第三方角色形象。 |
| 个人信息 | 已清除原开发环境中的个人路径、机器专用 ID 与项目专用配置。占位符 `<APP_DIR>`、`<PROJECT_ID>` 等需按你的环境填写。 |
| 风险提示 | 注入模块通过 `MutationObserver` 操作前端 DOM，属于非官方扩展方式。上游升级后可能失效。生产环境使用请自行评估。 |

---

## 它解决什么

### 1. 极速导出（核心）

OpenChatCut 默认用 Remotion 渲染，一个 30 分钟工程耗时约 90 分钟。这里的方案直接读取工程时间线，用 ffmpeg 顺序渲染片段，实测约 6–8 分钟。

关键点不是"换个编码器"，而是**完整复刻前端渲染语义**：

- 视频片段的 `transform.scale / x / y` 决定裁切与位移，漏掉就会导致水印重新出现
- 字幕的 18 个样式属性（字体、字号、字间距、圆角、内边距、背景色含 alpha、对齐、阴影等）逐条映射到 ASS
- 音频用 numpy 直接合成 PCM 数组，避免生成几十路 `adelay` 滤镜链
- BGM 用 `sidechaincompress` 做闪避

详见 [docs/技术审计报告.md](docs/技术审计报告.md)。

### 2. 前端界面注入

四个独立模块，通过 `index.html` 引入，不改上游打包后的 JS：

| 模块 | 作用 |
|---|---|
| `occ-settings.js` | 重写设置面板，10 套暗色皮肤，顶部齿轮按钮 |
| `occ-fast-export.js` | 导出对话框注入极速导出标签、队列、取消、ETA |
| `occ-home.js` | 首页视觉统一，给无 class 元素打稳定标记 |
| `occ-branding.js` | 左上角自定义图标占位（**不含图片文件**） |

### 3. Agent 会话的稳定驱动

`occ.py` / `occ_server.py` 模式（见审计报告）解决 MCP `target_project` 会话级绑定问题：用一个常驻进程持有同一个 MCP session，通过队列文件接收调用，避免跨进程导致的 `project is not open in a connected editor` 错误。

---

## 目录结构

```
.
├── README.md
├── LICENSE
├── SECURITY.md
├── .gitignore
├── export/                 # 极速导出链路
│   ├── occ_fast_export_server.py   # 本地 HTTP 服务 (5198)
│   ├── build_ffmpeg_export.py      # 导出准备，生成 ASS 与命令
│   ├── export_pipeline.py          # 顺序渲染、numpy 混音、烧字幕
│   ├── generate_ass.py             # 前端字幕属性 → ASS
│   └── run_export.py               # 执行 ffmpeg，输出帧进度
├── ui-inject/              # 浏览器注入模块
│   ├── occ-settings.js
│   ├── occ-fast-export.js
│   ├── occ-home.js
│   └── occ-branding.js
├── launcher/               # 启动辅助脚本（路径为占位符）
│   ├── start_clean.ps1
│   ├── start_fast.ps1
│   ├── start_fast_export.vbs
│   └── export_watchdog.ps1
├── patches/                # 补丁与皮肤生成脚本（原理演示）
│   ├── gen_skins.py
│   ├── apply_skins.py
│   ├── patch_gear.py
│   └── repack.js
└── docs/
    └── 技术审计报告.md      # 完整架构与源码分析
```

---

## 快速开始

### 前置条件

1. 合法安装 OpenChatCut，确认其 MCP 端口（默认 `5199`）在监听
2. Python 3.10+，安装 `Pillow`、`numpy`
3. ffmpeg（支持 `h264_nvenc` / `hevc_nvenc`，或自行改用 `libx264`）

### 配置

所有脚本里的 `<APP_DIR>`、`<OUTPUT_DIR>`、`<PROJECT_ID>`、`<PYTHONW>` 是占位符，需要替换为你的实际路径。推荐的做法是用环境变量，而不是硬编码。

例如 `export_pipeline.py` 里：

```python
FFMPEG = r'<APP_DIR>\resources\app.asar.unpacked\node_modules\ffmpeg-static\ffmpeg.exe'
```

改为：

```python
import os
FFMPEG = os.environ.get('OCC_FFMPEG', 'ffmpeg')
```

### 启动极速导出服务

```bash
python export/occ_fast_export_server.py
```

服务监听 `127.0.0.1:5198`，提供：

| 端点 | 方法 | 用途 |
|---|---|---|
| `/ping` | GET | 健康检查 |
| `/status` | GET | 当前帧、总数、耗时、错误信息 |
| `/queue` | GET | 当前任务与最近 10 条历史 |
| `/export` | POST | 提交导出任务 |
| `/cancel` | POST | 取消当前任务 |

### 注入前端模块

把 `ui-inject/` 下的脚本复制到 OpenChatCut 的 `dist/` 目录，并在 `index.html` 的 `<body>` 末尾添加：

```html
<script type="module" src="/occ-settings.js"></script>
<script type="module" src="/occ-fast-export.js"></script>
<script type="module" src="/occ-home.js"></script>
<script type="module" src="/occ-branding.js"></script>
```

**注意**：修改上游安装目录前请先备份。上游应用升级会覆盖这些改动。

---

## 已知限制

- 前端注入依赖 DOM 结构，上游改版后选择器可能失效
- ffmpeg 路径、字体路径、输出目录需要按你的机器配置
- `bgBlur`（CSS `backdrop-filter`）无法在 ASS 中完美复刻
- 取消导出会执行 `taskkill /F /IM ffmpeg.exe`，会杀掉系统上所有 ffmpeg 进程
- 导出服务无鉴权，仅监听 loopback，请勿改为 `0.0.0.0`

---

## 致谢

- [OpenChatCut](https://github.com/0xsline/OpenChatCut) 及其作者，AGPL-3.0
- Remotion、FFmpeg、Electron 等开源项目

---

详细的技术分析、架构图、数据结构与源码位置见 [docs/技术审计报告.md](docs/技术审计报告.md)。
