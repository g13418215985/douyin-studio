"""
qa_check.py —— 成片自动技术检查（必须对实际渲染的 MP4 运行）

用法：python3 tools/qa_check.py <video.mp4> <cues.json> <输出目录>
输出：
  qa_tech.json          规格、黑场、冻结帧、响度、真峰值、削波、字幕停留检查
  qa_contact_sheet.jpg  每 2 秒抽帧（手机尺寸 270×480）
  qa_ui_overlay.jpg     关键帧叠加抖音 UI 遮挡区（红色）——检查字幕与关键信息是否被遮挡
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def main(video, cues_path, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    cues = json.loads(Path(cues_path).read_text())
    rep = {}
    pr = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video]).stdout)
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    a = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    rep["spec"] = {"w": v["width"], "h": v["height"], "fps": v["r_frame_rate"], "vcodec": v["codec_name"],
                   "acodec": a[0]["codec_name"] if a else None, "duration": float(pr["format"]["duration"]),
                   "size_mb": round(int(pr["format"]["size"]) / 1e6, 1)}
    r = run(["ffmpeg", "-hide_banner", "-i", video, "-vf", "blackdetect=d=0.2:pix_th=0.06,freezedetect=n=0.001:d=2.5",
             "-an", "-f", "null", "-"])
    rep["black"] = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r.stderr)
    rep["freeze"] = re.findall(r"freeze_start: ([\d.]+)", r.stderr)
    r = run(["ffmpeg", "-hide_banner", "-i", video, "-af", "ebur128=peak=true,astats=metadata=0", "-vn", "-f", "null", "-"])
    s = r.stderr
    rep["loudness"] = {
        "integrated_lufs": float(re.findall(r"I:\s+(-?[\d.]+) LUFS", s)[-1]),
        "lra": float(re.findall(r"LRA:\s+(-?[\d.]+) LU", s)[-1]),
        "true_peak_dbfs": float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", s)[-1]),
        "clipped_samples": sum(int(x) for x in re.findall(r"Number of clipped samples: (\d+)", s)) if "clipped" in s else None,
    }
    # 字幕：停留时长（数字串按 1 个“阅读单位”计）
    subs = []
    for c in cues.get("subtitles", []):
        txt = re.sub(r"[{}\n ，。、：“”！？,.:%+\-]", "", c["text"])
        units = len(re.sub(r"\d+(\.\d+)?", "#", txt))
        need = units * 0.18 + 0.6
        subs.append({"t": c["t"], "units": units, "d": c["d"], "need": round(need, 2), "ok": c["d"] >= need - 0.05,
                     "lines": c["text"].count("\n") + 1})
    rep["subtitles"] = {"count": len(subs), "too_short": [x for x in subs if not x["ok"]],
                        "over_2_lines": [x for x in subs if x["lines"] > 2]}
    # 联系表
    tmp = out / "_frames"
    tmp.mkdir(exist_ok=True)
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", video, "-vf", "fps=1/2,scale=270:480", str(tmp / "f_%03d.jpg")])
    fs = sorted(tmp.glob("f_*.jpg"))
    cols = 10
    rows = (len(fs) + cols - 1) // cols
    sheet = Image.new("RGB", (270 * cols, 500 * rows), "white")
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(fs):
        x, y = (i % cols) * 270, (i // cols) * 500
        sheet.paste(Image.open(f), (x, y + 20))
        d.text((x + 4, y + 4), f"{i * 2 + 1}s", fill="black")  # fps=1/2 取每段中点附近
    sheet.save(out / "qa_contact_sheet.jpg", quality=82)
    # UI 遮挡叠加：取每条字幕中点
    picks = [c["t"] + c["d"] / 2 for c in cues.get("subtitles", [])][::3][:12]
    tiles = []
    for t in picks:
        p = tmp / f"ui_{t:.2f}.jpg"
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", "-vf", "scale=360:640", str(p)])
        im = Image.open(p).convert("RGBA")
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        s_ = 360 / 1080
        for box in [(0, 0, 1080, 170), (0, 1540, 1080, 1920), (930, 800, 1080, 1560)]:
            od.rectangle([b * s_ for b in box], fill=(255, 0, 0, 90))
        tiles.append(Image.alpha_composite(im, ov).convert("RGB"))
    if tiles:
        ui = Image.new("RGB", (360 * 6, 640 * ((len(tiles) + 5) // 6)), "white")
        for i, tl in enumerate(tiles):
            ui.paste(tl, ((i % 6) * 360, (i // 6) * 640))
        ui.save(out / "qa_ui_overlay.jpg", quality=85)
    (out / "qa_tech.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1))
    print(json.dumps({k: rep[k] for k in ("spec", "black", "freeze", "loudness")}, ensure_ascii=False))
    print("subtitles too short:", [(x["t"], x["d"], x["need"]) for x in rep["subtitles"]["too_short"]])


if __name__ == "__main__":
    main(*sys.argv[1:4])
