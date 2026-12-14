#!/usr/bin/env bash
# 把仓库状态持久化到云端：① 推送 GitHub（已配置时）② 在项目文件夹保存 git bundle ③ 镜像规范/记忆等文本文件。
# 镜像时不覆盖其他线程在项目文件夹中改过的文件（用上次同步的哈希清单判断），冲突会列出。
# 用法：先 git commit，再 bash scripts/persist.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
cd "$REPO_ROOT"
git diff --quiet && git diff --cached --quiet || { log "有未提交的修改，请先 git commit"; exit 1; }

if git remote get-url origin >/dev/null 2>&1; then
  log "推送到 GitHub"; git push -q origin HEAD
else
  log "未配置 GitHub origin，跳过推送（仅保存到项目文件夹）"
fi

[ -d "$STUDIO_STORE" ] || { log "云端存储不可用：$STUDIO_STORE"; exit 1; }
mkdir -p "$STUDIO_STORE/_repo"
git bundle create -q "$STUDIO_STORE/_repo/douyin-studio.bundle.tmp" --all
mv -f "$STUDIO_STORE/_repo/douyin-studio.bundle.tmp" "$STUDIO_STORE/_repo/douyin-studio.bundle"
log "已保存 bundle：$STUDIO_STORE/_repo/douyin-studio.bundle"

MAN="$STUDIO_STORE/_repo/manifest.sha256"; touch "$MAN"
NEW=$(mktemp); conflicts=()
while IFS= read -r f; do
  dst="$STUDIO_STORE/$f"; src_sum=$(sha256sum "$f" | cut -d' ' -f1)
  last=$(awk -v f="$f" '{h=$1; $1=""; sub(/^ +/,""); if ($0==f) print h}' "$MAN" | head -1)
  if [ -f "$dst" ]; then
    dst_sum=$(sha256sum "$dst" | cut -d' ' -f1)
    if [ "$dst_sum" != "$src_sum" ] && [ "$dst_sum" != "$last" ]; then
      # 项目文件夹里的版本既不是本仓库版本，也不是上次同步的版本：其他线程改过，保留对方
      conflicts+=("$f"); [ -n "$last" ] && echo "$last  $f" >> "$NEW"; continue
    fi
  fi
  mkdir -p "$(dirname "$dst")"; [ "${dst_sum:-}" = "$src_sum" ] || cp "$f" "$dst"; echo "$src_sum  $f" >> "$NEW"; dst_sum=
done < <(git ls-files)
mv -f "$NEW" "$MAN"
if [ ${#conflicts[@]} -gt 0 ]; then
  log "以下文件在项目文件夹中被其他线程修改过，未覆盖，请先合并到仓库："; printf '  %s\n' "${conflicts[@]}"
fi
log "镜像完成：$STUDIO_STORE"
