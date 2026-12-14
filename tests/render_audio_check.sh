#!/usr/bin/env bash
# 真实渲染验证：混音 → 登记到 public → Remotion 渲染（master 与 layers 两种模式）→ 测量成片音频。
# 用法：bash tests/render_audio_check.sh [outdir]   （先运行 tests/test_audio.py 生成 sound_plan.json / mix.wav / beatgrid）
set -euo pipefail
cd "$(dirname "$0")/.."
T="${1:-/tmp/audio_test}"
python3 -I scripts/audio/stage_assets.py "$T/sound_plan.json" "$T/plan_staged.json" --master "$T/mix.wav"
python3 -I - "$T" <<'PY'
import json, sys; T = sys.argv[1]
plan = json.load(open(f"{T}/plan_staged.json")); grid = json.load(open(f"{T}/beatgrid_1167.json"))
# 自检片用 79 号曲作为 BGM：重新分析其节拍
import subprocess; subprocess.run(["python3", "-I", "scripts/audio/audiokit.py", "analyze", "mixkit-music-79", "--json", f"{T}/beatgrid_79.json"], check=True, capture_output=True)
grid = json.load(open(f"{T}/beatgrid_79.json"))
for mode in ("master", "layers"):
    json.dump({"plan": plan, "grid": {k: grid[k] for k in ("bpm_estimate", "beats", "downbeats")}, "mode": mode}, open(f"{T}/props_{mode}.json", "w"))
PY
CHROME_ARGS=(); command -v google-chrome >/dev/null && CHROME_ARGS=(--browser-executable="$(command -v google-chrome)")
for mode in master layers; do
  npx remotion render src/index.ts AudioSystemCheck "$T/render_$mode.mp4" --props="$T/props_$mode.json" "${CHROME_ARGS[@]}" --log=error
  python3 -I scripts/audio/audiokit.py check "$T/render_$mode.mp4" > "$T/render_$mode.json"
  echo "== $mode"; cat "$T/render_$mode.json"
done
