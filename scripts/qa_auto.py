"""成片自动技术检查（不替代人工五角色审核）。
输出：qa_auto.json、qa_auto.md、qa_contact_sheet.jpg（手机尺寸抽帧 + 抖音界面遮挡区）。
用法：python3 -I scripts/qa_auto.py <video.mp4> <out_dir>
退出码：0 无硬性问题；1 发现硬性问题。
"""
import json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

VIDEO, OUT = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 与 src/lib/presets.ts 的 UI_OCCLUSION 保持一致
UI = [(0, 0, 1080, 160), (900, 900, 180, 700), (0, 1500, 1080, 420)]
THUMB_W = 360  # 约等于手机上的实际显示宽度（逻辑像素）


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


probe = json.loads(run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", VIDEO]).stdout)
v = next(s for s in probe["streams"] if s["codec_type"] == "video")
a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
dur = float(probe["format"]["duration"])
num, den = map(int, v["r_frame_rate"].split("/"))
res = {"duration_s": round(dur, 2), "width": v["width"], "height": v["height"], "fps": round(num / den, 3),
       "video_codec": v["codec_name"], "audio_codec": a["codec_name"] if a else None}

err = run(["ffmpeg", "-hide_banner", "-nostats", "-i", VIDEO,
           "-vf", "blackdetect=d=0.3:pix_th=0.06,freezedetect=n=0.001:d=2.5",
           "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
res["black_segments"] = [{"start": float(s), "end": float(e)} for s, e in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", err)]
res["freeze_starts"] = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", err)]
summary = err[err.rfind("Summary:"):] if "Summary:" in err else ""
m = re.search(r"I:\s+(-?[\d.]+) LUFS", summary); res["integrated_lufs"] = float(m.group(1)) if m else None
m = re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", summary); res["true_peak_dbtp"] = float(m.group(1)) if m and m.group(1) != "-inf" else None

problems, notes = [], []
if (res["width"], res["height"]) != (1080, 1920): notes.append(f"分辨率 {res['width']}×{res['height']}，非默认 1080×1920")
if abs(res["fps"] - 30) > 0.01: notes.append(f"帧率 {res['fps']}，非默认 30")
if not a: problems.append("没有音轨")
if res["black_segments"]: problems.append(f"检测到 {len(res['black_segments'])} 段黑屏（≥0.3 秒）")
if res["freeze_starts"]: notes.append(f"检测到 {len(res['freeze_starts'])} 处 ≥2.5 秒静止画面，确认是否为有意的留白")
if res["true_peak_dbtp"] is not None and res["true_peak_dbtp"] > -1.0: problems.append(f"真峰值 {res['true_peak_dbtp']} dBTP 超过 -1 dBTP")
if res["integrated_lufs"] is not None and not (-16.5 <= res["integrated_lufs"] <= -11.5): notes.append(f"整体响度 {res['integrated_lufs']} LUFS，目标约 -14")
res["problems"], res["notes"] = problems, notes

# 联系表：每 ~2 秒一帧，缩到手机尺寸，叠加界面遮挡区
step = 2.0 if dur <= 200 else dur / 100
times = [round(t * step + step / 2, 2) for t in range(int(dur // step))] or [dur / 2]
font_path = os.path.join(ROOT, "public/fonts/NotoSansSC-Bold.otf")
font = ImageFont.truetype(font_path, 18) if os.path.exists(font_path) else ImageFont.load_default()
scale = THUMB_W / 1080
th = int(1920 * scale)
tiles = []
with tempfile.TemporaryDirectory() as tmp:
    for i, t in enumerate(times):
        p = os.path.join(tmp, f"{i}.jpg")
        run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", VIDEO, "-frames:v", "1", "-vf", f"scale={THUMB_W}:{th}", "-q:v", "4", p, "-y"])
        if not os.path.exists(p): continue
        im = Image.open(p).convert("RGB")
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        for x, y, w, h in UI:
            d.rectangle([x * scale, y * scale, (x + w) * scale, (y + h) * scale], fill=(255, 40, 40, 60))
        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
        ImageDraw.Draw(im).text((8, 6), f"{t:.1f}s", fill=(255, 255, 0), font=font)
        tiles.append(im)
cols = 6
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (THUMB_W + 8) + 8, rows * (th + 8) + 8), (24, 24, 24))
for i, im in enumerate(tiles):
    sheet.paste(im, (8 + (i % cols) * (THUMB_W + 8), 8 + (i // cols) * (th + 8)))
sheet.save(os.path.join(OUT, "qa_contact_sheet.jpg"), quality=82)

with open(os.path.join(OUT, "qa_auto.json"), "w") as f:
    json.dump(res, f, ensure_ascii=False, indent=2)
md = ["# 自动技术检查（仅技术项，不代表审核通过）", "",
      f"- 时长 {res['duration_s']} 秒｜{res['width']}×{res['height']}｜{res['fps']} fps｜视频 {res['video_codec']}｜音频 {res['audio_codec']}",
      f"- 整体响度 {res['integrated_lufs']} LUFS｜真峰值 {res['true_peak_dbtp']} dBTP",
      "", "## 硬性问题", *(f"- {p}" for p in problems or ["无"]),
      "", "## 提示", *(f"- {n}" for n in notes or ["无"]),
      "", "## 仍需人工完成", "- 按 QA_CHECKLIST.md 五角色审核、100 分评分",
      "- 查看 qa_contact_sheet.jpg：红色为抖音界面遮挡区，检查字幕与关键信息是否落入；缩略图宽 360px，检查文字是否清晰",
      "- 未在真机上播放；如需真机确认，请在手机上打开 preview_720p.mp4"]
with open(os.path.join(OUT, "qa_auto.md"), "w") as f:
    f.write("\n".join(md) + "\n")
print("\n".join(md))
sys.exit(1 if problems else 0)
