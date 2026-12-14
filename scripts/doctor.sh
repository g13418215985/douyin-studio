#!/usr/bin/env bash
# 制作能力自检：只报告实测结果，不推测。用法：bash scripts/doctor.sh
source "$(dirname "$0")/lib.sh"
cd "$REPO_ROOT"
ok=0; bad=0
row() { if [ "$2" = PASS ]; then ok=$((ok+1)); else bad=$((bad+1)); fi; printf '%-6s %-28s %s\n' "$2" "$1" "$3"; }

v=$(node -v 2>/dev/null) && row "Node.js" PASS "$v" || row "Node.js" FAIL "未安装"
v=$(ffmpeg -version 2>/dev/null | head -1 | awk '{print $3}') && [ -n "$v" ] && row "FFmpeg" PASS "$v" || row "FFmpeg" FAIL "未安装"
for flt in loudnorm ebur128 blackdetect freezedetect; do
  ffmpeg -hide_banner -filters 2>/dev/null | grep -q " $flt " && row "FFmpeg 滤镜 $flt" PASS "" || row "FFmpeg 滤镜 $flt" FAIL ""
done
v=$(python3 -c 'import numpy,PIL;print("numpy",numpy.__version__,"pillow",PIL.__version__)' 2>/dev/null) && row "Python 依赖" PASS "$v" || row "Python 依赖" FAIL "运行 bootstrap"
[ -d node_modules/remotion ] && row "Remotion" PASS "$(node -p 'require("./node_modules/remotion/package.json").version')" || row "Remotion" FAIL "运行 bootstrap"
b="${CHROME_PATH:-$(command -v google-chrome || command -v chromium || true)}"
[ -n "$b" ] && row "浏览器" PASS "$b" || { [ -d node_modules/.remotion ] && row "浏览器" PASS "Remotion headless shell" || row "浏览器" FAIL "无"; }
n=$(ls public/fonts/*.otf 2>/dev/null | wc -l); [ "$n" -ge 6 ] && row "中文字体 (Noto SC)" PASS "$n 个字重" || row "中文字体 (Noto SC)" FAIL "仅 $n 个"
[ -d "$STUDIO_STORE" ] && [ -w "$STUDIO_STORE" ] && row "云端持久化存储" PASS "$STUDIO_STORE" || row "云端持久化存储" FAIL "$STUDIO_STORE 不可写"
r=$(git remote get-url origin 2>/dev/null) && row "GitHub 远程仓库" PASS "$r" || row "GitHub 远程仓库" FAIL "未配置 origin"

for h in https://mixkit.co https://assets.mixkit.co https://freesound.org https://www.cninfo.com.cn https://www.sse.com.cn https://www.szse.cn https://www.hkexnews.hk "https://api.pexels.com/v1/search?query=city" https://pixabay.com/api/ "https://freesound.org/apiv2/search/text/?query=rain"; do
  code=$(curl -s -o /dev/null -m 12 -w '%{http_code}' "$h" 2>/dev/null)
  case "$code" in
    2*|3*) row "网络 $(echo "$h" | sed -e "s#https://##" -e "s#[/?].*##")" PASS "HTTP $code" ;;
    401|400) row "网络 $(echo "$h" | sed -e "s#https://##" -e "s#[/?].*##")" PASS "HTTP $code（可达，需 API Key）" ;;
    *) row "网络 $(echo "$h" | sed -e "s#https://##" -e "s#[/?].*##")" FAIL "HTTP $code" ;;
  esac
done
for k in PEXELS_API_KEY PIXABAY_API_KEY FREESOUND_API_KEY; do
  [ -n "${!k:-}" ] && row "密钥 $k" PASS "已配置" || row "密钥 $k" FAIL "未配置"
done
echo "----"; echo "PASS $ok / FAIL $bad"
