#!/usr/bin/env python3
"""音乐/音效使用历史（audio/AUDIO_HISTORY.csv）与选曲建议。

  python3 -I scripts/audio/history.py record <episode> <sound_plan.json> [--notes 文本]
  python3 -I scripts/audio/history.py suggest <分类> [--n 3] [--episode E]   # 优先推荐近期未用过的曲目
  python3 -I scripts/audio/history.py report                                # 各素材使用次数
"""
import csv, datetime, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from library import HISTORY_CSV, load_index  # noqa: E402

COLS = ["date", "episode", "asset_id", "type", "category", "timeline_start_s", "duration_s", "src_in_s", "role", "notes"]
RECENT_EPISODES = 5  # 最近 N 期用过的 BGM 不再推荐，防止机械复用


def rows():
    if not os.path.exists(HISTORY_CSV):
        return []
    return list(csv.DictReader(open(HISTORY_CSV, encoding="utf-8-sig")))


def record(episode, plan_path, notes=""):
    plan = json.load(open(plan_path, encoding="utf-8"))
    idx = {a["id"]: a for a in load_index()["assets"]}
    new = not os.path.exists(HISTORY_CSV)
    old = [r for r in rows() if r["episode"] != episode]  # 同一期重复记录时覆盖
    with open(HISTORY_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=COLS); w.writeheader()
        for r in old: w.writerow(r)
        for L in plan["layers"]:
            a = idx.get(L["asset"], {})
            w.writerow({"date": datetime.date.today().isoformat(), "episode": episode, "asset_id": L["asset"],
                        "type": L.get("type"), "category": a.get("category", ""), "timeline_start_s": L.get("start"),
                        "duration_s": L.get("duration", ""), "src_in_s": L.get("src_in", 0), "role": L.get("role", ""),
                        "notes": notes})
    print(f"已记录 {episode} 的 {len(plan['layers'])} 条音频使用")


def recent_assets(exclude_episode="", n=RECENT_EPISODES, types=("bgm",)):
    r = [x for x in rows() if x["episode"] != exclude_episode]
    eps = []
    for x in reversed(r):
        if x["episode"] not in eps: eps.append(x["episode"])
    keep = set(eps[:n])
    return {x["asset_id"] for x in r if x["episode"] in keep and x["type"] in types}


def suggest(category, n=3, episode=""):
    recent = recent_assets(episode)
    counts = {}
    for x in rows(): counts[x["asset_id"]] = counts.get(x["asset_id"], 0) + 1
    pool = [a for a in load_index()["assets"] if a["category"] == category and a.get("license_status") == "verified"]
    pool.sort(key=lambda a: (a["id"] in recent, counts.get(a["id"], 0), not a.get("human_listened")))
    return [{"id": a["id"], "title": a["title"], "duration_s": a["duration_s"], "used": counts.get(a["id"], 0),
             "recently_used": a["id"] in recent, "tags": a["tags"][:6]} for a in pool[:n]]


if __name__ == "__main__":
    c = sys.argv[1]
    if c == "record":
        record(sys.argv[2], sys.argv[3], sys.argv[sys.argv.index("--notes") + 1] if "--notes" in sys.argv else "")
    elif c == "suggest":
        n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 3
        ep = sys.argv[sys.argv.index("--episode") + 1] if "--episode" in sys.argv else ""
        print(json.dumps(suggest(sys.argv[2], n, ep), ensure_ascii=False, indent=1))
    elif c == "report":
        counts = {}
        for x in rows(): counts[x["asset_id"]] = counts.get(x["asset_id"], 0) + 1
        for k, v in sorted(counts.items(), key=lambda kv: -kv[1]): print(v, k)
