# 公共变量：所有路径相对仓库根目录或环境变量，不使用任何 Windows/本地电脑路径。
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# 云端持久化存储（项目文件夹，跨线程、跨设备可见）。可用 STUDIO_STORE 覆盖。
STUDIO_STORE="${STUDIO_STORE:-/mnt/project-files/douyin-studio}"
FONT_BASE="https://raw.githubusercontent.com/notofonts/noto-cjk/main"
FONT_FILES=(
  "Sans/SubsetOTF/SC/NotoSansSC-Regular.otf"
  "Sans/SubsetOTF/SC/NotoSansSC-Bold.otf"
  "Sans/SubsetOTF/SC/NotoSansSC-Black.otf"
  "Serif/SubsetOTF/SC/NotoSerifSC-Regular.otf"
  "Serif/SubsetOTF/SC/NotoSerifSC-Bold.otf"
  "Serif/SubsetOTF/SC/NotoSerifSC-Black.otf"
)
log() { printf '[%s] %s\n' "$(date +%H:%M:%S)" "$*"; }
