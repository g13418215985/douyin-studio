#!/usr/bin/env python3
"""音频工程工具箱（云端可运行：仅依赖 ffmpeg + numpy）。

子命令：
  mix      <sound_plan.json> <out.wav> [--report r.json]   按声音设计方案混音 → 响度标准化 → 削波检测
  analyze  <音频或素材ID> [--json out.json]                节拍/BPM/段落能量估计（供 BeatSync 卡点）
  check    <音频文件>                                       完整性 + 响度 + 真峰值 + 削波样本统计
  trim     <素材> <out> --in S --dur D [--fade-in A] [--fade-out B]
  loop     <素材> <out> --dur D [--xfade 2]                循环到指定时长（交叉淡化衔接）
  normalize <in> <out> [--lufs -14] [--tp -1.5]            两遍 loudnorm 标准化
  autosfx  <events.json> <out_layers.json> [--episode E]   把镜头事件映射为音效 cue（避免重复）
  mux      <video.mp4> <mix.wav> <out.mp4>                  把混音替换进成片（视频流直接复制）

素材引用：AUDIO_INDEX.json 中的 id（如 mixkit-music-1167），或文件路径。
"""
import argparse, json, math, os, random, re, subprocess, sys, tempfile
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from library import REPO, load_index, asset_path, probe  # noqa: E402

SR = 48000
DEFAULT_TARGET = {"lufs": -14.0, "true_peak": -1.5}  # 抖音等短视频平台常用；以 STYLE_GUIDE 为准


# ---------- 基础 I/O ----------
def resolve(ref: str) -> str:
    if os.path.exists(ref):
        return ref
    for a in load_index()["assets"]:
        if a["id"] == ref:
            p = asset_path(a)
            if not os.path.exists(p):
                raise FileNotFoundError(f"素材 {ref} 已登记但文件不存在：{p}（云端素材库未挂载？）")
            if a.get("license_status") != "verified":
                raise PermissionError(f"素材 {ref} 授权未核实（{a.get('license_status')}），禁止进入正式生产")
            return p
    cand = os.path.join(REPO, ref)
    if os.path.exists(cand):
        return cand
    raise FileNotFoundError(ref)


def decode(path: str, sr: int = SR) -> np.ndarray:
    """解码为 float32 立体声 (n, 2)。"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(sr), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def write_wav(path: str, x: np.ndarray, sr: int = SR):
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(sr), "-i", "-",
                        "-c:a", "pcm_s24le", path], input=np.ascontiguousarray(x, dtype=np.float32).tobytes())
    if p.returncode:
        raise RuntimeError("写入失败 " + path)


def db(x): return 10 ** (x / 20.0)


# ---------- 处理原语 ----------
def fade_curve(n: int, kind: str = "equal_power") -> np.ndarray:
    t = np.linspace(0, 1, max(n, 1), dtype=np.float32)
    return np.sin(t * np.pi / 2) if kind == "equal_power" else t


def apply_fades(x: np.ndarray, fade_in: float, fade_out: float, sr: int = SR):
    n = len(x)
    a, b = min(int(fade_in * sr), n), min(int(fade_out * sr), n)
    if a > 0: x[:a] *= fade_curve(a)[:, None]
    if b > 0: x[n - b:] *= fade_curve(b)[::-1][:, None]
    return x


def loop_to(x: np.ndarray, n: int, xfade: float = 2.0, sr: int = SR) -> np.ndarray:
    """循环衔接：每次接缝做等功率交叉淡化，避免咔哒声与节奏突变。"""
    if len(x) >= n:
        return x[:n].copy()
    xf = min(int(xfade * sr), len(x) // 3)
    out = x.copy()
    fin, fout = fade_curve(xf)[:, None], fade_curve(xf)[::-1][:, None]
    while len(out) < n:
        tail = out[-xf:] * fout + x[:xf] * fin
        out = np.concatenate([out[:-xf], tail, x[xf:]])
    return out[:n]


def pan(x: np.ndarray, p: float) -> np.ndarray:
    """等功率声像，p ∈ [-1, 1]。"""
    if not p: return x
    ang = (p + 1) * np.pi / 4
    return x * np.array([np.cos(ang) * math.sqrt(2), np.sin(ang) * math.sqrt(2)], dtype=np.float32)


def envelope(total: int, events: list, sr: int = SR) -> np.ndarray:
    """避让/静默包络：events=[{start,end,depth_db,ramp}]，平滑斜坡，多事件取最低。"""
    env = np.ones(total, dtype=np.float32)
    for e in events:
        g = db(e.get("depth_db", -60.0)) if e.get("depth_db") is not None else 0.0
        r = max(int(e.get("ramp", 0.3) * sr), 1)
        s, t = int(e["start"] * sr), int(e["end"] * sr)
        seg = np.ones(total, dtype=np.float32)
        a0, a1 = max(s - r, 0), max(s, 0)
        seg[a0:a1] = 1 - (1 - g) * fade_curve(a1 - a0, "linear")
        seg[max(s, 0):min(t, total)] = g
        b0, b1 = min(t, total), min(t + r, total)
        seg[b0:b1] = g + (1 - g) * fade_curve(b1 - b0, "linear")
        env = np.minimum(env, seg)
    return env


# ---------- 测量 ----------
def measure(path: str) -> dict:
    info = probe(path)
    x = decode(path)
    peak = float(np.max(np.abs(x))) if len(x) else 0.0
    clipped = int(np.sum(np.abs(x) >= 0.999))
    info.update({"sample_peak_dbfs": round(20 * math.log10(peak), 2) if peak > 0 else None,
                 "clipped_samples": clipped,
                 "silence_ratio": round(float(np.mean(np.max(np.abs(x), axis=1) < db(-60))), 3) if len(x) else 1.0})
    return info


def loudnorm(src: str, dst: str, lufs: float, tp: float, lra: float = 11.0) -> dict:
    p1 = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-af",
                         f"loudnorm=I={lufs}:TP={tp}:LRA={lra}:print_format=json", "-f", "null", "-"],
                        capture_output=True, text=True).stderr
    m = json.loads(p1[p1.rfind("{"):p1.rfind("}") + 1])
    af = (f"loudnorm=I={lufs}:TP={tp}:LRA={lra}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af + f",aresample={SR}", "-c:a", "pcm_s24le", dst],
                   check=True)
    return m


# ---------- 混音 ----------
BUS_ORDER = ["bgm", "ambience", "sfx"]


def mix(plan: dict, out: str) -> dict:
    dur = float(plan["duration"])
    total = int(dur * SR)
    buses = {b: np.zeros((total, 2), dtype=np.float32) for b in BUS_ORDER}
    cache, used, warnings = {}, [], []
    for i, L in enumerate(plan["layers"]):
        bus = L.get("type", "sfx")
        if bus not in buses:
            raise ValueError(f"第 {i} 层类型未知：{bus}")
        path = resolve(L["asset"])
        if path not in cache:
            cache[path] = decode(path)
        src = cache[path]
        s_in = int(L.get("src_in", 0) * SR)
        want = int(L["duration"] * SR) if L.get("duration") else len(src) - s_in
        if L.get("loop"):
            seg = loop_to(src[s_in:], want, L.get("loop_xfade", 2.0))
        else:
            seg = src[s_in:s_in + want].copy()
            if len(seg) < want and L.get("duration"):
                warnings.append(f"{L['asset']} 素材长度不足，需要 {want / SR:.1f}s，实际 {len(seg) / SR:.1f}s；未循环")
        seg = apply_fades(seg, L.get("fade_in", 0.0 if bus == "sfx" else 1.0), L.get("fade_out", 0.02 if bus == "sfx" else 1.5))
        seg = pan(seg * db(L.get("gain_db", 0.0)), L.get("pan", 0.0))
        start = int(L["start"] * SR)
        a, b = max(start, 0), min(start + len(seg), total)
        if b > a:
            buses[bus][a:b] += seg[a - start:b - start]
        used.append({"asset": L["asset"], "type": bus, "start": L["start"], "duration": round(len(seg) / SR, 3),
                     "src_in": L.get("src_in", 0)})
    # 避让与静默（作用于指定总线；默认只压 BGM）
    for key in ("duck", "silence"):
        for e in plan.get(key, []):
            e = dict(e)
            if key == "silence": e["depth_db"] = e.get("depth_db", -80.0)
            for bus in e.get("targets", ["bgm"]):
                buses[bus] *= envelope(total, [e])[:, None]
    master = sum(buses[b] for b in BUS_ORDER)
    master = apply_fades(master, plan.get("master_fade_in", 0.0), plan.get("master_fade_out", 0.5))
    with tempfile.TemporaryDirectory() as td:
        raw = os.path.join(td, "raw.wav")
        # 预留余量避免中间文件削波（float→24bit 前）
        pk = float(np.max(np.abs(master))) if total else 0
        pre_gain = 1.0 if pk < 0.89 else 0.89 / pk
        write_wav(raw, master * pre_gain)
        tgt = {**DEFAULT_TARGET, **plan.get("target", {})}
        ln = loudnorm(raw, out, tgt["lufs"], tgt["true_peak"])
    m = measure(out)
    qa = {
        "target": tgt, "measured": m, "pre_gain_db": round(20 * math.log10(pre_gain), 2), "layers": used,
        "warnings": warnings,
        "pass": {
            "loudness": m["lufs"] is not None and abs(m["lufs"] - tgt["lufs"]) <= 1.0,
            "true_peak": m["true_peak"] is not None and m["true_peak"] <= tgt["true_peak"] + 0.3,
            "no_clipping": m["clipped_samples"] == 0,
            "integrity": m["integrity"] == "ok",
            "duration": abs(m["duration"] - dur) < 0.05,
        },
    }
    qa["pass"]["all"] = all(qa["pass"].values())
    return qa


# ---------- 节拍 / 段落分析 ----------
def analyze(path: str) -> dict:
    sr = 22050
    x = decode(path, sr).mean(axis=1)
    hop, win = 512, 2048
    n = 1 + (len(x) - win) // hop
    if n < 8:
        return {"error": "音频太短"}
    idx = np.arange(win)[None, :] + hop * np.arange(n)[:, None]
    frames = x[idx] * np.hanning(win).astype(np.float32)
    mag = np.log1p(np.abs(np.fft.rfft(frames, axis=1)) * 10)
    flux = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    flux = np.concatenate([[0], flux])
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)
    fps = sr / hop
    # 节奏：60–180 BPM 自相关峰
    ac = np.correlate(flux, flux, mode="full")[n - 1:]
    lags = np.arange(len(ac))
    lo, hi = int(fps * 60 / 180), int(fps * 60 / 60)
    w = np.exp(-0.5 * (np.log2((60 * fps / np.maximum(lags[lo:hi], 1)) / 110) / 0.9) ** 2)  # 偏好 ~110BPM 的弱先验
    lag = lo + int(np.argmax(ac[lo:hi] * w))
    bpm = 60 * fps / lag
    # 相位：使节拍点上的 onset 和最大
    best = max(range(lag), key=lambda p: flux[p::lag].sum())
    beats = np.arange(best, n, lag) / fps
    # 强拍：以 4 拍为一小节，选能量最大的相位
    rms = np.sqrt((frames ** 2).mean(axis=1))
    bi = (beats * fps).astype(int).clip(0, n - 1)
    ph = max(range(4), key=lambda p: rms[bi[p::4]].sum()) if len(bi) >= 4 else 0
    downbeats = beats[ph::4]
    # 段落：用 4 秒窗 RMS 的变化找能量转折（情绪节点候选）
    sec = max(int(4 * fps), 1)
    blocks = [float(rms[i:i + sec].mean()) for i in range(0, n, sec)]
    bdb = 20 * np.log10(np.maximum(blocks, 1e-6))
    changes = [{"t": round(i * sec / fps, 2), "delta_db": round(float(bdb[i] - bdb[i - 1]), 1)}
               for i in range(1, len(bdb)) if abs(bdb[i] - bdb[i - 1]) >= 3.0]
    peak_block = int(np.argmax(bdb))
    return {
        "file": os.path.basename(path), "duration": round(len(x) / sr, 2), "bpm_estimate": round(bpm, 1),
        "beat_confidence": round(float(ac[lag] / (ac[0] + 1e-9)), 3),
        "beats": [round(float(b), 3) for b in beats], "downbeats": [round(float(b), 3) for b in downbeats],
        "energy_curve_db_4s": [round(float(v), 1) for v in bdb], "energy_changes": changes,
        "climax_window": [round(peak_block * sec / fps, 2), round((peak_block + 1) * sec / fps, 2)],
        "note": "自动估计（谱通量+自相关），用于卡点建议；节奏不规则或无鼓的曲目置信度低，需人工复核",
    }


# ---------- 自动音效时间轴 ----------
EVENT_MAP = {  # 镜头事件 → 音效分类（可在 AUDIO_STYLE_GUIDE 中调整）
    "transition": "transition_light", "hard_cut_impact": "emphasis_hit", "key_number": "emphasis_hit",
    "counter": "data_change", "chart_grow": "data_change", "map_pin": "map_chain", "chain_link": "map_chain",
    "ui_click": "map_chain", "device_on": "tech_startup", "news_switch": "news_transition",
    "document": "paper_docs", "robot": "industrial_robot", "factory": "factory_machine",
}
EVENT_GAIN = {"transition_light": -14, "emphasis_hit": -10, "data_change": -16, "map_chain": -18,
              "tech_startup": -14, "news_transition": -12, "paper_docs": -16, "industrial_robot": -14,
              "factory_machine": -16}


def autosfx(events: list, seed: int = 0, recent: set = frozenset()) -> list:
    """events=[{t, event, gain_db?, pan?}] → sfx layers；同类事件轮换素材，避开近期作品用过的素材。"""
    rng = random.Random(seed)
    assets = [a for a in load_index()["assets"] if a["kind"] == "sfx" and a.get("license_status") == "verified"]
    pools = {}
    for a in assets:
        pools.setdefault(a["category"], []).append(a)
    for k in pools:
        pools[k].sort(key=lambda a: (a["id"] in recent, rng.random()))
    cursor, layers, last_t = {}, [], -9.0
    for e in sorted(events, key=lambda e: e["t"]):
        cat = EVENT_MAP.get(e["event"], e["event"])
        pool = pools.get(cat)
        if not pool:
            layers.append({"type": "sfx", "asset": None, "start": e["t"], "warning": f"无可用 {cat} 音效"}); continue
        if e["t"] - last_t < 0.25 and not e.get("force"):
            continue  # 防止音效堆叠
        a = pool[cursor.get(cat, 0) % len(pool)]; cursor[cat] = cursor.get(cat, 0) + 1
        lead = 0.15 if cat == "transition_light" else 0.0  # 转场 whoosh 略提前
        layers.append({"type": "sfx", "asset": a["id"], "start": round(max(e["t"] - lead, 0), 3),
                       "gain_db": e.get("gain_db", EVENT_GAIN.get(cat, -14)), "pan": e.get("pan", 0.0),
                       "fade_out": 0.05, "event": e["event"]})
        last_t = e["t"]
    return layers


# ---------- CLI ----------
def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("mix"); p.add_argument("plan"); p.add_argument("out"); p.add_argument("--report")
    p = sp.add_parser("analyze"); p.add_argument("ref"); p.add_argument("--json")
    p = sp.add_parser("check"); p.add_argument("ref")
    p = sp.add_parser("trim"); p.add_argument("ref"); p.add_argument("out"); p.add_argument("--in", dest="t_in", type=float, default=0)
    p.add_argument("--dur", type=float, required=True); p.add_argument("--fade-in", type=float, default=0.5); p.add_argument("--fade-out", type=float, default=1.5)
    p = sp.add_parser("loop"); p.add_argument("ref"); p.add_argument("out"); p.add_argument("--dur", type=float, required=True); p.add_argument("--xfade", type=float, default=2.0)
    p = sp.add_parser("normalize"); p.add_argument("src"); p.add_argument("out"); p.add_argument("--lufs", type=float, default=-14); p.add_argument("--tp", type=float, default=-1.5)
    p = sp.add_parser("autosfx"); p.add_argument("events"); p.add_argument("out"); p.add_argument("--episode", default="")
    p = sp.add_parser("mux"); p.add_argument("video"); p.add_argument("mix"); p.add_argument("out")
    a = ap.parse_args()
    if a.cmd == "mix":
        plan = json.load(open(a.plan, encoding="utf-8"))
        qa = mix(plan, a.out)
        if a.report: json.dump(qa, open(a.report, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(json.dumps({"measured": qa["measured"], "pass": qa["pass"], "warnings": qa["warnings"]}, ensure_ascii=False, indent=1))
        sys.exit(0 if qa["pass"]["all"] else 2)
    elif a.cmd == "analyze":
        r = analyze(resolve(a.ref))
        if a.json: json.dump(r, open(a.json, "w"), indent=1)
        print(json.dumps({k: v for k, v in r.items() if k not in ("beats", "energy_curve_db_4s")} | {"beats_n": len(r.get("beats", []))}, ensure_ascii=False, indent=1))
    elif a.cmd == "check":
        print(json.dumps(measure(resolve(a.ref)), ensure_ascii=False, indent=1))
    elif a.cmd == "trim":
        x = decode(resolve(a.ref))[int(a.t_in * SR):int((a.t_in + a.dur) * SR)]
        write_wav(a.out, apply_fades(x, a.fade_in, a.fade_out))
    elif a.cmd == "loop":
        write_wav(a.out, loop_to(decode(resolve(a.ref)), int(a.dur * SR), a.xfade))
    elif a.cmd == "normalize":
        loudnorm(a.src, a.out, a.lufs, a.tp); print(json.dumps(measure(a.out), ensure_ascii=False))
    elif a.cmd == "autosfx":
        from history import recent_assets
        ev = json.load(open(a.events, encoding="utf-8"))
        layers = autosfx(ev, seed=hash(a.episode) & 0xffff, recent=recent_assets(exclude_episode=a.episode))
        json.dump(layers, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{len(layers)} 个音效 cue → {a.out}")
    elif a.cmd == "mux":
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-i", a.mix, "-map", "0:v:0", "-map", "1:a:0",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", a.out], check=True)
        print(a.out)


if __name__ == "__main__":
    main()
