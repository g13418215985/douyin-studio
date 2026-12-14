# CAPABILITIES · 制作能力清单

> 最近检测：2026-12-14 01:15 UTC（云端容器）。只记录实测结果。重新检测：`bash scripts/doctor.sh`。
> 原则：**云端优先**，手机发指令即可完成全流程；不依赖个人电脑。

## ✅ 已实现（已实测）
| 能力 | 实测结果 |
|---|---|
| 一键环境安装与自检 | `scripts/bootstrap.sh` 安装 Node 依赖、Python 依赖、字体并输出 doctor 报告；全程不用本地电脑文件 |
| Remotion 云端渲染 | 4.0.549 + 系统 Chrome；1080×1920/30fps/H.264+AAC；4 秒自检片全流程（渲染+预览版+QA+发布）约 35 秒 |
| 中文字体 | Noto Sans SC / Noto Serif SC 各 3 个字重（SIL OFL 1.1，可商用），从 GitHub 下载并缓存在项目文件夹 |
| 自动技术 QA | `scripts/qa_auto.py`：分辨率/帧率/编码、黑屏、长静止、积分响度、真峰值、手机尺寸联系表 + 抖音遮挡区 |
| 手机预览版 | 每次渲染自动生成 720×1280 faststart 预览版 |
| 云端持久化存储 | 成片与大文件存项目文件夹 `/mnt/project-files/douyin-studio/`，跨线程可见，可附到线程供手机查看/下载 |
| 仓库备份 | `scripts/persist.sh`：git bundle 备份到项目文件夹 + 文本文件镜像（不覆盖其他线程的修改） |
| 用户上传素材归档 | `scripts/ingest_uploads.sh`：手机上传图片/视频/音频 → 期素材目录 + 授权登记 |
| 资料研究 | WebSearch/WebFetch；巨潮资讯、上交所、港交所披露易、SEC 可直接访问；深交所偶发超时 |
| 素材站网络 | Mixkit、Freesound、Pixabay API、Pexels API 均已放行并可达 |
| EP001 成熟工程 `studio/` | 已并入版本控制（原样保留，未重构）：8 种字幕风格、写实/显微/纸本/地球视觉组件、MIDI+FluidSynth 原创配乐、程序化音效、混音器、字幕时长 QA。bootstrap 自动安装其依赖；从备份恢复后封面渲染实测通过 |
| GitHub 私有仓库 | `g13418215985/douyin-studio`，已推送；`scripts/persist.sh` 自动推送 + 项目文件夹 bundle 备份 |
| 专用云端环境 `douyin-studio` | 网络放行素材站/交易所；启动脚本自动运行 bootstrap（2026-12-14 创建，需在项目设置中选用；首次新会话启动未实测） |
| FFmpeg 6.1 | libx264、aac、loudnorm、ebur128、blackdetect、freezedetect、ass 字幕 |

## 🟡 待优化
| 能力 | 现状 | 下一步 |
|---|---|---|
| Pexels / Pixabay / Freesound API | 可达但缺 API Key（网站页面本身拒绝脚本访问，不绕过） | 用户免费注册后在云端环境添加密钥 |
| 音频响度标准化 | ✅ 已实现：`scripts/audio/audiokit.py mix/normalize` 两遍 loudnorm → -14 LUFS / -1.5 dBTP，削波与完整性自动检测（2026-12-14 实测） | — |
| 渲染性能 | 4 核 CPU 无 GPU；完整 150 秒成片未实测 | 首期实测并记录耗时 |
| 抖音遮挡区数值 | 经验值 | 用户发一张抖音播放页截图即可校准 |
| 手机真机观感 | 只能用缩略图模拟 | 用户在手机上查看预览版反馈 |

## ⬜ 未实现
| 能力 | 说明 | 替代方案 |
|---|---|---|
| ChatGPT 图像生成直连 | 云端无法调用用户的 ChatGPT | 提示词 → 用户手机生成 → 上传归档（已打通归档脚本） |
| AI 视频生成 | 无 | 实拍/官方素材 + 分层视差 + 代码动画 |
| 授权音乐/音效库 | 🟡 已建立：Mixkit 44 BGM + 57 音效，授权已核实，未人工试听；Pixabay 需 API Key 且音乐可能无 API；Freesound 需 API Key | 见 audio/README.md、docs/AUDIO_BUILD_REPORT_2026-12-14.md |
| 3D | @remotion/three 未测试 | 需要时验证 |
| 平台数据自动获取 | 不可行 | 用户手动提供 |
| TTS / AI 配音 | 按规定**禁止** | — |
