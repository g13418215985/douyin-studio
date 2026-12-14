"""
sfxlib — 程序化音效库（全部由代码合成，无第三方版权问题）

分类（与 STYLE_GUIDE 的音效分类一致）：
  环境音 ambience : room_tone, kitchen_ambience, micro_ambience, factory_hum, birds_dawn, wind_soft
  动作音 action   : dough_breath, bubble_pop, bubble_cluster, drip, pen_scratch, paper_slide,
                    stamp, wood_tick, steam_hiss, ship_horn, glass_tick
  转场音 transition: whoosh, riser, sub_boom, reverse_swell, tape_stop_hit

每个函数返回 float32 单声道 numpy 数组（48kHz），由 mixer 负责声像、混响和电平。
所有随机数使用固定种子，保证每次渲染结果一致（可复现）。
"""
from __future__ import annotations

import numpy as np
from scipy import signal

SR = 48000


def _rng(seed):
    return np.random.default_rng(seed)


def _t(dur):
    return np.arange(int(dur * SR)) / SR


def _env(n, a=0.01, r=0.1, shape=2.0):
    """attack / release 包络（秒），n=样本数"""
    e = np.ones(n, np.float32)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    na, nr = min(na, n), min(nr, n)
    e[:na] = np.linspace(0, 1, na) ** shape
    e[n - nr:] *= np.linspace(1, 0, nr) ** shape
    return e


def _bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def _lp(x, f, order=2):
    sos = signal.butter(order, f, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def _hp(x, f, order=2):
    sos = signal.butter(order, f, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def _norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return (x / m * peak).astype(np.float32)


def pink(n, seed=0):
    w = _rng(seed).standard_normal(n).astype(np.float32)
    b, a = [0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400]
    return signal.lfilter(b, a, w).astype(np.float32)


# ───────────── 环境音 ─────────────
def room_tone(dur, seed=1):
    x = _lp(pink(int(dur * SR), seed), 900)
    return _norm(x, 0.5) * _env(len(x), 0.8, 0.8, 1)


def kitchen_ambience(dur, seed=2, tick_rate=1.0):
    """安静厨房：房间底噪 + 远处钟表滴答"""
    x = room_tone(dur, seed) * 0.6
    tick = wood_tick(pitch=2600, decay=0.02) * 0.18
    for k in range(int(dur * tick_rate)):
        i = int((k / tick_rate + 0.3) * SR)
        if i + len(tick) < len(x):
            x[i:i + len(tick)] += tick * (0.8 if k % 2 else 1.0)
    return x


def micro_ambience(dur, seed=3):
    """微观世界：像在水里——低通噪声 + 缓慢起伏 + 远处的细小气泡"""
    n = int(dur * SR)
    t = _t(dur)
    x = _lp(pink(n, seed), 380, 4) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * t))
    x = _norm(x, 0.5)
    rng = _rng(seed + 10)
    for _ in range(int(dur * 2.5)):
        b = bubble_pop(pitch=rng.uniform(500, 1400), dur=0.05) * rng.uniform(0.04, 0.12)
        i = rng.integers(0, max(1, n - len(b)))
        x[i:i + len(b)] += b
    return x * _env(n, 0.6, 0.6, 1)


def factory_hum(dur, seed=4):
    """发酵车间：低频电机嗡鸣 + 通风噪声 + 隐约的周期性机械声"""
    n = int(dur * SR)
    t = _t(dur)
    hum = sum(np.sin(2 * np.pi * 50 * k * t) / k ** 1.3 for k in range(1, 7)).astype(np.float32)
    hum *= 1 + 0.1 * np.sin(2 * np.pi * 0.3 * t)
    air = _bp(pink(n, seed), 200, 2500) * 0.6
    x = _norm(hum, 0.35) + _norm(air, 0.3)
    clank = stamp(freq=140) * 0.15
    for k in range(int(dur / 1.43)):
        i = int(k * 1.43 * SR)
        if i + len(clank) < n:
            x[i:i + len(clank)] += clank
    return x * _env(n, 0.8, 0.8, 1)


def birds_dawn(dur, seed=5, density=0.9):
    """清晨远处鸟鸣（FM 合成的短促啁啾）+ 轻风"""
    n = int(dur * SR)
    x = _lp(pink(n, seed), 1200) * 0.15
    rng = _rng(seed)
    t_ = 0.4
    while t_ < dur - 0.5:
        k = rng.integers(2, 5)
        f0 = rng.uniform(2800, 4600)
        for j in range(k):
            d = rng.uniform(0.05, 0.11)
            tt = _t(d)
            f = f0 * (1 + 0.25 * np.sin(np.pi * tt / d)) + rng.uniform(-200, 200)
            ph = 2 * np.pi * np.cumsum(f) / SR
            c = np.sin(ph) * np.sin(np.pi * tt / d) ** 2
            i = int((t_ + j * rng.uniform(0.09, 0.15)) * SR)
            if i + len(c) < n:
                x[i:i + len(c)] += c.astype(np.float32) * 0.22
        t_ += rng.uniform(0.8, 2.2) / density
    return x * _env(n, 1.0, 1.0, 1)


def wind_soft(dur, seed=6):
    n = int(dur * SR)
    t = _t(dur)
    x = _bp(pink(n, seed), 250, 1400) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 1))
    return _norm(x, 0.5) * _env(n, 1, 1, 1)


# ───────────── 动作音 ─────────────
def dough_breath(dur=2.4, seed=7):
    """面团“呼吸”：柔软的低频气流 + 极轻的黏性摩擦"""
    n = int(dur * SR)
    t = _t(dur)
    e = np.sin(np.pi * t / dur) ** 1.5
    x = _lp(pink(n, seed), 500, 4) * e
    sticky = _bp(_rng(seed).standard_normal(n).astype(np.float32), 1500, 4000) * (e ** 3) * 0.06
    return _norm(x + sticky, 0.7)


def bubble_pop(pitch=900, dur=0.06):
    t = _t(dur)
    f = pitch * (1 + 2.5 * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 55)
    return _norm(x.astype(np.float32), 0.8) * _env(len(t), 0.002, 0.01)


def bubble_cluster(dur=1.2, count=8, seed=8, lo=500, hi=1600):
    n = int(dur * SR)
    x = np.zeros(n, np.float32)
    rng = _rng(seed)
    for _ in range(count):
        b = bubble_pop(rng.uniform(lo, hi), rng.uniform(0.04, 0.08)) * rng.uniform(0.3, 1)
        i = rng.integers(0, n - len(b))
        x[i:i + len(b)] += b
    return _norm(x, 0.8)


def drip(pitch=420):
    """糖蜜滴落：浓稠液体的“咕噜”下滑音"""
    d = 0.22
    t = _t(d)
    f = pitch * (1.8 - 1.2 * (t / d) ** 0.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 16)
    return _norm(_lp(x.astype(np.float32), 2500), 0.8) * _env(len(t), 0.004, 0.04)


def pen_scratch(dur=1.5, seed=9):
    """钢笔/铅笔在纸上画线"""
    n = int(dur * SR)
    rng = _rng(seed)
    x = _bp(rng.standard_normal(n).astype(np.float32), 2500, 7500)
    t = _t(dur)
    mod = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * t + rng.uniform(0, 3))) ** 0.5
    grain = (rng.random(n) < 0.002).astype(np.float32) * 2
    return _norm(x * mod + _hp(grain, 2000), 0.5) * _env(n, 0.05, 0.15, 1)


def paper_slide(dur=0.6, seed=10):
    n = int(dur * SR)
    x = _bp(_rng(seed).standard_normal(n).astype(np.float32), 800, 6000)
    t = _t(dur)
    return _norm(x * np.sin(np.pi * t / dur) ** 2, 0.6)


def stamp(freq=70):
    """厚重落章 / 年份落定"""
    d = 0.45
    t = _t(d)
    body = np.sin(2 * np.pi * freq * t * (1 - 0.3 * t)) * np.exp(-t * 11)
    click = _hp(_rng(11).standard_normal(len(t)).astype(np.float32), 1500) * np.exp(-t * 90) * 0.4
    return _norm((body + click).astype(np.float32), 0.9)


def wood_tick(pitch=1200, decay=0.04):
    d = 0.12
    t = _t(d)
    x = (np.sin(2 * np.pi * pitch * t) + 0.4 * np.sin(2 * np.pi * pitch * 2.7 * t)) * np.exp(-t / decay)
    return _norm(x.astype(np.float32), 0.8)


def glass_tick(pitch=3200):
    d = 0.5
    t = _t(d)
    x = sum(np.sin(2 * np.pi * pitch * r * t) * np.exp(-t * (8 + 6 * i)) / (i + 1)
            for i, r in enumerate([1, 2.32, 4.25]))
    return _norm(x.astype(np.float32), 0.7)


def steam_hiss(dur=3.0, seed=12):
    n = int(dur * SR)
    t = _t(dur)
    x = _hp(_rng(seed).standard_normal(n).astype(np.float32), 3500) * (np.sin(np.pi * t / dur) ** 1.2)
    return _norm(x, 0.5)


def ship_horn(dur=2.4):
    t = _t(dur)
    x = np.zeros_like(t)
    for f in (92, 115.5):
        x += signal.sawtooth(2 * np.pi * f * t)
    x = _lp(x.astype(np.float32), 700, 4)
    return _norm(x, 0.8) * _env(len(t), 0.25, 0.7, 1.5)


# ───────────── 转场音 ─────────────
def whoosh(dur=0.9, lo=300, hi=3000, seed=13, reverse=False):
    """带通噪声中心频率滑动的“嗖”"""
    n = int(dur * SR)
    noise = _rng(seed).standard_normal(n).astype(np.float32)
    out = np.zeros(n, np.float32)
    hop = 1024
    for i in range(0, n, hop):
        f = i / n
        c = lo * (hi / lo) ** f if not reverse else hi * (lo / hi) ** f
        seg = noise[max(0, i - 2048): i + hop]
        y = _bp(seg, max(40, c * 0.7), min(SR / 2 - 100, c * 1.4))
        out[i:i + hop] = y[-min(hop, n - i):]
    t = _t(dur)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return _norm(out * e, 0.8)


def riser(dur=2.0, seed=14):
    t = _t(dur)
    f = 180 * (8 ** (t / dur))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3
    noise = whoosh(dur, 400, 6000, seed)
    e = (t / dur) ** 2
    return _norm((tone * e + noise * e).astype(np.float32), 0.8)


def sub_boom(dur=2.2):
    t = _t(dur)
    f = 60 * np.exp(-t * 1.2) + 32
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.0)
    click = _lp(_rng(15).standard_normal(len(t)).astype(np.float32), 1200) * np.exp(-t * 40) * 0.5
    return _norm((x + click).astype(np.float32), 0.95)


def reverse_swell(dur=1.4, seed=16):
    x = whoosh(dur, 600, 2400, seed)[::-1].copy()
    t = _t(dur)
    return _norm(x * (t / dur) ** 2.5, 0.8)


def tape_stop_hit():
    """音乐骤停时的“落差”：低频下坠 + 短促闷响"""
    d = 0.7
    t = _t(d)
    f = 220 * np.exp(-t * 5) + 40
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)
    return _norm(_lp(x.astype(np.float32), 900), 0.9)


LIBRARY = {
    "room_tone": room_tone, "kitchen_ambience": kitchen_ambience, "micro_ambience": micro_ambience,
    "factory_hum": factory_hum, "birds_dawn": birds_dawn, "wind_soft": wind_soft,
    "dough_breath": dough_breath, "bubble_pop": bubble_pop, "bubble_cluster": bubble_cluster, "drip": drip,
    "pen_scratch": pen_scratch, "paper_slide": paper_slide, "stamp": stamp, "wood_tick": wood_tick,
    "glass_tick": glass_tick, "steam_hiss": steam_hiss, "ship_horn": ship_horn,
    "whoosh": whoosh, "riser": riser, "sub_boom": sub_boom, "reverse_swell": reverse_swell,
    "tape_stop_hit": tape_stop_hit,
}
