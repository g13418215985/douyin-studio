# 商业科技音频制作系统 V1.0 · 建设报告（2026-12-14）

## 1. 实际音频素材库
- 来源：**Mixkit**（第一优先）。共 **101 个**，全部经 Mixkit 官方下载弹窗给出的地址下载：**44 首 BGM（11 类 × 4）+ 57 个音效（14 类）**，约 366 MB。
- 存放：云端项目文件夹 `douyin-studio/audio-library/{bgm,sfx}/<分类>/`（不进 Git）。
- 每个文件已做：完整解码检查（101/101 正常）、EBU R128 响度与真峰值测量、哈希登记。
- **未做**：人耳试听（选曲依据是 Mixkit 页面的流派/情绪/乐器标签，已排除标注人声的曲目）。`has_vocals` 均标为 unknown，`human_listened` 均为 false。首次使用前需试听确认。
- 分类与曲目清单：audio/README.md。

## 2. 授权记录
- 许可原文快照：`audio/licenses/MIXKIT_LICENSE_SNAPSHOT_2026-12-14.md`（音乐许可 + 音效许可 + 用户条款要点）。
- 逐条记录：`audio/AUDIO_LICENSES.csv`（名称、作者、来源页、官方下载页、下载日期、许可类型与地址、商用/社交平台条件、署名、限制、版权识别风险、存储路径、凭证、下载原件 SHA256、音频数据 SHA256）。
- 单个凭证：`audio-library/licenses/mixkit/<id>-download-modal.html`（下载时的官方弹窗页面存档）。
- 核实结论：Mixkit 音乐可用于社交平台视频（含商业），**无需署名**；不得 remix/做纯音乐作品、不得电视广播/游戏/CD、不得登记 Content ID；音效限制更少（不得单独再分发）。
- 风险：Mixkit 曲目使用广泛，平台指纹可能误判，已标"中低"；有凭证可申诉。

## 3. 音频管理系统
`audio/AUDIO_INDEX.json`（素材索引，含分类、标签、时长、响度、授权状态）· `AUDIO_LICENSES.csv` · `AUDIO_HISTORY.csv`（使用历史）· `AUDIO_STYLE_GUIDE.md`（声音设计规范，含两个栏目的声音逻辑、混音标准、音效原则）· `episodes/_TEMPLATE/SOUND_DESIGN.md`（每期声音设计方案模板）· `selection_mixkit.json` + `mixkit_catalog_snapshot.json`（选曲依据）。

## 4. 音频处理代码
| 文件 | 能力 |
|---|---|
| scripts/audio/mixkit.py | Mixkit 检索 + 官方下载流程解析（限速 1.5 秒/次、本地缓存） |
| scripts/audio/ingest_mixkit.py | 下载 → 入库 → 凭证存档 → 探测 → 登记（幂等） |
| scripts/audio/library.py | 路径、索引读写、授权表导出、探测、音频数据哈希 |
| scripts/audio/audiokit.py | 自动裁剪、淡入淡出（等功率）、循环交叉淡化衔接、多层混音、BGM 避让、短暂静默、两遍 loudnorm 响度标准化、削波检测、完整性检查、节拍/段落/高潮估计、自动音效时间轴、成片音轨替换 |
| scripts/audio/history.py | 使用历史记录、近 5 期避重推荐 |
| scripts/audio/stage_assets.py | 把方案引用的素材登记到 Remotion public 目录 |
| src/lib/audio/ | AudioTimeline（master/layers）、BeatSync（snapToBeat / beatCuts / useBeatPulse）、与混音器一致的包络数学 |

## 5. 功能测试结果（真实素材、真实运行）
`tests/test_audio.py`：**9/9 通过**
| 测试 | 结果 |
|---|---|
| 素材库完整性（101 个：文件存在、音频哈希一致、可完整解码、授权已核实） | 通过 |
| 裁剪+淡入淡出（12.000 s，首尾峰值 < 0.0002） | 通过 |
| 循环衔接（7.4 s 工厂环境音 → 30 s，接缝最大样本跳变 0.0225，原素材 0.0219） | 通过 |
| 削波检测（人为削波信号检出 54800 个削波样本） | 通过 |
| 节拍分析（Close Up：估计 103.4 BPM，163 拍） | 通过（BPM 为估计值，未与官方 BPM 对照） |
| 自动音效时间轴（7 个事件 → 6 个 cue，0.1 s 内重叠事件被合并，同类轮换不同素材） | 通过 |
| 完整混音（BGM+2 层环境音+6 音效+避让+静默）→ -13.9 LUFS / -1.5 dBTP / 0 削波 | 通过 |
| 静默与避让生效（静默窗 -100.9 dB，避让窗比前段低 5.4 dB） | 通过 |
| 使用历史与避重推荐（用过的曲目被排到最后） | 通过 |

`tests/render_audio_check.sh`：Remotion 真实渲染 20 秒自检片
- master 模式成片：**-14.0 LUFS，真峰值 -1.5 dBTP，0 削波**，AAC 48 kHz 立体声 → 通过
- layers 模式成片：-17.9 LUFS（预览模式不做响度标准化，符合设计）
- 抽帧检查：静默窗与音效 cue 的画面指示与时间一致。
- **未做**：人耳听感评审（我无法收听音频）。

## 6. 未完成事项
1. **Pixabay**：网站页面对脚本返回 403，不能绕过；需要 `PIXABAY_API_KEY`。另外 Pixabay 官方 API 文档只覆盖图片和视频，**音乐/音效可能无法通过 API 获取**（未验证）——可能只能由你在手机/电脑浏览器下载后上传，再由我登记。
2. **Freesound**：API 可达，需 `FREESOUND_API_KEY`（免费申请），只收 CC0 / CC-BY。**真实实验室环境音、服务器机房声、工业机器人实录**在 Mixkit 上很少，优先从 Freesound 补。
3. **人耳试听**：101 个素材均未试听；人声、音质、是否"廉价感"都需要听。
4. **与 EP001 音频流程的合并**：`studio/audio/lib/mixer.py`（程序化作曲 + cues.json，含总线压缩与过采样限幅）与本系统并存；尚未统一为一个混音器。
5. 原创音乐/音效（第三优先）本次未扩充：EP001 线程已有程序化作曲与音效库，未重复建设。

## 7. 下一阶段建议
1. 在环境设置中添加 `FREESOUND_API_KEY`，补齐实验室、机房、产线实录环境音（每类 3–5 个）。
2. 首期使用时安排一次试听评审，把结论写回 AUDIO_INDEX（human_listened / has_vocals / notes），淘汰不合格曲目。
3. 把 EP001 mixer 的压缩/限幅移植进 audiokit，或让 mixer.py 读取 AUDIO_INDEX 素材，收敛为一套混音器。
4. 为《一周AI手记》制作 2 秒栏目声音标识（原创，避免第三方素材的独占性问题）。
5. 根据 PERFORMANCE.csv 的真实数据（有了再说）比较不同声音策略的完播率，不臆测。
