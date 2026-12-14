#!/usr/bin/env python3
"""音频系统功能测试（真实素材 + 真实 FFmpeg 处理）。用法：python3 -I tests/test_audio.py [outdir]
输出每项 PASS/FAIL 与测量值；任何一项失败退出码为 1。"""
import json, math, os, subprocess, sys
import numpy as np
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.join(REPO, "scripts", "audio"))
import audiokit as ak  # noqa: E402
from library import load_index, asset_path, probe, audio_hash  # noqa: E402
import history  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/audio_test"
os.makedirs(OUT, exist_ok=True)
results = []


def check(name, ok, **info):
    results.append({"test": name, "pass": bool(ok), **info})
    print(("PASS " if ok else "FAIL ") + name, json.dumps(info, ensure_ascii=False)[:300])


# 1 素材库完整性：每个登记素材文件存在、哈希一致、可完整解码、授权已核实
import hashlib
idx = load_index()["assets"]
bad = []
for a in idx:
    p = asset_path(a)
    if not os.path.exists(p): bad.append((a["id"], "missing")); continue
    if audio_hash(p) != a["audio_sha256"]: bad.append((a["id"], "audio-hash"))
    if a.get("integrity") != "ok": bad.append((a["id"], a.get("integrity")))
    if a.get("license_status") != "verified": bad.append((a["id"], "license"))
check("library_integrity", not bad, assets=len(idx), bgm=sum(a["kind"] == "bgm" for a in idx),
      sfx=sum(a["kind"] == "sfx" for a in idx), problems=bad[:10])

# 2 裁剪 + 淡入淡出：起点/终点接近静音，时长准确
trim = os.path.join(OUT, "trim.wav")
x = ak.decode(ak.resolve("mixkit-music-79"))[int(10 * ak.SR):int(22 * ak.SR)]
ak.write_wav(trim, ak.apply_fades(x.copy(), 1.0, 2.0))
y = ak.decode(trim)
check("trim_fade", abs(len(y) / ak.SR - 12) < 0.01 and np.abs(y[:48]).max() < 1e-3 and np.abs(y[-48:]).max() < 1e-2,
      duration=round(len(y) / ak.SR, 3), head_peak=float(np.abs(y[:48]).max()), tail_peak=float(np.abs(y[-48:]).max()))

# 3 循环衔接：把 7 秒环境音循环到 30 秒，接缝处无突变（相邻样本差不超过素材本身的最大差值×1.5）
src = ak.decode(ak.resolve("mixkit-sfx-3178"))
lp = ak.loop_to(src, 30 * ak.SR, 1.0)
ak.write_wav(os.path.join(OUT, "loop.wav"), lp)
d_src = np.abs(np.diff(src, axis=0)).max()
d_loop = np.abs(np.diff(lp, axis=0)).max()
check("loop_seamless", len(lp) == 30 * ak.SR and d_loop <= d_src * 1.5, src_len=round(len(src) / ak.SR, 2),
      max_step_src=round(float(d_src), 4), max_step_loop=round(float(d_loop), 4))

# 4 削波检测：人为制造削波，确认能检出
clip = os.path.join(OUT, "clipped.wav")
t = np.arange(ak.SR) / ak.SR
s = np.clip(1.6 * np.sin(2 * np.pi * 220 * t), -1, 1).astype(np.float32)
ak.write_wav(clip, np.stack([s, s], 1))
m = ak.measure(clip)
check("clip_detection", m["clipped_samples"] > 1000 and m["true_peak"] is not None and m["true_peak"] >= -0.1,
      clipped_samples=m["clipped_samples"], true_peak=m["true_peak"])

# 5 节拍分析
an = ak.analyze(ak.resolve("mixkit-music-1167"))
json.dump(an, open(os.path.join(OUT, "beatgrid_1167.json"), "w"), indent=1)
check("beat_analysis", 60 <= an["bpm_estimate"] <= 180 and len(an["beats"]) > 50, bpm=an["bpm_estimate"],
      confidence=an["beat_confidence"], beats=len(an["beats"]), climax=an["climax_window"])

# 6 自动音效时间轴：同类事件轮换素材、不堆叠
events = [{"t": 3.0, "event": "transition"}, {"t": 5.0, "event": "counter"}, {"t": 8.0, "event": "hard_cut_impact"},
          {"t": 8.1, "event": "transition"}, {"t": 12.0, "event": "map_pin"}, {"t": 15.0, "event": "device_on"},
          {"t": 17.0, "event": "transition"}]
sfx = ak.autosfx(events, seed=1)
trans = [L["asset"] for L in sfx if L.get("event") == "transition"]
check("auto_sfx_timeline", len(sfx) == 6 and len(set(trans)) == len(trans) and all(L["asset"] for L in sfx),
      cues=[(L["start"], L["event"], L["asset"]) for L in sfx])

# 7 完整混音：BGM + 两层环境音 + 音效 + 避让 + 静默 → 响度标准化 → 削波/真峰值/完整性
plan = {"duration": 20.0, "target": {"lufs": -14, "true_peak": -1.5},
        "layers": [
            {"type": "bgm", "asset": "mixkit-music-79", "start": 0, "duration": 20, "src_in": 0, "gain_db": -3,
             "fade_in": 1.5, "fade_out": 2.5, "role": "测试：叙事主线"},
            {"type": "ambience", "asset": "mixkit-sfx-3178", "start": 0, "duration": 9, "loop": True, "loop_xfade": 1.0,
             "gain_db": -14, "fade_in": 1.0, "fade_out": 1.5, "role": "测试：工厂环境"},
            {"type": "ambience", "asset": "mixkit-sfx-2930", "start": 10, "duration": 10, "src_in": 5, "gain_db": -16,
             "fade_in": 1.5, "fade_out": 2.0, "role": "测试：城市环境"}] + sfx,
        "duck": [{"start": 7.4, "end": 10.0, "depth_db": -9, "ramp": 0.4, "targets": ["bgm"]}],
        "silence": [{"start": 7.9, "end": 8.5, "ramp": 0.15, "targets": ["bgm", "ambience"]}],
        "master_fade_out": 0.8}
json.dump(plan, open(os.path.join(OUT, "sound_plan.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
mixf = os.path.join(OUT, "mix.wav")
qa = ak.mix(plan, mixf)
json.dump(qa, open(os.path.join(OUT, "mix_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
check("mix_master", qa["pass"]["all"], **{k: qa["measured"][k] for k in ("lufs", "true_peak", "clipped_samples", "duration", "integrity")})

# 8 静默与避让是否真实生效：测量静默窗口内 BGM+环境音被压低（只剩音效）
plan_nosfx = {**plan, "layers": [L for L in plan["layers"] if L["type"] != "sfx"]}
nosfx = os.path.join(OUT, "mix_nosfx.wav"); ak.mix(plan_nosfx, nosfx)
y = ak.decode(nosfx)
def rms_db(a, b): seg = y[int(a * ak.SR):int(b * ak.SR)]; return 20 * math.log10(np.sqrt((seg ** 2).mean()) + 1e-9)
before, inside = rms_db(6.0, 7.0), rms_db(8.2, 8.45)
duck_lvl = rms_db(9.0, 9.8)
check("duck_and_silence", inside < before - 30 and duck_lvl < before - 3, rms_before_db=round(before, 1), rms_silence_window_db=round(inside, 1), rms_duck_window_db=round(duck_lvl, 1), note="不含音效的同一方案，测静默/避让窗口电平")

# 9 使用历史记录与“避免重复”推荐
hist_backup = open(history.HISTORY_CSV, encoding="utf-8-sig").read() if os.path.exists(history.HISTORY_CSV) else None
history.record("TEST-EP", os.path.join(OUT, "sound_plan.json"), notes="功能测试，测完即删除")
sug = history.suggest("cinematic_storytelling", 4, episode="NEXT")
ok = sug and sug[-1]["id"] == "mixkit-music-79" and sug[-1]["recently_used"]
if hist_backup is not None: open(history.HISTORY_CSV, "w", encoding="utf-8-sig").write(hist_backup)
check("history_avoid_repeat", ok, suggestion_order=[s["id"] for s in sug])

json.dump(results, open(os.path.join(OUT, "test_results.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"\n{sum(r['pass'] for r in results)}/{len(results)} 通过")
sys.exit(0 if all(r["pass"] for r in results) else 1)
