# Moves the three "why a website" blocks of website development pages into the FAQ list.
# python tools/webdev-blocks-to-faq.py [file ...]   (no files = all pages; safe to run twice)
import glob, html, json, re, sys

TARGET = re.compile(r"Will Help Your|Why Choose Pixelate Nest|Why Is a Website Designer Needed")


def element(s, start, tag):
    """End offset of the <tag> element that starts at `start`."""
    depth = 0
    for m in re.finditer(rf"<(/?){tag}\b", s[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return s.index(">", start + m.start()) + 1
    raise ValueError("unclosed " + tag)


def clean(x):
    return " ".join(re.sub(r"<[^>]+>", " ", x).split()).replace(" ,", ",").replace(" .", ".")


def read_block(block):
    q = clean(re.search(r"<h2[^>]*>(.*?)</h2>", block, re.S).group(1))
    parts = []  # ("p", text) or ("ul", [(title, text)])
    for m in re.finditer(r"<p\b[^>]*>(.*?)</p>|<ul\b[^>]*>(.*?)</ul>", block, re.S):
        if m.group(1) is not None:
            parts.append(("p", clean(m.group(1))))
            continue
        items = []
        for li in re.findall(r"<li\b[^>]*>(.*?)</li>", m.group(2), re.S):
            t = re.search(r"<strong[^>]*>(.*?)</strong\s*>(.*)", li, re.S)
            items.append((clean(t.group(1)), clean(t.group(2))))
        parts.append(("ul", items))
    return q, parts


def answer_html(parts):
    return "".join(
        f"<p>{x}</p>" if kind == "p" else
        "<ul>" + "".join(f"<li><strong>{a}:</strong> {b}</li>" for a, b in x) + "</ul>"
        for kind, x in parts
    )


def answer_text(parts):
    return html.unescape(" ".join(
        x if kind == "p" else " ".join(f"{a}: {b}" for a, b in x) for kind, x in parts
    ))


def convert(s):
    found = []
    pos = 0
    while True:
        m = re.compile(r'<div class="wd-info__block[^"]*">').search(s, pos)
        if not m:
            break
        end = element(s, m.start(), "div")
        block = s[m.start():end]
        h2 = re.search(r"<h2[^>]*>(.*?)</h2>", block, re.S)
        if not (h2 and TARGET.search(clean(h2.group(1)))):
            pos = end
            continue
        found.append(read_block(block))
        a = s.rfind("\n", 0, m.start()) + 1
        s = s[:a] + s[end:].lstrip(" \t").removeprefix("\n")
        pos = a
    if not found:
        return None

    # a container left with no blocks: drop it, keeping the <style> the page's other blocks use
    s = re.sub(r'[ \t]*<div class="wd-info__wrap">\s*</div>\n', "", s)
    for tag in ("section", "div"):
        for m in reversed(list(re.finditer(rf'<{tag} class="wd-info"[^>]*>', s))):
            end = element(s, m.start(), tag)
            inner = s[m.end():s.rindex("<", m.start(), end)]
            if not re.sub(r"<style>.*?</style>", "", inner, flags=re.S).strip():
                s = s[:m.start()] + inner.strip() + s[end:]
    if 'id="wd-info-title"' not in s:
        s = s.replace(' aria-labelledby="wd-info-title"', "")

    order = ["Will Help", "Why Choose", "Designer Needed"]
    found.sort(key=lambda f: next(i for i, k in enumerate(order) if k in f[0]))

    # visible FAQ, in the page's own FAQ markup
    start = s.index('<div class="faq-list">')
    close = s.rindex("</div>", start, element(s, start, "div"))
    details = '<details class="faq-item">' in s
    new = ""
    for i, (q, parts) in enumerate(found, 1):
        if details:
            new += f'\n<details class="faq-item">\n<summary class="p-text-02">{q}</summary>\n<div class="p-text-03">{answer_html(parts)}</div>\n</details>\n'
        else:
            new += (f'\n<div class="faq-item" aria-expanded="false">\n<button type="button" class="faq-question" aria-controls="wfx{i}" aria-expanded="false">'
                    f'<span>{q}</span><span class="chev" aria-hidden="true">▾</span></button>\n<div id="wfx{i}" class="faq-answer">{answer_html(parts)}</div>\n</div>\n')
    s = s[:close] + new + s[close:]

    # same questions in the FAQ structured data, if the page has it
    for m in re.finditer(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S):
        if '"FAQPage"' not in m.group(2):
            continue
        data = json.loads(m.group(2))
        if data.get("@type") != "FAQPage":
            continue
        data["mainEntity"] += [
            {"@type": "Question", "name": html.unescape(q), "acceptedAnswer": {"@type": "Answer", "text": answer_text(p)}}
            for q, p in found
        ]
        body = json.dumps(data, ensure_ascii=False, indent=2).replace("</", "<\\/")
        s = s[:m.start(2)] + "\n" + body + "\n" + s[m.end(2):]
        break
    return s, len(found)


files = sys.argv[1:] or glob.glob("**/*.html", recursive=True)
done, counts, failed = 0, {}, []
for f in files:
    raw = open(f, encoding="utf-8", newline="").read()
    if "wd-info__block" not in raw:
        continue
    try:
        out = convert(raw.replace("\r\n", "\n"))
        if not out:
            continue
        s, n = out
        open(f, "w", encoding="utf-8", newline="").write(s.replace("\n", "\r\n") if "\r\n" in raw else s)
        done += 1
        counts[n] = counts.get(n, 0) + 1
    except Exception as e:
        failed.append((f, repr(e)))
print("pages changed:", done, "| blocks per page:", counts, "| failed:", len(failed), failed[:5])
