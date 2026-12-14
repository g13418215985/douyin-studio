#!/usr/bin/env bash
# 一键安装并检查云端制作依赖。幂等：可重复运行。用法：bash scripts/bootstrap.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
cd "$REPO_ROOT"

need_apt=()
command -v ffmpeg >/dev/null || need_apt+=(ffmpeg)
command -v python3 >/dev/null || need_apt+=(python3)
# studio/ 工程（EP001）的音频与字体依赖：FluidSynth 原创配乐渲染、GM 音色库（MIT）、系统 Noto CJK 字体
command -v fluidsynth >/dev/null || need_apt+=(fluidsynth)
[ -f /usr/share/sounds/sf2/FluidR3_GM.sf2 ] || need_apt+=(fluid-soundfont-gm)
fc-list 2>/dev/null | grep -q "Noto Sans CJK" || need_apt+=(fonts-noto-cjk fonts-noto-cjk-extra)
if [ ${#need_apt[@]} -gt 0 ]; then
  log "安装系统依赖: ${need_apt[*]}"
  if command -v sudo >/dev/null && [ "$(id -u)" != 0 ]; then SUDO=sudo; else SUDO=; fi
  $SUDO apt-get update -qq && $SUDO apt-get install -y -qq "${need_apt[@]}"
fi

command -v node >/dev/null || { log "缺少 Node.js（需要 >=18），请在云端环境中安装"; exit 1; }
log "安装 Node 依赖"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --loglevel=error; else npm install --no-audit --no-fund --loglevel=error; fi

if [ -f studio/package.json ]; then
  log "安装 studio/ 工程 Node 依赖"
  (cd studio && if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --loglevel=error; else npm install --no-audit --no-fund --loglevel=error; fi)
fi

log "安装 Python 依赖"
python3 -m pip install -q --disable-pip-version-check -r requirements.txt 2>/dev/null \
  || python3 -m pip install -q --disable-pip-version-check --break-system-packages -r requirements.txt

if [ -z "${CHROME_PATH:-}" ] && ! command -v google-chrome >/dev/null && ! command -v chromium >/dev/null; then
  log "未发现系统浏览器，安装 Remotion headless shell"
  npx remotion browser ensure
fi

mkdir -p public/fonts
for f in "${FONT_FILES[@]}"; do
  name="$(basename "$f")"
  if [ ! -s "public/fonts/$name" ]; then
    # 优先从云端项目文件夹缓存复制，避免每次重新下载
    if [ -s "$STUDIO_STORE/cache/fonts/$name" ]; then cp "$STUDIO_STORE/cache/fonts/$name" "public/fonts/$name"
    else log "下载字体 $name"; curl -fsSL "$FONT_BASE/$f" -o "public/fonts/$name"; fi
  fi
done
if [ -d "$STUDIO_STORE" ] && [ ! -s "$STUDIO_STORE/cache/fonts/NotoSerifSC-Black.otf" ]; then
  mkdir -p "$STUDIO_STORE/cache/fonts" && for x in public/fonts/*.otf; do [ -s "$STUDIO_STORE/cache/fonts/$(basename "$x")" ] || cp "$x" "$STUDIO_STORE/cache/fonts/"; done
fi

[ -s public/audio/pipeline-check.wav ] || python3 -I scripts/make_test_tone.py public/audio/pipeline-check.wav

bash scripts/doctor.sh
