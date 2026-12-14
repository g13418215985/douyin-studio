# 音频系统 · 使用说明（商业科技音频制作系统 V1.0）

> 云端优先：只依赖 ffmpeg + numpy + Remotion，全部路径相对仓库或环境变量，不依赖任何个人电脑文件。

## 存储
| 内容 | 位置 | 进 Git？ |
|---|---|---|
| 音频原件（BGM/SFX） | `$AUDIO_STORE`，默认 `/mnt/project-files/douyin-studio/audio-library/{bgm,sfx}/<分类>/` | ❌（第三方音频禁止进仓库） |
| 下载凭证（官方下载弹窗 HTML） | `$AUDIO_STORE/licenses/mixkit/` | ❌ |
| 许可条款快照 | `audio/licenses/MIXKIT_LICENSE_SNAPSHOT_2026-12-14.md` | ✅ |
| 素材索引 | `audio/AUDIO_INDEX.json` | ✅ |
| 授权记录（Excel 可直接打开） | `audio/AUDIO_LICENSES.csv` | ✅ |
| 使用历史 | `audio/AUDIO_HISTORY.csv` | ✅ |
| 声音设计规范 | `audio/AUDIO_STYLE_GUIDE.md` | ✅ |
| 渲染用副本 | `public/audio/lib/`（stage_assets.py 生成） | ❌（.gitignore） |

**完整性说明**：项目文件夹会给写入的文件追加"内容凭证（C2PA）"元数据，文件字节哈希会变，但音频数据不变。
因此索引同时记录 `download_sha256`（Mixkit 下载原件的哈希，作授权凭证）与 `audio_sha256`（解码后音频数据哈希，作完整性校验）。

## 当前素材库（2026-12-14，全部来自 Mixkit，授权已核实，**未经人耳试听**）
| 类型 | 分类 | 数量 | 素材 |
|---|---|---|---|
| BGM | 商业发展史 (`cinematic_storytelling`) | 4 | A New Life（Eugenio Mininni，99s）；The Farewell（Eugenio Mininni，104s）；Discover（Eugenio Mininni，144s）；The Journey（Ahjay Stelino，108s） |
| BGM | 商业纪录片 (`corporate_documentary`) | 4 | Close Up（Michael Ramir C.，95s）；Infinity（Arulo，103s）；Curiosity（Diego Nava，100s）；Relaxation 03（Lily J，105s） |
| BGM | 重大突破 (`epic_cinematic`) | 4 | Dreaming Big（Ahjay Stelino，110s）；Epical Drums 05（Grigoriy Nuzhny，102s）；Epic Games（Ahjay Stelino，99s）；I Won't surrender（Michael Ramir C.，114s） |
| BGM | 科技未来 (`futuristic_technology`) | 4 | Stylz（Ahjay Stelino，100s）；Crumpled Letters（Michael Ramir C.，116s）；Sonnor（Eugenio Mininni，232s）；Your Breath（Eugenio Mininni，236s） |
| BGM | 全球商业 (`global_business`) | 4 | To the Next Round（Michael Ramir C.，126s）；Driving Ambition（Ahjay Stelino，102s）；Raising Me Higher（Ahjay Stelino，98s）；Ramp It Up（Ahjay Stelino，102s） |
| BGM | 工业制造 (`industrial_cinematic`) | 4 | Kraft Twerk（Alejandro Magaña (A. M.)，130s）；Razor Edge（Michael Ramir C.，104s）；Brainiac（Alejandro Magaña (A. M.)，106s）；Bang! Johann - Up（Eugenio Mininni，166s） |
| BGM | 深度分析 (`minimal_documentary`) | 4 | Minimal Techno 01（Alejandro Magaña (A. M.)，124s）；Xceed Thru Johann（Eugenio Mininni，232s）；Moon Walk（Eugenio Mininni，205s）；Pop Track 01（Lily J，122s） |
| BGM | 新闻资讯 (`modern_news`) | 4 | Coffee or Tea（Michael Ramir C.，125s）；Pop Track 03（Lily J，97s）；Snapshots（Ahjay Stelino，107s）；I'm Under The Radar（Michael Ramir C.，109s） |
| BGM | 思考与展望 (`reflective_cinematic`) | 4 | Forest Mist Whispers（Alejandro Magaña (A. M.)，151s）；First Kiss（Eugenio Mininni，203s）；Silent Descent（Eugenio Mininni，160s）；Classical 6（Jonny S.，110s） |
| BGM | 科技探索 (`science_technology`) | 4 | Daniel & Me（Eugenio Mininni，190s）；Punctus XII（Eugenio Mininni，289s）；Opalescent（Eugenio Mininni，284s）；New Bass 01（Lily J，96s） |
| BGM | 风险与挑战 (`suspense_ambient`) | 4 | A Voice from The Past（Eugenio Mininni，224s）；Fallen (Asper)（Eugenio Mininni，295s）；Feedback Dreams（Eugenio Mininni，149s）；Tapis（Eugenio Mininni，163s） |
| SFX | 自动化生产设备 (`automation_line`) | 4 | Industrial metal sliding door（2.5s）；Futuristic robotic mechanism（9.6s）；Mechanical technology movements（2.5s）；Shuffling gear mech item（2.0s） |
| SFX | 城市与交通环境 (`city_traffic`) | 4 | Urban ambient sound（65.7s）；Urban city ambience at night（126.3s）；City traffic background ambience（67.2s）；City downtown crowd ambience（120.1s） |
| SFX | 数据变化 (`data_change`) | 4 | Ticking counter（6.5s）；Electric ticking counter（9.9s）；Digital sweep effect（1.1s）；Digital quick tone（1.3s） |
| SFX | 电子设备 (`electronic_device`) | 4 | Static electric crackles（1.9s）；Interface device click（1.0s）；Electric buzz glitch（1.0s）；Electric welding and sparkles（7.9s） |
| SFX | 重要事件强调 (`emphasis_hit`) | 5 | Short bass hit（1.1s）；Knocking sub bass（3.0s）；Futuristic bass hit（2.8s）；Deep heartbeat impact（3.5s）；Big cinematic impact（7.9s） |
| SFX | 工厂机械运转 (`factory_machine`) | 5 | Industrial hum loop（44.9s）；Industrial machine hum（50.0s）；Factory metal hard hit（2.0s）；Industrial ambience hits（4.0s）；Industrial machine engine hum loop（7.4s） |
| SFX | 工业机器人 (`industrial_robot`) | 3 | Mechanical robot moving（8.4s）；Robotic servo buzz alert（4.0s）；Machine activation short（2.7s） |
| SFX | 实验室/办公室内环境 (`lab_office`) | 4 | Water bubble（0.4s）；Futuristic technology workshop ambience（17.0s）；Pouring water in a glass（8.0s）；Office ambience（42.1s） |
| SFX | 地图及产业链动画 (`map_chain`) | 4 | Fast small sweep transition（0.8s）；Cool interface click tone（0.2s）；Explainer video pops whoosh light pop（0.2s）；Modern technology select（0.5s） |
| SFX | 科技新闻转场（一周AI手记） (`news_transition`) | 3 | Intro news sound（3.5s）；Television news report transition（7.4s）；Technology alert transition（5.0s） |
| SFX | 纸张/文件（财报、公告） (`paper_docs`) | 3 | Camera digital shutter（1.5s）；Papers being moved or wrinkling（6.5s）；Pages of paper moving（1.5s） |
| SFX | 计算机与服务器环境 (`server_computer`) | 5 | Low electricity humming（19.2s）；Sci Fi computer technology（30.0s）；Futuristic Sci Fi computer ambience（23.5s）；Typing on a laptop keyboard（19.6s）；Technology computer calculations（4.0s） |
| SFX | 科技设备启动 (`tech_startup`) | 4 | Software interface start（2.3s）；Electronics power up（5.0s）；Futuristic machine starting（7.8s）；Sci Fi power（2.5s） |
| SFX | 轻量转场 (`transition_light`) | 5 | Cinematic tunnel reverb woosh（6.7s）；Air woosh（2.3s）；Fast whoosh transition（1.8s）；Fast swipe zoom（1.1s）；Technology transition slide（1.6s） |
## 每期制作流程（声音部分）
```bash
# 0. 选曲：按分类推荐，最近 5 期用过的 BGM 自动排后
python3 -I scripts/audio/history.py suggest corporate_documentary --n 4 --episode <期>
# 1. 节拍/段落分析（为 BeatSync 卡点、情绪高潮定位）
python3 -I scripts/audio/audiokit.py analyze mixkit-music-1167 --json episodes/<期>/beatgrid.json
# 2. 镜头事件 → 自动音效 cue（同类轮换、防堆叠），再人工增删
python3 -I scripts/audio/audiokit.py autosfx episodes/<期>/sfx_events.json episodes/<期>/sfx_layers.json --episode <期>
# 3. 写 episodes/<期>/sound_plan.json（BGM 段落 + 环境音 + 音效 + duck + silence），混音并自动检测
python3 -I scripts/audio/audiokit.py mix episodes/<期>/sound_plan.json out/<期>/mix.wav --report out/<期>/mix_report.json
# 4. 素材登记到 public，Remotion 里 <AudioTimeline plan={...} mode="master"/>（预览用 mode="layers"）
python3 -I scripts/audio/stage_assets.py episodes/<期>/sound_plan.json src/episodes/<期>/sound_plan.staged.json --master out/<期>/mix.wav
# 5. 渲染后复测成片音频；记录使用历史
python3 -I scripts/audio/audiokit.py check out/<期>/final.mp4
python3 -I scripts/audio/history.py record <期> episodes/<期>/sound_plan.json
```
`mix` 退出码：0 = 通过（响度 -14±1 LUFS、真峰值 ≤ -1.5 dBTP、0 削波样本、解码完整、时长正确）；2 = 未通过（见报告）。

## sound_plan.json 格式（秒为单位）
```json
{
 "duration": 120,
 "target": {"lufs": -14, "true_peak": -1.5},
 "layers": [
  {"type": "bgm", "asset": "mixkit-music-546", "start": 0, "src_in": 8, "duration": 46, "gain_db": -4, "fade_in": 1.5, "fade_out": 3, "role": "企业故事"},
  {"type": "ambience", "asset": "mixkit-sfx-2504", "start": 20, "duration": 15, "loop": true, "gain_db": -16, "role": "工厂空间感"},
  {"type": "sfx", "asset": "mixkit-sfx-2299", "start": 31.2, "gain_db": -10, "event": "key_number"}
 ],
 "duck": [{"start": 30.8, "end": 34, "depth_db": -8, "ramp": 0.4, "targets": ["bgm"]}],
 "silence": [{"start": 30.5, "end": 31.2, "ramp": 0.15, "targets": ["bgm", "ambience"]}],
 "master_fade_out": 1.0
}
```
事件类型（autosfx）：transition / hard_cut_impact / key_number / counter / chart_grow / map_pin / chain_link / ui_click / device_on / news_switch / document / robot / factory，或直接写分类键。

## Remotion 接口（src/lib/audio）
- `<AudioTimeline plan mode="master|layers" />`：master 播放已标准化的混音（正式渲染）；layers 逐层播放，淡入淡出/避让/静默与 FFmpeg 混音器同一套数学（预览对画面）。
- `snapToBeat(t, grid, {offset, srcIn, tolerance, downbeatsOnly})`：在容差内吸附到节拍，超出保留原时间（允许不卡点）。
- `beatCuts(shotDurations, grid, fps, {minShot, ...})`：镜头时长 → 吸附后的切点帧。
- `useBeatPulse(grid, {decay})`：强拍脉冲 0..1，用于克制的呼吸感动画。

## 新增素材
1. 在官网逐个确认授权 → 2. 把 ID 加入 `audio/selection_mixkit.json`（或为其他来源写同结构的 ingest 脚本）→ 3. `python3 -I scripts/audio/ingest_mixkit.py` → 4. 试听后在 AUDIO_INDEX.json 写 `human_listened` / `has_vocals` / `notes`。
未核实授权的素材不得写成 `license_status: verified`，`audiokit.py` 会拒绝使用非 verified 素材。

## 测试
```bash
python3 -I tests/test_audio.py /tmp/audio_test      # 9 项功能测试
bash tests/render_audio_check.sh /tmp/audio_test     # Remotion 真实渲染（master / layers）并测成片响度
```
