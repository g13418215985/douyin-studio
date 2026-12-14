"""
EP001 安琪酵母 —— 原创配乐《发起来》
84 BPM, 4/4, D 大调；42 小节 = 120 秒，段落边界与 cues.json 的场景完全对齐。

情绪曲线：温暖好奇(celesta) → 微观俏皮(pizz+marimba) → 怀旧(钢琴独奏)
        → 开阔高潮(弦乐+圆号+定音鼓) → 工序节奏(断奏弦乐) → 自信→骤停静默→低音张力
        → 钢琴回到开场动机（循环式结尾）

核心动机：A4-D5-E5-F#5 —— 四个音一路向上，象征面团“发起来”。
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))
from musiclib import Score, chord, n  # noqa: E402

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/user/studio/audio/build/ep001")
OUT.mkdir(parents=True, exist_ok=True)

S = Score(bpm=84)
B = S.bar

pad = S.add("pad", "pad_warm", volume=70, reverb=90)
cel = S.add("celesta", "celesta", volume=92, pan=74, reverb=100)
pno = S.add("piano", "piano", volume=104, pan=58, reverb=85)
piz = S.add("pizz", "pizz", volume=96, pan=44, reverb=70)
mar = S.add("marimba", "marimba", volume=78, pan=86, reverb=70)
strg = S.add("strings", "slow_strings", volume=100, pan=64, reverb=95)
stac = S.add("stacc", "strings", volume=88, pan=70, reverb=60)
horn = S.add("horn", "horn", volume=92, pan=54, reverb=95)
cb = S.add("bass", "contrabass", volume=96, pan=64, reverb=60)
tim = S.add("timp", "timpani", volume=100, pan=64, reverb=80)
cello = S.add("cello", "cello", volume=100, pan=52, reverb=85)
trem = S.add("trem", "tremolo", volume=80, pan=76, reverb=90)

MOTIF = [(0, "A4", 1), (1, "D5", 1), (2, "E5", 0.5), (2.5, "F#5", 1.5)]
ANSWER = [(0, "E5", 1), (1, "D5", 1), (2, "B4", 2)]


def play(tr, start_beat, phrase, vel=70, transpose=0, stretch=1.0, legato=0.95):
    for b, p, d in phrase:
        tr.note(start_beat + b * stretch, d * stretch * legato, n(p) + transpose, vel)


# ───────── S1 hook: bars 0-2 ─────────
pad.cc(0, 11, 55)
pad.notes(B(0), 8, [n("D3"), n("A3"), n("E4"), n("F#4"), n("C#5")], 52)
pad.notes(B(2), 4, [n("G2"), n("D3"), n("B3"), n("F#4")], 50)
cb.cc(0, 11, 60)
cb.note(B(0), 8, n("D2"), 50)
cb.note(B(2), 4, n("G1"), 48)
play(cel, B(0) + 0.25, MOTIF, 62)
play(cel, B(1) + 0.25, ANSWER, 54)
cel.notes(B(2), 3.5, [n("B5"), n("D6"), n("F#6")], 46, strum=0.18)
pno.notes(B(2) + 2, 2, [n("A3"), n("E4"), n("A4")], 38, strum=0.12)

# ───────── S2 micro: bars 3-8 ─────────
prog2 = [("B", "m7"), ("G", "maj7"), ("D", ""), ("A", ""), ("B", "m7"), ("A", "sus4")]
bass2 = ["B1", "G1", "D2", "A1", "B1", "A1"]
for i, ((r, q), bn) in enumerate(zip(prog2, bass2)):
    bar = 3 + i
    root = n(bn) + 12
    tones = [root, root + 7, root + 12, root + 7]
    for k in range(8):
        piz.note(B(bar) + k * 0.5, 0.4, tones[k % 4] + (12 if k in (2, 6) else 0), 70 if k % 2 == 0 else 56)
    ch = chord(r + "4", q)
    seq = ch + ch[::-1]
    for k in range(16):
        if (k % 4) == 3 and i % 2 == 0:
            continue
        mar.note(B(bar) + k * 0.25, 0.22, seq[k % len(seq)] + 12, 48 + (8 if k % 4 == 0 else 0))
    pad.notes(B(bar), 4, [n(r + "3")] + chord(r + "4", q)[1:], 34)
    cb.note(B(bar), 3.8, n(bn), 52)
# 出芽瞬间（≈20.3s，第7小节第1拍）：celesta 上行点缀
cel.notes(B(7), 1.5, [n("A5"), n("D6"), n("E6"), n("F#6")], 56, strum=0.25)
cel.notes(B(8) + 2, 2, [n("D6"), n("A6")], 44, strum=0.3)

# ───────── S3 history: bars 9-14 （钢琴独奏，怀旧）─────────
prog3 = [("G2", [n("G3"), n("D4"), n("B4")]), ("F#2", [n("A3"), n("D4"), n("F#4")]),
         ("E2", [n("G3"), n("B3"), n("D4")]), ("A2", [n("G3"), n("C#4"), n("E4")]),
         ("B2", [n("F#3"), n("B3"), n("D4")]), ("G2", [n("F#3"), n("B3"), n("D4")])]
for i, (bass, upper) in enumerate(prog3):
    bar = 9 + i
    pno.note(B(bar), 3.8, n(bass), 54)
    pno.note(B(bar) + 1.5, 2.4, upper[0], 40)
    pno.note(B(bar) + 2, 1.9, upper[1], 42)
    pno.note(B(bar) + 3, 0.95, upper[2], 40)
mel3 = [(B(9) + 0, "B4", 1.5), (B(9) + 1.5, "A4", 0.5), (B(9) + 2, "D5", 2),
        (B(10) + 0, "A4", 1), (B(10) + 1, "F#4", 1), (B(10) + 2, "A4", 2),
        (B(11) + 0, "G4", 1.5), (B(11) + 1.5, "A4", 0.5), (B(11) + 2, "B4", 1), (B(11) + 3, "D5", 1),
        (B(12) + 0, "E5", 2.5), (B(12) + 2.5, "C#5", 1.5),
        (B(13) + 0, "D5", 1.5), (B(13) + 1.5, "F#5", 0.5), (B(13) + 2, "E5", 2),
        (B(14) + 0, "D5", 2), (B(14) + 2, "A4", 1), (B(14) + 3, "C#5", 1)]
for b, p, d in mel3:
    pno.note(b, d * 0.98, n(p), 60)
# 1986 出现（≈32.8s）：大提琴低音进入，增加厚度
cello.cc(B(11), 11, 70)
cello.note(B(11) + 2, 6, n("E3"), 50)
cello.note(B(13), 4, n("B2"), 54)
cello.note(B(14), 4, n("G2"), 54)

# ───────── S4 scale: bars 15-21 （长镜头拉远 → 地球，高潮）─────────
prog4 = [("D3", [n("D4"), n("F#4"), n("A4")]), ("C#3", [n("E4"), n("A4"), n("C#5")]),
         ("B2", [n("D4"), n("F#4"), n("B4")]), ("G2", [n("D4"), n("G4"), n("B4")]),
         ("F#2", [n("D4"), n("F#4"), n("A4")]), ("G2", [n("D4"), n("G4"), n("B4"), n("E5")]),
         ("A2", [n("D4"), n("E4"), n("A4")])]
strg.cc(0, 11, 40)
strg.ramp(B(15), B(18), 38, 112)
for i, (bass, upper) in enumerate(prog4):
    bar = 15 + i
    strg.notes(B(bar), 4, [n(bass)] + upper, 78)
    cb.note(B(bar), 4, n(bass) - 12, 70)
    for k in range(8):
        mar.note(B(bar) + k * 0.5, 0.3, upper[k % len(upper)] + 12, 44 + i * 3)
# 第21小节最后两拍：sus4 解决到 A
strg.notes(B(21) + 2, 2, [n("A2"), n("C#4"), n("E4"), n("A4")], 74)
# 定音鼓滚奏 → 第18小节（51.43s，地球出现）重击
for k in range(16):
    tim.note(B(17) + 2 + k * 0.125, 0.12, n("D2"), 30 + k * 5)
tim.note(B(18), 3, n("D2"), 118)
tim.note(B(21) + 3, 1, n("A1"), 90)
horn.cc(0, 11, 100)
melh = [(B(18), "A4", 1), (B(18) + 1, "D5", 1), (B(18) + 2, "E5", 0.5), (B(18) + 2.5, "F#5", 1.5),
        (B(19), "A5", 2), (B(19) + 2, "G5", 1), (B(19) + 3, "F#5", 1),
        (B(20), "E5", 1.5), (B(20) + 1.5, "D5", 0.5), (B(20) + 2, "E5", 2),
        (B(21), "E5", 3.5)]
for b, p, d in melh:
    horn.note(b, d * 0.97, n(p) - 12, 92)
pad.notes(B(15), 12, [n("D3"), n("A3"), n("F#4")], 34)
pad.notes(B(18), 16, [n("G2"), n("D3"), n("B3"), n("F#4")], 40)

# ───────── S5 model: bars 22-27 （工序节奏）─────────
strg.cc(B(22), 11, 80)
prog5 = [("B1", chord("B3", "m")), ("G1", chord("G3", "")), ("D2", chord("D4", "")),
         ("A1", chord("A3", "")), ("B1", chord("B3", "m7")), ("A1", chord("A3", "sus4"))]
for i, (bass, up) in enumerate(prog5):
    bar = 22 + i
    for k in range(8):
        stac.note(B(bar) + k * 0.5, 0.22, up[k % len(up)], 66 if k % 2 == 0 else 52)
    for k in range(4):
        piz.note(B(bar) + k, 0.5, n(bass) + 12, 74)
    cb.note(B(bar), 3.8, n(bass), 56)
    for k in range(16):
        if k % 2 == 1 and i < 2:
            continue
        mar.note(B(bar) + k * 0.25, 0.2, up[(k * 2) % len(up)] + 24, 40)
    pad.notes(B(bar), 4, [x + 12 for x in up], 30)
# 产品揭示（69.8s / 72.6s）——celesta 点缀
cel.notes(B(24) + 0.1, 1.2, [n("F#5"), n("A5"), n("D6")], 56, strum=0.12)
cel.notes(B(25) + 2.0, 1.4, [n("E5"), n("A5"), n("C#6"), n("E6")], 56, strum=0.12)
strg.notes(B(26), 8, [n("B2"), n("F#3"), n("D4"), n("A4")], 58)

# ───────── S6 finance: bars 28-34 ─────────
prog6 = [("D2", [n("D4"), n("F#4"), n("A4")]), ("A1", [n("C#4"), n("E4"), n("A4")]),
         ("B1", [n("D4"), n("F#4"), n("B4")])]
for i, (bass, up) in enumerate(prog6):
    bar = 28 + i
    strg.notes(B(bar), 4, up, 64)
    for k in range(8):
        stac.note(B(bar) + k * 0.5, 0.2, up[k % 3] + 12, 60)
    cb.note(B(bar), 3.8, n(bass), 62)
    pno.notes(B(bar), 1, [x + 12 for x in up], 46, strum=0.05)
# 第31小节：G 和弦只走到第2.5拍 → 全体骤停（90.36s）→ 静默直到第32小节（91.43s）
strg.notes(B(31), 2.4, [n("D4"), n("G4"), n("B4")], 64)
cb.note(B(31), 2.4, n("G1"), 60)
for k in range(5):
    stac.note(B(31) + k * 0.5, 0.2, [n("D5"), n("G5"), n("B5")][k % 3], 58)
# 张力段：大提琴低音持续 + 震音弦乐（Bm → Em → F#sus4 → F#）
cello.cc(B(32), 11, 100)
cello.note(B(32), 12, n("B1") + 12, 72)
trem.cc(B(32), 11, 30)
trem.ramp(B(32), B(34) + 2, 30, 85)
trem.notes(B(32), 4, [n("F#3"), n("B3"), n("D4")], 56)
trem.notes(B(33), 4, [n("G3"), n("B3"), n("E4")], 58)
trem.notes(B(34), 2, [n("F#3"), n("B3"), n("C#4")], 60)
trem.notes(B(34) + 2, 2, [n("F#3"), n("A#3"), n("C#4")], 62)
pno.note(B(32) + 1, 2, n("F#6"), 34)
pno.note(B(33) + 1, 2, n("E6"), 32)
pno.note(B(34) + 1, 2, n("C#6"), 34)

# ───────── S7 ending: bars 35-41 （钢琴回到开场动机）─────────
prog7 = [("D2", [n("A3"), n("D4"), n("F#4")]), ("B1", [n("A3"), n("D4"), n("F#4")]),
         ("G1", [n("B3"), n("D4"), n("F#4")]), ("A1", [n("A3"), n("C#4"), n("E4")]),
         ("F#2", [n("A3"), n("D4"), n("F#4")]), ("G1", [n("B3"), n("F#4"), n("A4")])]
for i, (bass, up) in enumerate(prog7):
    bar = 35 + i
    pno.note(B(bar), 3.8, n(bass) + 12, 52)
    pno.notes(B(bar) + 1, 2.8, up, 36, strum=0.2)
    strg.notes(B(bar), 4, [n(bass) + 12] + up, 40)
strg.cc(B(35), 11, 70)
play(pno, B(35) + 0.5, MOTIF, 64, transpose=12, stretch=1.0)
play(pno, B(36) + 0.5, ANSWER, 58, transpose=12)
play(pno, B(37) + 0.5, MOTIF, 60, transpose=12)
pno.note(B(38) + 0.5, 3, n("E6"), 54)
play(pno, B(39) + 0.5, [(0, "A4", 1), (1, "D5", 1), (2, "E5", 1), (3, "F#5", 1)], 56, transpose=12, stretch=1.2)
# 结尾和弦 Dmaj9，celesta 上行琶音，余音延续到 120s
pno.notes(B(41), 4, [n("D2"), n("A2"), n("F#3"), n("C#4"), n("E4"), n("A4")], 50, strum=0.08)
cel.notes(B(41) + 0.5, 3.4, [n("A5"), n("D6"), n("E6"), n("F#6")], 46, strum=0.3)
strg.notes(B(41), 4, [n("D3"), n("A3"), n("F#4")], 40)
strg.ramp(B(40), B(42), 70, 20)
pad.notes(B(39), 12, [n("D3"), n("A3"), n("E4"), n("F#4")], 36)

stems = {
    "keys": ["celesta", "piano", "marimba"],
    "strings": ["strings", "stacc", "pizz", "cello", "trem", "bass"],
    "brass_perc": ["horn", "timp"],
    "pad": ["pad"],
}
for name, members in stems.items():
    S.render(OUT / f"stem_{name}.wav", only=members, gain=0.6)
    print("rendered", name)
S.render(OUT / "music_full.wav", gain=0.6)
print("done")
