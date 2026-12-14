#!/usr/bin/env bash
# 云端渲染 + 自动 QA + 发布到云端存储（手机可预览/下载）。
# 用法：bash scripts/render.sh <CompositionId> <期目录名> [props.json]
# 例：  bash scripts/render.sh PipelineCheck 0000-00-00_SYS_pipeline-check
set -euo pipefail
source "$(dirname "$0")/lib.sh"
cd "$REPO_ROOT"
COMP="${1:?缺少 CompositionId}"; EP="${2:?缺少期目录名}"; PROPS="${3:-}"
OUT="out/$EP"; mkdir -p "$OUT"
PROPS_ARG=(); [ -n "$PROPS" ] && PROPS_ARG=(--props="$PROPS")

log "渲染 $COMP → $OUT/final.mp4"
npx remotion render src/index.ts "$COMP" "$OUT/final.mp4" "${PROPS_ARG[@]}" --log=warn

if npx remotion compositions src/index.ts 2>/dev/null | grep -q "^${COMP}Cover "; then
  log "渲染封面 ${COMP}Cover"
  npx remotion still src/index.ts "${COMP}Cover" "$OUT/cover.png" "${PROPS_ARG[@]}" --log=warn
fi

log "手机预览版 720×1280"
ffmpeg -v error -y -i "$OUT/final.mp4" -vf scale=720:1280 -c:v libx264 -preset veryfast -crf 27 -c:a aac -b:a 128k -movflags +faststart "$OUT/preview_720p.mp4"

log "自动 QA"
python3 -I scripts/qa_auto.py "$OUT/final.mp4" "$OUT" || log "自动 QA 发现问题，详见 $OUT/qa_auto.md"

DEST="$STUDIO_STORE/episodes/$EP/output"
if [ -d "$STUDIO_STORE" ]; then
  mkdir -p "$DEST"
  for f in final.mp4 preview_720p.mp4 cover.png qa_contact_sheet.jpg qa_auto.md qa_auto.json; do
    [ -f "$OUT/$f" ] && cp "$OUT/$f" "$DEST/$f"
  done
  log "已发布到云端存储：$DEST"
else
  log "警告：云端存储 $STUDIO_STORE 不可用，成片仅在本容器 $OUT（容器重建后会丢失）"
fi
