#!/usr/bin/env python3
"""把声音设计方案中引用的素材从云端素材库复制到 public/audio/lib/（Remotion 可读取），并写出带 src 的方案。

  python3 -I scripts/audio/stage_assets.py <sound_plan.json> <out_plan.json> [--master path/to/mix.wav]
public/audio 已被 .gitignore 忽略：第三方音频不会进入 Git。
"""
import json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from library import REPO  # noqa: E402
from audiokit import resolve  # noqa: E402

PUB = os.path.join(REPO, "public")


def stage(path: str, name: str) -> str:
    dst_rel = f"audio/lib/{name}{os.path.splitext(path)[1]}"
    dst = os.path.join(PUB, dst_rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if not (os.path.exists(dst) and os.path.getsize(dst) == os.path.getsize(path)):
        shutil.copyfile(path, dst)
    return dst_rel


if __name__ == "__main__":
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    for L in plan["layers"]:
        L["src"] = stage(resolve(L["asset"]), os.path.basename(L["asset"]).replace("/", "_").rsplit(".", 1)[0])
    if "--master" in sys.argv:
        m = sys.argv[sys.argv.index("--master") + 1]
        plan["master"] = stage(m, "master-" + os.path.basename(m).rsplit(".", 1)[0])
    json.dump(plan, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"已准备 {len(plan['layers'])} 层素材 → {sys.argv[2]}")
