#!/usr/bin/env python3
"""Rebuild the local-context block of city service/product pages from hand-written data.

Usage: python3 scripts/build_local_context.py bihar [--city gaya] [--dry]

Data:  website/data/locations/<state>/<city>.json
Pages: website/locations/<state>/<city>/{services,products}/<slug>-in-<city>.html

Only the <section class="lc" id="local-context"> ... </section> inside the
<!--lc-start--> ... <!--lc-end--> markers is replaced; everything else stays.
"""
import html, json, os, re, sys, glob

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website")
SITE = "https://www.pixelatenest.com"
CSS_HREF = "../../../../css/blocks/lc-local.css"

LC_RE = re.compile(r'<section class="lc" id="local-context">.*?</section>', re.S)
MARK_RE = re.compile(r"<!--lc-start-->.*?<!--lc-end-->", re.S)
CSS_RE = re.compile(r'<link\s+rel="stylesheet"\s+href="[^"]*css/blocks/lc-[a-z0-9]+\.css"\s*/?>')


def esc(s):
    return html.escape(s, quote=False)


def page_path(state, city, kind, slug):
    return os.path.join(ROOT, "locations", state, city, kind, f"{slug}-in-{city}.html")


_noindex = {}


def is_noindex(path):
    if path not in _noindex:
        with open(path, encoding="utf-8") as fh:
            head = fh.read().split("</head>", 1)[0]
        _noindex[path] = any("noindex" in m for m in re.findall(r"<meta[^>]*>", head) if "robots" in m)
    return _noindex[path]


def build(state, city, data, kind, slug, old_block, names):
    p = data["pages"][slug]
    cname = data["name"]
    h2 = re.search(r"<h2>(.*?)</h2>", old_block, re.S)
    label = re.sub(r"\s+", " ", h2.group(1)).strip() if h2 else slug.replace("-", " ").capitalize()
    label = re.sub(r"\s+in\s+.*$", "", label)
    cta = re.search(r'<a\s+class="lc-cta"\s+href="([^"]+)"\s*>(.*?)</a\s*>', old_block, re.S)
    cta_href, cta_text = (cta.group(1), re.sub(r"\s+", " ", cta.group(2)).strip()) if cta else (
        f"{SITE}/pages/contact.html", "Talk to us")

    nearby = []
    for n in data["nearby"]:
        target = page_path(state, n, kind, slug)
        if not os.path.exists(target):
            continue
        # indexable pages name, but do not link to, sibling pages kept out of search
        if is_noindex(target) and not is_noindex(page_path(state, city, kind, slug)):
            nearby.append(f"<li>{esc(names[n])}</li>")
        else:
            nearby.append(
                f'<li><a href="{SITE}/locations/{state}/{n}/{kind}/{slug}-in-{n}.html">{esc(names[n])}</a></li>')

    profile = "".join(f"\n            <p>{esc(x)}</p>" for x in data["profile"])
    angle = "".join(f"\n            <p>{esc(x)}</p>" for x in (p["angle"] if isinstance(p["angle"], list) else [p["angle"]]))
    faqs = [p["faq"], data["visit_faq"]]
    faq_html = "".join(
        f"\n          <details class=\"lc-faq\"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in faqs)
    sectors = "".join(f"<li>{esc(s)}</li>" for s in data["sectors"])
    areas = "".join(f"<li>{esc(s)}</li>" for s in data["areas"])
    seasons_html = (f"""
            <h3>Business seasons in {esc(cname)}</h3>
            <p>{esc(data["seasons"])}</p>""" if data.get("seasons") else "")
    near_html = (f"""
            <h3>{esc(label)} in nearby cities</h3>
            <ul class="lc-chips lc-links">{''.join(nearby)}</ul>""" if nearby else "")

    return f"""<section class="lc" id="local-context">
      <div class="lc-in">
        <span class="lc-eyebrow">Local context</span>
        <h2>{esc(label)} in {esc(cname)}</h2>
        <div class="lc-grid">
          <div class="lc-card">
            <h3>{esc(cname)} at a glance</h3>{profile}
            <h3>{esc(label)} for {esc(cname)} businesses</h3>{angle}
            <a class="lc-cta" href="{cta_href}">{esc(cta_text)}</a>
          </div>
          <div class="lc-card">
            <h3>Key sectors in {esc(cname)}</h3>
            <ul class="lc-chips">{sectors}</ul>
            <h3>Areas we serve</h3>
            <ul class="lc-chips">{areas}</ul>{seasons_html}{near_html}
          </div>
        </div>
        <div class="lc-card lc-faqs">
          <h3>Questions from {esc(cname)} businesses</h3>{faq_html}
        </div>
      </div>
    </section>"""


def main():
    args = sys.argv[1:]
    state = args[0]
    only = args[args.index("--city") + 1] if "--city" in args else None
    dry = "--dry" in args
    files = sorted(glob.glob(os.path.join(ROOT, "data", "locations", state, "*.json")))
    datas = {os.path.basename(f)[:-5]: json.load(open(f, encoding="utf-8")) for f in files}
    names = {c: d["name"] for c, d in datas.items()}
    for c in os.listdir(os.path.join(ROOT, "locations", state)):
        names.setdefault(c, c.replace("-", " ").title())
    done = missing = 0
    for city, data in datas.items():
        if only and city != only:
            continue
        for kind in ("services", "products"):
            for f in sorted(glob.glob(os.path.join(ROOT, "locations", state, city, kind, f"*-in-{city}.html"))):
                slug = os.path.basename(f)[: -len(f"-in-{city}.html")]
                if slug not in data["pages"]:
                    print("MISSING DATA", city, slug); missing += 1; continue
                h = open(f, encoding="utf-8").read()
                m = MARK_RE.search(h)
                if not m:
                    print("NO MARKERS", f); missing += 1; continue
                block = m.group(0)
                lc = LC_RE.search(block)
                new_lc = build(state, city, data, kind, slug, lc.group(0), names)
                nb = block[: lc.start()] + new_lc + block[lc.end():]
                nb = CSS_RE.sub(f'<link rel="stylesheet" href="{CSS_HREF}">', nb, count=1)
                h2 = h[: m.start()] + nb + h[m.end():]
                if not dry:
                    open(f, "w", encoding="utf-8").write(h2)
                done += 1
    print(f"updated {done} pages, problems {missing}")


if __name__ == "__main__":
    main()
