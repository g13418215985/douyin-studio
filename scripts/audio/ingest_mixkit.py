#!/usr/bin/env python3
"""按 audio/selection_mixkit.json 从 Mixkit 官方下载流程获取素材，入库并登记授权。

- 原始音频存放于云端素材库 $AUDIO_STORE（默认 /mnt/project-files/douyin-studio/audio-library），不进 Git。
- 授权凭证（官方下载弹窗 HTML）存放于 $AUDIO_STORE/licenses/mixkit/。
- 索引与授权记录写入仓库 audio/AUDIO_INDEX.json、audio/AUDIO_LICENSES.csv。
- 幂等：已入库且哈希一致的素材跳过。
用法：python3 -I scripts/audio/ingest_mixkit.py [--only music|sfx] [--limit N]
"""
import datetime, hashlib, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mixkit  # noqa: E402
from library import REPO, STORE, load_index, save_index, write_licenses_csv, probe, slugify, audio_hash  # noqa: E402

SEL = os.path.join(REPO, "audio", "selection_mixkit.json")
CATALOG = os.path.join(REPO, "audio", "mixkit_catalog_snapshot.json")
EVIDENCE_TEXT = "audio/licenses/MIXKIT_LICENSE_SNAPSHOT_2026-12-14.md"


def main():
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else 10**9
    sel, cat = json.load(open(SEL)), json.load(open(CATALOG))
    index = load_index()
    by_id = {a["id"]: a for a in index["assets"]}
    done = 0
    for kind in ("music", "sfx"):
        if only and kind != only:
            continue
        for ckey, c in sel[kind].items():
            for iid in c["ids"]:
                if done >= limit:
                    break
                meta = cat[f"{kind}-{iid}"]
                aid = f"mixkit-{kind}-{iid}"
                lib_kind = "bgm" if kind == "music" else "sfx"
                ext_guess = ".mp3" if kind == "music" else ".wav"
                rel = f"{lib_kind}/{ckey}/{aid}-{slugify(meta['title'])}{ext_guess}"
                dst = os.path.join(STORE, rel)
                if aid in by_id and os.path.exists(dst) and by_id[aid].get("audio_sha256") == audio_hash(dst):
                    print(f"[skip] {aid} 已入库"); continue
                file_url, modal_url, modal_html = mixkit.resolve(kind, iid)
                ext = os.path.splitext(file_url)[1] or ext_guess
                if ext != ext_guess:
                    rel = rel[: -len(ext_guess)] + ext; dst = os.path.join(STORE, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                data = mixkit.get(file_url, binary=True)
                dl_sha = hashlib.sha256(data).hexdigest()
                tmp = dst + ".part"; open(tmp, "wb").write(data); os.replace(tmp, dst)
                ev_rel = f"licenses/mixkit/{aid}-download-modal.html"
                os.makedirs(os.path.join(STORE, "licenses/mixkit"), exist_ok=True)
                open(os.path.join(STORE, ev_rel), "w", encoding="utf-8").write(
                    f"<!-- captured {datetime.datetime.now(datetime.timezone.utc).isoformat()} from {modal_url} -->\n" + modal_html)
                info = probe(dst)
                lic = mixkit.LICENSE[kind]
                entry = {
                    "id": aid, "kind": lib_kind, "category": ckey, "category_zh": c["zh"],
                    "title": meta["title"], "author": meta["author"],
                    "source_site": "Mixkit", "source_page": meta["source_page"],
                    "download_modal": modal_url, "file_url": file_url,
                    "download_date": datetime.date.today().isoformat(),
                    "license_name": lic["name"], "license_url": lic["url"],
                    "license_evidence": [EVIDENCE_TEXT, "store:" + ev_rel],
                    "commercial_use": "允许（商业与非商业项目）",
                    "social_use": "允许（任何网络/社交平台视频）" if kind == "music" else "允许",
                    "attribution_required": False,
                    "restrictions": ("不得 remix/做纯音乐作品；不得用于电视广播、游戏、CD/DVD；不得登记 Content ID；不得单独再分发"
                                     if kind == "music" else "不得单独再分发；不得登记版权管理服务"),
                    "copyright_risk": "中低：Mixkit 曲目使用广泛，平台指纹可能误判；保留凭证可申诉" if kind == "music"
                                      else "低",
                    "local_path": rel, "download_sha256": dl_sha, "audio_sha256": audio_hash(dst), "bytes_downloaded": len(data),
                    "tags": meta["tags"], "duration_s": info["duration"], "sample_rate": info["sample_rate"],
                    "channels": info["channels"], "codec": info["codec"],
                    "loudness_lufs": info["lufs"], "true_peak_db": info["true_peak"],
                    "integrity": info["integrity"],
                    "license_status": "verified",  # 已核实许可条款且经官方下载流程获取
                    "human_listened": False, "has_vocals": "unknown",
                    "notes": "",
                }
                by_id[aid] = {**by_id.get(aid, {}), **entry}
                index["assets"] = sorted(by_id.values(), key=lambda a: a["id"])
                save_index(index); write_licenses_csv(index)
                done += 1
                print(f"[ok] {aid} {meta['title']} {info['duration']:.1f}s LUFS={info['lufs']} TP={info['true_peak']} {info['integrity']}")


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


if __name__ == "__main__":
    main()
