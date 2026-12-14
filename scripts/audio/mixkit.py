#!/usr/bin/env python3
"""Mixkit 素材检索与下载（仅使用 Mixkit 网站公开页面与官方下载弹窗给出的文件地址）。

礼貌访问：每次请求间隔 >=1.5 秒，带本地缓存；不并发、不遍历全站。
用法：
  python3 -I scripts/audio/mixkit.py search music "corporate documentary" [--pages 1]
  python3 -I scripts/audio/mixkit.py search sfx "factory machine"
  python3 -I scripts/audio/mixkit.py resolve music 623      # 打开官方下载弹窗，返回文件直链
"""
import hashlib, html, json, os, re, sys, time, urllib.parse, urllib.request

BASE = "https://mixkit.co"
UA = "Mozilla/5.0 (X11; Linux x86_64) douyin-studio-audio/1.0"
CACHE = os.environ.get("MIXKIT_CACHE", os.path.expanduser("~/.cache/mixkit"))
_last = [0.0]

LICENSE = {
    "music": {"name": "Mixkit Stock Music Free License", "url": "https://mixkit.co/license/#musicFree"},
    "sfx": {"name": "Mixkit Sound Effects Free License", "url": "https://mixkit.co/license/#sfxFree"},
}
SECTION = {"music": "free-stock-music", "sfx": "free-sound-effects"}


def get(url: str, binary=False, use_cache=True):
    os.makedirs(CACHE, exist_ok=True)
    key = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest())
    if use_cache and not binary and os.path.exists(key):
        return open(key, encoding="utf-8").read()
    wait = 1.5 - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    _last[0] = time.time()
    if binary:
        return data
    text = data.decode("utf-8", "replace")
    open(key, "w", encoding="utf-8").write(text)
    return text


def search_url(kind: str, term: str, page: int = 1) -> str:
    slug = urllib.parse.quote(term.strip().lower().replace(" ", "-"))
    u = f"{BASE}/{SECTION[kind]}/discover/{slug}/"
    return u + (f"?page={page}" if page > 1 else "")


CARD = re.compile(r'data-audio-player-item-id-value="(\d+)"\s+data-audio-player-item-type-value="(music|sfx)"(.*?)data-download--button-modal-url-value="([^"]+)"', re.S)


def parse_cards(page_html: str, source_url: str):
    out = []
    for m in CARD.finditer(page_html):
        iid, kind, body, modal = m.groups()
        title = re.search(r'item-grid-card__title">\s*(.*?)\s*</h2>', body, re.S)
        author = re.search(r'preview__author">\s*by\s*(.*?)\s*</p>', body, re.S)
        dur = re.search(r'data-test-id="duration">\s*([\d:]+)', body)
        tags = re.findall(r'meta-links__link"[^>]*href="([^"]+)">([^<]+)</a>', body)
        d = dur.group(1) if dur else "0:00"
        mm, ss = (d.split(":") + ["0"])[:2]
        out.append({
            "id": int(iid), "kind": kind,
            "title": html.unescape(title.group(1).strip()) if title else "",
            "author": html.unescape(author.group(1).strip()) if author else ("Mixkit" if kind == "sfx" else ""),
            "duration_s": int(mm) * 60 + int(ss),
            "tags": [html.unescape(t[1]) for t in tags],
            "tag_paths": [t[0] for t in tags],
            "download_modal": BASE + html.unescape(modal),
            "source_page": source_url,
        })
    return out


def search(kind: str, term: str, pages: int = 1):
    seen, res = set(), []
    for p in range(1, pages + 1):
        u = search_url(kind, term, p)
        try:
            cards = parse_cards(get(u), u)
        except Exception as e:  # 404 等：该关键词无结果
            print(f"[warn] {u}: {e}", file=sys.stderr)
            break
        for c in cards:
            if c["id"] not in seen:
                seen.add(c["id"]); res.append(c)
        if not cards:
            break
    return res


def resolve(kind: str, iid: int):
    """访问官方下载弹窗，取出文件直链，并返回弹窗 HTML 作为下载凭证存档。"""
    modal_url = f"{BASE}/{SECTION[kind]}/download/{iid}/"
    page = get(modal_url, use_cache=False)
    m = re.search(r'data-download--modal-url-value="([^"]+)"', page)
    if not m:
        raise RuntimeError(f"下载弹窗中未找到文件地址：{modal_url}")
    return html.unescape(m.group(1)), modal_url, page


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "search":
        pages = int(sys.argv[sys.argv.index("--pages") + 1]) if "--pages" in sys.argv else 1
        print(json.dumps(search(sys.argv[2], sys.argv[3], pages), ensure_ascii=False, indent=1))
    elif cmd == "resolve":
        print(resolve(sys.argv[2], int(sys.argv[3]))[0])
