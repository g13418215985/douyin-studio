# COMPONENTS · 可复用组件说明

> 2026-12-14 初始化时项目无任何历史代码。下表状态如实标注；源码位置见各行备注。
> 状态：✅ 已实现并在成片中验证 ｜ 🟡 已实现未经成片验证 ｜ ⬜ 未实现
> 规则：新增/修改组件不得破坏已验证的历史作品；组件参数化，避免"换字换图"式同质化（每个组件至少提供 2 种以上视觉变体）。

| 组件 | 用途 | 状态 | 备注 |
|---|---|---|---|
| 工程骨架（Composition 预设 1080×1920/30fps、安全区参考层、字体加载） | 基础 | 🟡 | `src/lib/presets.ts`、`src/lib/fonts.ts`；已通过 PipelineCheck 自检片渲染，尚未用于正式成片 |
| SafeAreaOverlay（抖音 UI 遮罩，仅预览/QA 用） | 移动端检查 | 🟡 | `src/lib/SafeAreaOverlay.tsx`；数值待真机截图校准 |
| SubtitleSystem（≤2 行、自动断行、停留时长校验、多种动画风格、重点词强调） | 字幕 | ✅ | `studio/src/lib/Subtitles.tsx`（EP001 验证）。8 种风格：hero 逐字显影 / rise 上浮 / breath 字距呼吸 / ink 墨迹晕开 / year 年份落定 / data 数字滚动 / alert 红色下划线 / note 第三方观点；`{关键词}` 高亮、`\n` 换行；时长校验在 `studio/tools/qa_check.py`。**不自动断行**：超宽会被浏览器折行，需人工控制单行 ≤ 13 字 |
| SourceTag（画面内来源标注） | 真实性 | ✅ | 随字幕的 `source` 字段自动显示（`Subtitles.tsx`），y=1470 左对齐，26px |
| AudioTimeline（BGM 段落、音效 cue、ducking、淡入淡出） | 声音 | ✅ | `studio/audio/lib/mixer.py`：读 cues.json 的 sfx / musicStems / musicAutomation，等功率声像、合成混响、总线压缩、纯增益响度对齐 + 4 倍过采样限幅（EP001：-15.3 LUFS，TP -1.9 dBFS） |
| BeatSync（音乐节拍/段落 → 镜头切换时间） | 音画联动 | 🟡 | 方法已验证：作曲与镜头共用 BPM，场景边界 = 小节线（`cues.json` 的 scenes）；`core.ts` 有 `snapToBeat`。尚无自动对齐第三方曲目节拍的工具 |
| 授权音频素材库（Mixkit 44 BGM + 57 SFX，索引/授权/历史） | 声音素材 | 🟡 | `audio/`（索引、授权 CSV、规范）+ 云端 `audio-library/`；授权已核实，**未人工试听**；见 audio/README.md |
| AudioTimeline（`src/lib/audio`，sound_plan.json：BGM 段落/环境音/音效/避让/静默；master/layers 两模式） | 声音 | 🟡 | 用于**第三方授权素材**的流程；自检片真实渲染通过（master 成片 -14.0 LUFS / -1.5 dBTP），未用于作品。与 EP001 的 `studio/audio/lib/mixer.py`（程序化作曲 + cues.json）并存，互不影响 |
| BeatSync for 第三方曲目（`src/lib/audio/BeatSync.ts`：snapToBeat / beatCuts / useBeatPulse + `audiokit.py analyze` 节拍估计） | 音画联动 | 🟡 | 补上“自动对齐第三方曲目节拍”；节拍为自动估计，需人工复核 |
| audiokit.py（混音、裁剪、循环衔接、响度标准化、削波/完整性检测、节拍分析、自动音效时间轴、mux） | 声音工程 | 🟡 | `scripts/audio/`；tests/test_audio.py 9/9 通过 |
| history.py（AUDIO_HISTORY.csv 记录 + 近 5 期 BGM 避重推荐） | 声音工程 | 🟡 | 已测试 |
| DocuOpener（商业纪录片式开场，非 LOGO 展示） | 片头 | ⬜ | 须 3 秒内进入内容 |
| CompanyIntro / 企业介绍 | A 栏目 | ⬜ | |
| FinanceChart（营收/利润/增速动态图，带口径与来源） | 财务数据 | 🟡 | EP001 `S6Finance.tsx` 内实现（柱体生长、拆分、不同统计期用斜线柱+“去年同期”标线、下滑对比）；尚未抽成通用组件 |
| ValueChain（产业链动态演示） | 产业链 | 🟡 | EP001 `S5Model.tsx`：原料→生产→产品分叉→放射状应用网络；尚未抽成通用组件 |
| NewsEventCard（事件+日期+来源，多变体） | B 栏目 | ⬜ | 避免卡片重复感 |
| ProductExplode（产品结构分解 2D/3D） | 科技产品 | ⬜ | Three.js 待验证 |
| MapLayout（全球业务布局） | 地图 | ✅ | `studio/src/lib/visual/Globe.tsx`：正射投影，区域地图↔地球连续缩放、点位脉冲、抬升航线、示意放射航线。**合规：只画陆地不画国界**；数据 world-atlas |
| Timeline（历史时间轴，非线性变体） | 时间轴 | 🟡 | EP001 纸本钢笔时间轴（`S3History.tsx` + `visual/Ink.tsx`）；只有这一种变体 |
| KenBurns / FootageLayer（实拍素材运镜、分层视差） | 素材融合 | ⬜ | |
| Transitions（与音效绑定的转场集合） | 转场 | ⬜ | |
| CoverGenerator（封面 + 3:4 裁切校验） | 封面 | 🟡 | EP001 `Cover.tsx`（Still）+ 裁切/缩略图检查脚本片段；每期封面需单独设计 |
| QA 脚本（联系表、UI 遮罩、blackdetect、freezedetect、ebur128） | 验收 | 🟡 | `scripts/qa_auto.py`，由 `scripts/render.sh` 自动调用；字幕时长校验未实现 |
| 渲染与发布流水线 | 渲染→预览版→QA→项目文件夹 | 🟡 | `scripts/render.sh` |

旧版 TTS/配音逻辑：**不存在**（无历史代码），无需清理；今后不得引入。

## EP001 新增的场景级视觉组件（`studio/src/lib/visual/`，均 ✅ 已在 EP001 成片中验证）
| 组件 | 用途 | 变体/参数 | 适用题材 |
|---|---|---|---|
| Kitchen | 写实厨房：窗光光束、木桌、青花瓷面盆、会呼吸的面团（feDiffuseLighting 表面凹凸）、蒸笼揭盖+蒸汽、光中浮尘 | rise / warmth / dimples / steamer / bowl | 食品、家居、消费品“生活切入”开场与结尾 |
| Micro | 暗场显微：细胞（出芽/分离）、CO₂ 气泡、受气泡挤压的面筋纤维、景深细胞、葡萄糖分子 | 任意组合 | 生物、发酵、医药、材料原理 |
| Ink | 旧纸纹理、逐笔画出的双线钢笔线描、水彩晕染（带底色遮挡）、印章、程序化山脊 | 色调/暗化 | 历史段落、怀旧、地方志 |
| Globe | 见上表 MapLayout | | 全球布局、出口、供应链 |
| Overlays | 胶片颗粒（预生成 PNG，低成本）、暗角、栏目角标、SafeAreaGuide | | 全部 |

## 两套工程的关系（2026-12-14）
- 根目录（`src/`、`scripts/`、`_repo/` bundle）是初始化线程建的工程骨架与渲染流水线。
- `studio/` 是 EP001 实际制作所用工程（独立可运行，见 `studio/README.md`）。两者尚未合并；下一期建议把 `studio/src/lib` 与 `studio/audio` 并入根工程并改用 `scripts/render.sh`，合并时以 EP001 成片为回归基准。
