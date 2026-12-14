# douyin-studio

抖音视频制作项目（《每天认识一家上市公司》《一周AI手记》）的云端制作系统。
**云端优先**：全部制作在 Claude 云端会话中完成，用户只需用手机发指令、看预览、下载成片；不依赖个人电脑开机，不使用本地电脑的路径、字体、音乐或图片。

## 先读这些
1. [PROJECT_MEMORY.md](PROJECT_MEMORY.md) 长期指令总纲（无 AI 配音为强制项）
2. [STYLE_GUIDE.md](STYLE_GUIDE.md) · [DIRECTOR_GUIDE.md](DIRECTOR_GUIDE.md) · [QA_CHECKLIST.md](QA_CHECKLIST.md)
3. [CONTENT_HISTORY.md](CONTENT_HISTORY.md) · [LESSONS_LEARNED.md](LESSONS_LEARNED.md) · [COMPONENTS.md](COMPONENTS.md) · [CAPABILITIES.md](CAPABILITIES.md)
4. [docs/CLOUD_WORKFLOW.md](docs/CLOUD_WORKFLOW.md) 云端架构与存储 · [docs/PHONE_WORKFLOW.md](docs/PHONE_WORKFLOW.md) 手机端使用说明

## 快速开始（任何新的云端会话）
```bash
bash scripts/bootstrap.sh          # 安装/检查 Node、Python、FFmpeg、浏览器、中文字体，并输出能力自检
bash scripts/render.sh PipelineCheck 0000-00-00_SYS_pipeline-check   # 渲染链路自检
```

## 目录
| 路径 | 内容 | 是否进 Git |
|---|---|---|
| `*.md`、`PERFORMANCE.csv` | 项目指令、规范、记忆、历史、经验 | 是 |
| `src/` | Remotion 源码：`lib/` 通用组件，`compositions/` 系统合成，`episodes/` 每期作品 | 是 |
| `scripts/` | bootstrap / doctor / render / qa_auto / persist / ingest_uploads | 是 |
| `episodes/<期>/` | 每期文字资料（BRIEF、分镜、字幕、声音、来源、发布文案、QA 报告） | 是 |
| `public/fonts/` | Noto Sans/Serif SC（OFL），bootstrap 下载 | 否 |
| `public/audio/`、`public/images/`、`public/video/` | 素材，存云端项目文件夹，索引与授权记录进 Git | 否 |
| `out/` | 本地渲染输出（临时） | 否 |
