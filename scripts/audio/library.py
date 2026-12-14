"""音频素材库公共函数：路径、索引读写、授权表导出、探测（时长/响度/真峰值/完整性）。"""
import csv, json, os, re, subprocess

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
STUDIO_STORE = os.environ.get("STUDIO_STORE", "/mnt/project-files/douyin-studio")
STORE = os.environ.get("AUDIO_STORE", os.path.join(STUDIO_STORE, "audio-library"))
INDEX = os.path.join(REPO, "audio", "AUDIO_INDEX.json")
LICENSES_CSV = os.path.join(REPO, "audio", "AUDIO_LICENSES.csv")
HISTORY_CSV = os.path.join(REPO, "audio", "AUDIO_HISTORY.csv")

LICENSE_COLUMNS = [
    ("id", "素材ID"), ("title", "素材名称"), ("author", "作者"), ("source_site", "来源网站"),
    ("source_page", "原始页面"), ("download_modal", "官方下载页"), ("download_date", "下载日期"),
    ("license_name", "授权类型"), ("license_url", "协议地址"), ("commercial_use", "商业使用条件"),
    ("social_use", "社交平台使用条件"), ("attribution_required", "是否需要署名"),
    ("restrictions", "限制"), ("copyright_risk", "版权识别风险"), ("local_path", "本地存储路径(相对素材库)"),
    ("license_evidence", "授权凭证"), ("download_sha256", "下载原件SHA256"), ("audio_sha256", "音频数据SHA256(解码后)"), ("license_status", "授权状态"),
]


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:48] or "item"


def load_index():
    if os.path.exists(INDEX):
        return json.load(open(INDEX, encoding="utf-8"))
    return {"schema": 1, "store_root": "$AUDIO_STORE (默认 /mnt/project-files/douyin-studio/audio-library)", "assets": []}


def save_index(index):
    os.makedirs(os.path.dirname(INDEX), exist_ok=True)
    tmp = INDEX + ".tmp"
    json.dump(index, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, INDEX)


def write_licenses_csv(index):
    with open(LICENSES_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow([c[1] for c in LICENSE_COLUMNS])
        for a in index["assets"]:
            row = []
            for k, _ in LICENSE_COLUMNS:
                v = a.get(k, "")
                if isinstance(v, list): v = " ; ".join(v)
                if isinstance(v, bool): v = "是" if v else "否"
                row.append(v)
            w.writerow(row)


def asset_path(asset) -> str:
    return os.path.join(STORE, asset["local_path"])


def probe(path: str) -> dict:
    """时长/采样率/声道/编码 + EBU R128 积分响度与真峰值 + 全文件解码完整性检查。"""
    j = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "format=duration:stream=codec_name,sample_rate,channels",
         "-of", "json", path], capture_output=True, text=True, check=True).stdout)
    st = (j.get("streams") or [{}])[0]
    r = subprocess.run(["ffmpeg", "-nostats", "-v", "error", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    # -v error 抑制了 ebur128 汇总，因此另跑一次 info 级别取汇总
    s = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    summ = s[s.rfind("Summary:"):] if "Summary:" in s else ""
    lufs = re.search(r"I:\s*(-?[\d.]+|-inf) LUFS", summ)
    tp = re.search(r"Peak:\s*(-?[\d.]+|-inf) dBFS", summ)
    integrity = "ok" if r.returncode == 0 and not r.stderr.strip() else ("decode-errors: " + r.stderr.strip()[:200])
    f = lambda m: (None if not m or m.group(1) == "-inf" else float(m.group(1)))
    return {
        "duration": round(float(j["format"]["duration"]), 3), "sample_rate": int(st.get("sample_rate", 0) or 0),
        "channels": st.get("channels"), "codec": st.get("codec_name"),
        "lufs": f(lufs), "true_peak": f(tp), "integrity": integrity,
    }


def audio_hash(path: str) -> str:
    """解码后音频数据的 SHA256。项目文件夹会给文件追加内容凭证（C2PA）元数据，文件字节哈希会变化，
    但音频数据不变；完整性校验以此为准。"""
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-map", "0:a", "-f", "hash", "-hash", "sha256", "-"],
                         capture_output=True, text=True, check=True).stdout.strip()
    return out.split("=", 1)[1]
