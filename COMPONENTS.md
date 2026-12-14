# COMPONENTS · 可复用组件说明

> 2026-12-14 初始化时项目无任何历史代码。下表状态如实标注；源码位置见各行备注。
> 状态：✅ 已实现并在成片中验证 ｜ 🟡 已实现未经成片验证 ｜ ⬜ 未实现
> 规则：新增/修改组件不得破坏已验证的历史作品；组件参数化，避免"换字换图"式同质化（每个组件至少提供 2 种以上视觉变体）。

| 组件 | 用途 | 状态 | 备注 |
|---|---|---|---|
| 工程骨架（Composition 预设 1080×1920/30fps、安全区参考层、字体加载） | 基础 | 🟡 | `src/lib/presets.ts`、`src/lib/fonts.ts`；已通过 PipelineCheck 自检片渲染，尚未用于正式成片 |
| SafeAreaOverlay（抖音 UI 遮罩，仅预览/QA 用） | 移动端检查 | 🟡 | `src/lib/SafeAreaOverlay.tsx`；数值待真机截图校准 |
| SubtitleSystem（≤2 行、自动断行、停留时长校验、多种动画风格、重点词强调） | 字幕 | ⬜ | 优先级 1 |
| SourceTag（画面内来源标注） | 真实性 | ⬜ | |
| AudioTimeline（BGM 段落、音效 cue、ducking、淡入淡出） | 声音 | ⬜ | 优先级 2 |
| BeatSync（音乐节拍/段落 → 镜头切换时间） | 音画联动 | ⬜ | |
| DocuOpener（商业纪录片式开场，非 LOGO 展示） | 片头 | ⬜ | 须 3 秒内进入内容 |
| CompanyIntro / 企业介绍 | A 栏目 | ⬜ | |
| FinanceChart（营收/利润/增速动态图，带口径与来源） | 财务数据 | ⬜ | |
| ValueChain（产业链动态演示） | 产业链 | ⬜ | |
| NewsEventCard（事件+日期+来源，多变体） | B 栏目 | ⬜ | 避免卡片重复感 |
| ProductExplode（产品结构分解 2D/3D） | 科技产品 | ⬜ | Three.js 待验证 |
| MapLayout（全球业务布局） | 地图 | ⬜ | |
| Timeline（历史时间轴，非线性变体） | 时间轴 | ⬜ | |
| KenBurns / FootageLayer（实拍素材运镜、分层视差） | 素材融合 | ⬜ | |
| Transitions（与音效绑定的转场集合） | 转场 | ⬜ | |
| CoverGenerator（封面 + 3:4 裁切校验） | 封面 | ⬜ | |
| QA 脚本（联系表、UI 遮罩、blackdetect、freezedetect、ebur128） | 验收 | 🟡 | `scripts/qa_auto.py`，由 `scripts/render.sh` 自动调用；字幕时长校验未实现 |
| 渲染与发布流水线 | 渲染→预览版→QA→项目文件夹 | 🟡 | `scripts/render.sh` |

旧版 TTS/配音逻辑：**不存在**（无历史代码），无需清理；今后不得引入。
