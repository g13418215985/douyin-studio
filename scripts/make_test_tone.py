"""生成自检片用的测试音频（纯代码合成，无版权问题）：柔和和弦铺底 + 两次轻击。"""
import math, struct, sys, wave

out = sys.argv[1]
sr, dur = 48000, 4.0
n = int(sr * dur)
freqs = [220.0, 277.18, 329.63]
frames = bytearray()
for i in range(n):
    t = i / sr
    env = min(1.0, t / 0.8) * min(1.0, (dur - t) / 0.8)
    s = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs) * 0.18 * env
    for hit in (0.5, 2.5):
        dt = t - hit
        if 0 <= dt < 0.25:
            s += math.sin(2 * math.pi * 1200 * dt) * math.exp(-dt * 30) * 0.25
    v = int(max(-1.0, min(1.0, s)) * 32767)
    frames += struct.pack('<hh', v, v)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(bytes(frames))
print('wrote', out)
