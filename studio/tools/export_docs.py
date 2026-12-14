"""从 cues.json 导出 SUBTITLES.md（字幕脚本）和 SOUND_DESIGN.md 的音效/自动化表。用法：export_docs.py cues.json 输出目录"""
import json, re, sys
from pathlib import Path
c = json.load(open(sys.argv[1])); D = Path(sys.argv[2])
ts = lambda t: f"{int(t//60)}:{t%60:05.2f}"
sc = c["scenes"]
L = ["# SUBTITLES · 字幕脚本（替代旁白文案）", "", "> 无配音模式：字幕只承担关键信息，解释由画面完成。`{}` 为高亮词，`/` 为换行。", "",
     "| # | 场景 | 入点 | 时长 | 字幕 | 风格 | 画面内来源 |", "|---|---|---|---|---|---|---|"]
for i, s in enumerate(c["subtitles"], 1):
    seg = [x["id"] for x in sc if x["start"] <= s["t"] < x["end"]][0]
    L.append(f"| {i} | {seg} | {ts(s['t'])} | {s['d']:.1f}s | {s['text'].replace(chr(10), ' / ')} | {s['style']} | {s.get('source','')} |")
L += ["", "停留时长检查见 QA_REPORT.md（标准：约 5.5 字/秒 + 0.6 秒，数字串计 1 字）。"]
(D / "SUBTITLES.md").write_text("\n".join(L) + "\n")
sd = D / "SOUND_DESIGN.md"
head = sd.read_text().split("## 音效时间轴")[0] if sd.exists() else "# SOUND_DESIGN\n\n"
S = [head.rstrip(), "", f"## 音效时间轴（自动导出自 cues.json，共 {len(c['sfx'])} 个）", "| 时间 | 音效 | 电平 dB | 声像 | 混响 |", "|---|---|---|---|---|"]
S += [f"| {ts(e['t'])} | {e['name']} | {e['gain']} | {e['pan']:+.2f} | {e['verb']} |" for e in c["sfx"]]
S += ["", "## 音乐自动化", "| 时间 | 增益 dB |", "|---|---|"] + [f"| {ts(p['t'])} | {p['db']} |" for p in c["musicAutomation"]]
sd.write_text("\n".join(S) + "\n")
print("ok")
