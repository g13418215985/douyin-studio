#!/usr/bin/env bash
# 把用户从手机上传到项目的图片/视频/音频归档到某期素材目录，并登记授权待核表。
# 用法：bash scripts/ingest_uploads.sh <期目录名> <来源说明> [上传文件ID...]
# 例：  bash scripts/ingest_uploads.sh 2026-12-20_A_moutai "ChatGPT 图像生成（用户手机生成）" file_abc file_def
# 不给文件 ID 时归档 uploads 目录中尚未归档的全部文件。
set -euo pipefail
source "$(dirname "$0")/lib.sh"
EP="${1:?缺少期目录名}"; ORIGIN="${2:?缺少来源说明}"; shift 2
UP="${UPLOAD_DIR:-/mnt/project-files/uploads/hearth}"
DEST="$STUDIO_STORE/episodes/$EP/assets"; LOGF="$STUDIO_STORE/episodes/$EP/ASSET_LOG.md"
mkdir -p "$DEST"
[ -f "$LOGF" ] || printf '# 素材登记（%s）\n\n| 文件 | 类型 | 来源 | 授权/用途限制 | 画面标注要求 | 状态 |\n|---|---|---|---|---|---|\n' "$EP" > "$LOGF"
ids=("$@"); [ ${#ids[@]} -eq 0 ] && mapfile -t ids < <(ls "$UP" 2>/dev/null)
for id in "${ids[@]}"; do
  src="$UP/$id"; [ -f "$src" ] || { log "找不到 $src"; continue; }
  grep -q "| $id\." "$LOGF" && { log "已归档 $id"; continue; }
  mime=$(file -b --mime-type "$src")
  case "$mime" in
    image/png) ext=png;; image/jpeg) ext=jpg;; image/webp) ext=webp;; video/mp4) ext=mp4;; video/quicktime) ext=mov;;
    audio/mpeg) ext=mp3;; audio/x-wav|audio/wav) ext=wav;; *) log "跳过 $id（$mime）"; continue;;
  esac
  cp "$src" "$DEST/$id.$ext"
  note="—"; case "$ORIGIN" in *ChatGPT*|*AI*) note="须标注「AI 示意图」，不得冒充实拍";; esac
  echo "| $id.$ext | $mime | $ORIGIN | 待核实 | $note | 待核实 |" >> "$LOGF"
  log "归档 $id.$ext"
done
