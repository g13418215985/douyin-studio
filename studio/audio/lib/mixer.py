"""
mixer — 自动音效时间轴 + 音乐自动化 + 母带处理

输入：cues.json 中的
  "sfx":   [{ "t": 秒, "name": sfxlib 名, "gain": dB, "pan": -1..1, "args": {...}, "verb": 0..1 }]
  "musicAutomation": [{ "t": 秒, "db": 增益 }]   —— 线性插值；用于避让、骤停、静默
  "musicStems": { "stem名": dB }                  —— 分轨电平
输出：48k 立体声 wav，响度归一到 -14 LUFS，真峰值 ≤ -1.5 dBTP（由 ffmpeg loudnorm 两遍完成）
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wavfile
from scipy import signal

import sfxlib

SR = sfxlib.SR


def db(x):
    return 10 ** (x / 20)


def load_wav(p: Path) -> np.ndarray:
    sr, x = wavfile.read(str(p))
    assert sr == SR, (p, sr)
    x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    return x


def pan_stereo(mono: np.ndarray, pan: float) -> np.ndarray:
    a = (pan + 1) * np.pi / 4  # 等功率声像
    return np.stack([mono * np.cos(a), mono * np.sin(a)], 1)


def make_ir(dur=1.6, seed=99):
    """合成混响脉冲响应（指数衰减的去相关噪声，左右独立）"""
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * 4.2)
    ir = rng.standard_normal((n, 2)).astype(np.float32) * env[:, None]
    sos = signal.butter(1, 5000, "low", fs=SR, output="sos")
    ir = signal.sosfilt(sos, ir, axis=0)
    ir[:int(0.012 * SR)] = 0  # 预延迟
    return (ir / np.sqrt((ir ** 2).sum(0))).astype(np.float32)


def automation(points, n):
    if not points:
        return np.ones(n, np.float32)
    ts = np.array([p["t"] for p in points]) * SR
    gs = np.array([db(p["db"]) for p in points])
    return np.interp(np.arange(n), ts, gs).astype(np.float32)


def mix(cues_path: Path, music_dir: Path, out_wav: Path, verbose=True):
    cues = json.loads(Path(cues_path).read_text())
    n = int(cues["duration"] * SR)
    music = np.zeros((n, 2), np.float32)
    for stem, g in cues.get("musicStems", {}).items():
        x = load_wav(music_dir / f"stem_{stem}.wav")[:n]
        music[:len(x)] += x * db(g)
    music *= automation(cues.get("musicAutomation", []), n)[:, None]

    dry = np.zeros((n, 2), np.float32)
    wet_send = np.zeros((n, 2), np.float32)
    for ev in cues.get("sfx", []):
        fn = sfxlib.LIBRARY[ev["name"]]
        mono = fn(**ev.get("args", {}))
        st = pan_stereo(mono, ev.get("pan", 0.0)) * db(ev.get("gain", -12))
        i = int(ev["t"] * SR)
        if i >= n:
            continue
        st = st[: n - i]
        dry[i:i + len(st)] += st
        wet_send[i:i + len(st)] += st * ev.get("verb", 0.2)
    ir = make_ir()
    wet = np.stack([signal.fftconvolve(wet_send[:, c], ir[:, c])[:n] for c in range(2)], 1)
    sfx = dry + wet * 0.6

    master = music + sfx
    # 轻柔的总线压缩（RMS 跟随，避免突兀变化）
    env = np.sqrt(signal.sosfilt(signal.butter(1, 8, fs=SR, output="sos"), (master ** 2).mean(1)) + 1e-12)
    thr = db(-22)
    gain = np.where(env > thr, (thr / env) ** (1 - 1 / 2.0), 1.0).astype(np.float32)
    master *= gain[:, None]
    # 首尾淡入淡出
    fade = int(0.03 * SR)
    master[:fade] *= np.linspace(0, 1, fade)[:, None]
    tail = int(1.5 * SR)
    master[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 2

    pre = out_wav.with_name(out_wav.stem + "_pre.wav")
    wavfile.write(str(pre), SR, np.clip(master, -1, 1).astype(np.float32))
    # 响度标准化：先测量积分响度，再做“纯增益”到目标（保留情绪动态，不用 loudnorm 动态模式压扁起伏），
    # 最后用 4 倍过采样限幅器把真峰值控制在 -2 dBFS（为 AAC 编码过冲留余量）
    target = cues.get("loudnessTarget", -15.0)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-y", "-i", str(pre), "-af",
                        "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    js = r.stderr[r.stderr.rfind("{"): r.stderr.rfind("}") + 1]
    m = json.loads(js)
    gain_db = target - float(m["input_i"])
    af = (f"volume={gain_db:.2f}dB,aresample=192000,"
          "alimiter=limit=0.79:attack=2:release=80:level=disabled,aresample=48000")
    subprocess.run(["ffmpeg", "-hide_banner", "-y", "-i", str(pre), "-af", af, "-ar", str(SR),
                    "-c:a", "pcm_s16le", str(out_wav)], check=True, capture_output=True)
    if verbose:
        print("measured:", {k: m[k] for k in ("input_i", "input_tp", "input_lra")}, "gain dB:", round(gain_db, 2))
    return out_wav
