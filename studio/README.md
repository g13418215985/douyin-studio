# douyin-studio · 视频工程（Remotion + Python 音频）

## 目录
- `src/lib/` —— 可复用组件（见上级 COMPONENTS.md）
  - `core.ts` 时间/缓动/噪声/节拍工具；`theme.ts` 字体、安全区、配色
  - `Subtitles.tsx` 动态字幕系统（8 种风格）+ SourceTag
  - `Overlays.tsx` 胶片颗粒、暗角、栏目角标、SafeAreaGuide
  - `visual/Kitchen.tsx` 厨房写实场景（面团、瓷盆、蒸笼、窗光）
  - `visual/Micro.tsx` 暗场显微元件（细胞出芽、气泡、面筋网络、景深、分子）
  - `visual/Ink.tsx` 纸本钢笔线描 + 水彩 + 印章 + 山脉生成
  - `visual/Globe.tsx` 正射投影地球/区域地图（只画陆地，无国界）+ 航线
- `src/episodes/<期>/` —— 单期镜头与 `cues.json`（字幕、场景、音效、音乐自动化的唯一时间轴）
- `audio/lib/` —— `musiclib.py` MIDI 作曲+FluidSynth 渲染；`sfxlib.py` 程序化音效库；`mixer.py` 自动音效时间轴+混音+响度
- `audio/episodes/` —— 单期作曲与混音脚本
- `tools/qa_check.py` 成片技术检查；`tools/qa_stills.sh` 渲染指定秒数样帧并拼成手机尺寸联系表

## 环境
```
sudo apt-get install -y fluidsynth fluid-soundfont-gm fonts-noto-cjk fonts-noto-cjk-extra
pip install mido scipy numpy pillow
npm install
```
## 一期的流程（以 EP001 为例）
```
python3 audio/episodes/ep001_music.py                 # 作曲 → audio/build/ep001/stem_*.wav
npx remotion render EP001 out/silent.mp4 --codec=h264 --crf=18   # 4 核约 10 分钟/120 秒
python3 audio/episodes/ep001_mix.py                   # 音效+音乐混音 → mix_final.wav（约 -15 LUFS，TP ≈ -2）
# 交付编码（手机兼容，EP001 掉帧问题后定为标准）：标准范围 yuv420p、High@4.1、码率上限 10M、2 秒关键帧
ffmpeg -i out/silent.mp4 -i audio/build/ep001/mix_final.wav -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -profile:v high -level 4.1 -preset slow -crf 19 \
  -maxrate 10M -bufsize 20M -g 60 -keyint_min 30 -bf 2 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -r 30 -fps_mode cfr -c:a aac -b:a 192k -movflags +faststart -shortest out/final.mp4
npx remotion still EP001-Cover out/cover.png
python3 tools/qa_check.py out/final.mp4 src/episodes/ep001/cues.json out/qa
```
