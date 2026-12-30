"""Phone-size copies of large images + srcset on every sitemap page.

Run from anywhere after adding images or regenerating pages:
    python tools/responsive-images.py          # write
    python tools/responsive-images.py --check  # exit 1 if something is pending

Safe to re-run: tags that already have srcset are left alone.
After REPLACING an existing image file, delete its -720w/-1080w/-fullw copies first.
"""
import os, re, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, unquote
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://www.pixelatenest.com/"
CHECK = "--check" in sys.argv
MIN_WIDTH = 800
# Measured: at a 390px viewport the widest large image renders 356px, so 720
# covers 2x phones and 1080 covers 3x phones.
WIDTHS = (720, 1080)
QUALITY = 78

TAG = re.compile(r"<!--.*?-->|<script\b.*?</script>|<(?:img|link)\b[^>]*>", re.S | re.I)
_seen = {}


def local(url, page):
    """URL as written in the page -> file path relative to ROOT, or None."""
    url = unquote(url.split("?")[0].split("#")[0])
    if url.startswith(SITE):
        rel = url[len(SITE):]
    elif re.match(r"[a-z]+:|//", url, re.I):
        return None
    elif url.startswith("/"):
        rel = url[1:]
    else:
        rel = os.path.normpath(os.path.join(os.path.dirname(page), url))
    rel = rel.replace("\\", "/")
    ok = rel.lower().endswith((".webp", ".png", ".jpg", ".jpeg"))
    return rel if ok and not rel.startswith("..") and os.path.isfile(os.path.join(ROOT, rel)) else None


def variants(rel):
    """[(suffix or None for the original, width)], creating files as needed."""
    if rel in _seen:
        return _seen[rel]
    src = os.path.join(ROOT, rel)
    stem = os.path.splitext(src)[0]
    out = []
    with Image.open(src) as im:
        w, h = im.size
        if w >= MIN_WIDTH and not getattr(im, "is_animated", False):
            is_webp = rel.lower().endswith(".webp")
            todo = [(f"-{x}w.webp", x) for x in WIDTHS if x < w * 0.9]
            if not is_webp:
                todo.append(("-fullw.webp", w))
            rgb = None
            best = os.path.getsize(src)
            for suffix, x in reversed(todo):  # large to small; keep only real savings
                dst = stem + suffix
                if not os.path.exists(dst):
                    if CHECK:
                        continue
                    if rgb is None:
                        rgb = im.convert("RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB")
                    pic = rgb if x == w else rgb.resize((x, round(h * x / w)), Image.LANCZOS)
                    pic.save(dst, "WEBP", quality=QUALITY, method=6)
                    if os.path.getsize(dst) > best * 0.9:
                        os.remove(dst)
                        continue
                out.append((suffix, x))
            out.reverse()
            if out and out[-1][1] != w:
                out.append((None, w))
    _seen[rel] = out
    return out


def attr(tag, name):
    m = re.search(r"\s" + name + r"\s*=\s*([\"'])(.*?)\1", tag, re.S | re.I)
    return m[2] if m else None


def rewrite(html, page):
    def sub(m):
        tag = m[0]
        low = tag.lower()
        if low.startswith("<img"):
            key, pre = "src", ""
        elif low.startswith("<link") and (attr(tag, "rel") or "").lower() == "preload" and attr(tag, "as") == "image":
            key, pre = "href", "image"  # keep preload in step, else phones fetch both files
        else:
            return tag
        if re.search(r"srcset\s*=", low):
            return tag
        url = attr(tag, key)
        rel = url and local(url, page)
        vs = rel and variants(rel)
        if not vs:
            return tag
        base = os.path.splitext(url.split("?")[0])[0]
        enc = lambda u: quote(unquote(u), safe="/:.-_~")
        srcset = ", ".join(f"{enc(base + s) if s else enc(url.split('?')[0])} {w}w" for s, w in vs)
        # Desktop size = original width, so the image's natural size does not change there.
        add = f' {pre}srcset="{srcset}" {pre}sizes="(max-width: 768px) 92vw, {vs[-1][1]}px"'
        end = re.search(r"\s*/?>$", tag).start()
        return tag[:end] + add + tag[end:]

    return TAG.sub(sub, html)


def main():
    os.chdir(ROOT)
    with open("sitemap.xml", encoding="utf8") as f:
        locs = re.findall(r"<loc>\s*([^<\s]+)", f.read())
    pages = [p + "index.html" if p == "" or p.endswith("/") else p for p in (u[len(SITE):] for u in locs)]

    def read(p):
        with open(p, encoding="utf8", newline="") as f:  # newline="" keeps CRLF
            return p, f.read()

    with ThreadPoolExecutor(16) as ex:
        docs = list(ex.map(read, pages))
    # Build image copies first, 4 at a time.
    imgs = set()
    for p, t in docs:
        for tag in TAG.findall(t):
            url = attr(tag, "src") if tag[:4].lower() == "<img" else None
            rel = url and local(url, p)
            if rel:
                imgs.add(rel)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(variants, sorted(imgs)))
    changed = 0
    for p, t in docs:
        new = rewrite(t, p)
        if new != t:
            changed += 1
            if not CHECK:
                with open(p, "w", encoding="utf8", newline="") as f:
                    f.write(new)
    print(f"{len(pages)} pages, {changed} {'need changes' if CHECK else 'updated'}, "
          f"{sum(bool(v) for v in _seen.values())} images with small versions")
    return 1 if CHECK and changed else 0


if __name__ == "__main__":
    sys.exit(main())
