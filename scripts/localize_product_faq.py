#!/usr/bin/env python3
"""Localise the main FAQ (section.pn-faq) on city product pages.

For each question: the question gets the city in it, the original answer is kept, and one
sentence built from the city's data file (areas, nearby cities, sectors) is appended inside
<span class="faq-local">. Cities without a data file get a city-and-state sentence instead.
The FAQPage JSON-LD is rewritten to match the visible FAQ exactly.

Re-running is safe: the previous local sentence is stripped and rebuilt.

Usage: python3 scripts/localize_product_faq.py <state>|--all [--city slug] [--dry]
"""
import glob, html, json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from faq_templates import T

ROOT = os.path.join(os.path.dirname(__file__), "..", "website")
SEC_RE = re.compile(r'(<section class="pn-faq"[^>]*>.*?<h2>.*?</h2>)(.*?)(\s*</div>\s*</section>)', re.S)
DET_RE = re.compile(r"<details>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>", re.S)
SPAN_RE = re.compile(r'\s*<span class="faq-local">.*?</span>', re.S)
LD_RE = re.compile(r'\s*<script type="application/ld\+json">(?:(?!</script>).)*?"@type":\s*"FAQPage".*?</script>', re.S)
TITLE_RE = re.compile(r"<title>.*? in ([^,<|]+), ([^<|–]+?)\s*(?:\||</title>)", re.S)


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html.unescape(s))).strip()


def load_state(state):
    data = {}
    for f in glob.glob(os.path.join(ROOT, "data", "locations", state, "*.json")):
        data[os.path.basename(f)[:-5]] = json.load(open(f, encoding="utf-8"))
    return data


def slots(city_slug, data, page_html, page_path_state):
    m = TITLE_RE.search(page_html)
    cname, sname = (m.group(1).strip(), m.group(2).strip()) if m else (city_slug.replace("-", " ").title(), "")
    d = data.get(city_slug)
    if d:
        cname = d["name"]
    st_slug = page_path_state
    st_name = " ".join(w if w == "and" else w.capitalize() for w in st_slug.split("-"))
    s = {"c": cname, "st": st_name}
    if d:
        near = [data[n]["name"] for n in d.get("nearby", []) if n in data]
        areas = d.get("areas", [])
        sectors = [x.lower() for x in d.get("sectors", [])]
        if len(areas) >= 3 and len(near) >= 2 and len(sectors) >= 2:
            s.update(a1=areas[0], a2=areas[1], a3=areas[2], n1=near[0], n2=near[1], s1=sectors[0], s2=sectors[1])
            return s, True
    return s, False


def process(path, state, data, dry):
    h = open(path, encoding="utf-8").read()
    if 'id="attendance-methods"' in h:  # hand-written page, leave alone
        return "skip"
    slug = os.path.basename(path).split("-in-")[0]
    if slug not in T:
        return "skip"
    m = SEC_RE.search(h)
    if not m:
        return "nofaq"
    pairs = DET_RE.findall(m.group(2))
    tpl = T[slug]
    if len(pairs) != len(tpl):
        return "mismatch"
    localised = 'class="faq-local"' in m.group(2)
    if not localised:
        for (q, _), t in zip(pairs, tpl):
            # gym pages in some states already carry city-worded questions in the same order
            if norm(q) != t[0] and slug != "gym-management-software":
                return "mismatch"
    city = path.split(os.sep)[-3]
    s, rich = slots(city, data, h, path.split(os.sep)[-4])
    items, ld = [], []
    for (q, a), (_, lq, rich_add, plain_add) in zip(pairs, tpl):
        base = SPAN_RE.sub("", a).strip()
        base = re.sub(r"\s+", " ", base)
        q_txt = lq.format(**s)
        add = (rich_add if rich else plain_add).format(**s)
        items.append(
            f"\n          <details>\n            <summary>{html.escape(q_txt)}</summary>\n"
            f"            <p>\n              {base} <span class=\"faq-local\">{html.escape(add)}</span>\n            </p>\n          </details>")
        ld.append({"@type": "Question", "name": q_txt,
                   "acceptedAnswer": {"@type": "Answer", "text": f"{norm(base)} {add}"}})
    nh = h[:m.start()] + m.group(1) + "".join(items) + m.group(3) + h[m.end():]
    nh = LD_RE.sub("", nh)
    block = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": ld},
                       ensure_ascii=False, indent=2)
    nh = nh.replace("</head>", f'    <script type="application/ld+json">\n{block}\n    </script>\n  </head>', 1)
    if nh.count("</head>") != 1:
        return "mismatch"
    if not dry and nh != h:
        open(path, "w", encoding="utf-8").write(nh)
    return "rich" if rich else "plain"


def main():
    args = sys.argv[1:]
    dry = "--dry" in args
    city = args[args.index("--city") + 1] if "--city" in args else None
    states = sorted(os.listdir(os.path.join(ROOT, "locations"))) if "--all" in args else [args[0]]
    counts = {}
    for st in states:
        data = load_state(st)
        for p in sorted(glob.glob(os.path.join(ROOT, "locations", st, city or "*", "products", "*.html"))):
            r = process(p, st, data, dry)
            counts[r] = counts.get(r, 0) + 1
    print(counts)


if __name__ == "__main__":
    main()
