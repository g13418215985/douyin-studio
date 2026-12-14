#!/usr/bin/env bash
# 把仓库状态持久化到云端：① 推送 GitHub（已配置时）② 在项目文件夹保存 git bundle ③ 镜像规范/记忆等文本文件。
# 镜像时不覆盖其他线程在项目文件夹中改过的文件（用上次同步的哈希清单判断），冲突会列出。
# 用法：先 git commit，再 bash scripts/persist.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
cd "$REPO_ROOT"
git diff --quiet && git diff --cached --quiet || { log "有未提交的修改，请先 git commit"; exit 1; }

if git remote get-url origin >/dev/null 2>&1; then
  log "推送到 GitHub"; git push -q -u origin HEAD || log "警告：推送 GitHub 失败（检查 Claude GitHub App 是否已安装到该仓库），继续保存到项目文件夹"
else
  log "未配置 GitHub origin，跳过推送（仅保存到项目文件夹）"
fi

[ -d "$STUDIO_STORE" ] || { log "云端存储不可用：$STUDIO_STORE"; exit 1; }
mkdir -p "$STUDIO_STORE/_repo"
git bundle create -q "$STUDIO_STORE/_repo/douyin-studio.bundle.tmp" --all
mv -f "$STUDIO_STORE/_repo/douyin-studio.bundle.tmp" "$STUDIO_STORE/_repo/douyin-studio.bundle"
log "已保存 bundle：$STUDIO_STORE/_repo/douyin-studio.bundle"

# 项目文件夹中的版本若等于本仓库历史上任何一个版本，说明未被其他线程改过，可以覆盖；否则保留对方并列为冲突。
KNOWN=$(mktemp); git rev-list --objects --all | cut -d' ' -f1 | sort -u > "$KNOWN"
conflicts=()
while IFS= read -r f; do
  dst="$STUDIO_STORE/$f"
  if [ -f "$dst" ]; then
    # 项目文件夹会给写入的二进制文件追加 C2PA 元数据，字节不同但内容相同：已存在的二进制文件不再比较
    case "$f" in *.png|*.jpg|*.jpeg|*.webp|*.wav|*.mp3|*.mp4|*.otf) continue;; esac
    cmp -s "$f" "$dst" && continue
    if ! grep -qx "$(git hash-object "$dst")" "$KNOWN"; then conflicts+=("$f"); continue; fi
  fi
  mkdir -p "$(dirname "$dst")"; cp "$f" "$dst"
done < <(git -c core.quotePath=false ls-files)
rm -f "$KNOWN" "$STUDIO_STORE/_repo/manifest.sha256"
if [ ${#conflicts[@]} -gt 0 ]; then
  log "以下文件在项目文件夹中被其他线程修改过，未覆盖，请先合并到仓库："; printf '  %s\n' "${conflicts[@]}"
fi
log "镜像完成：$STUDIO_STORE"
